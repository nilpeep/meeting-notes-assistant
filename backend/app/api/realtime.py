# app/api/realtime.py
import asyncio
import base64
import json
import logging
import os
import ssl
import struct
from typing import Optional

import certifi
import websockets
from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from starlette.websockets import WebSocketState

from app.core.config import settings
from app.db.session import SessionLocal
from app.models.session import Session as SessionModel

logger = logging.getLogger(__name__)

router = APIRouter()

# Realtime transcription intent
REALTIME_URL = "wss://api.openai.com/v1/realtime?intent=transcription"
TRANSCRIBE_MODEL = "gpt-4o-transcribe"  # istersen -latest ile de oynayabiliriz


def _create_ssl_context() -> ssl.SSLContext:
    """
    macOS + Python 3.14 ortamında OpenAI TLS sertifikasını doğrulamak için
    certifi'nin CA bundle'ını kullan.
    """
    ctx = ssl.create_default_context()
    ctx.load_verify_locations(certifi.where())
    return ctx


def _write_wav_from_pcm16(path: str, pcm_data: bytes, sample_rate: int = 48000) -> None:
    """
    raw PCM16 (mono) datayı basit bir .wav dosyasına sar.

    NOT: Şu anda browser tarafı büyük ihtimalle 48 kHz kayıt yapıyor.
    O yüzden header'a 48000 yazıyoruz ki playback yavaşlamasın / boğulmasın.
    (İleride frontend'de 24k'ya downsample edip burayı tekrar 24000'e çekebiliriz.)
    """
    num_channels = 1
    bits_per_sample = 16
    byte_rate = sample_rate * num_channels * bits_per_sample // 8
    block_align = num_channels * bits_per_sample // 8
    data_size = len(pcm_data)
    riff_chunk_size = 36 + data_size

    with open(path, "wb") as f:
        # RIFF header
        f.write(b"RIFF")
        f.write(struct.pack("<I", riff_chunk_size))
        f.write(b"WAVE")

        # fmt chunk
        f.write(b"fmt ")
        f.write(struct.pack("<I", 16))  # fmt chunk size
        f.write(struct.pack("<H", 1))   # audio format (PCM)
        f.write(struct.pack("<H", num_channels))
        f.write(struct.pack("<I", sample_rate))
        f.write(struct.pack("<I", byte_rate))
        f.write(struct.pack("<H", block_align))
        f.write(struct.pack("<H", bits_per_sample))

        # data chunk
        f.write(b"data")
        f.write(struct.pack("<I", data_size))
        f.write(pcm_data)


@router.websocket("/ws/sessions/{session_id}/live")
async def live_session_ws(
    websocket: WebSocket,
    session_id: int,
    lang: str = "tr",
) -> None:
    """
    Frontend <-> backend WebSocket:
      - Frontend binary (PCM16) ses chunk'ları gönderiyor.
      - Backend bunları OpenAI Realtime transcription WS'ine forward ediyor.
      - OpenAI Realtime transcription event'lerini tekrar frontend'e JSON olarak gönderiyoruz.

    Aynı zamanda tüm PCM16 datayı topluyoruz ve .wav'e sarıp
    bu session için DB'deki audio_file_path'e yazıyoruz.
    """
    await websocket.accept()
    logger.info("connection open (session %s)", session_id)

    rt_ws: Optional[websockets.WebSocketClientProtocol] = None
    raw_audio = bytearray()

    # query param'dan geldiyse onu kullan, yoksa 'tr'
    actual_lang = lang or "tr"

    try:
        # OpenAI Realtime WS bağlantısı
        ssl_ctx = _create_ssl_context()
        headers = {
            "Authorization": f"Bearer {settings.OPENAI_API_KEY}",
            "OpenAI-Beta": "realtime=v1",
        }

        rt_ws = await websockets.connect(
            REALTIME_URL,
            extra_headers=headers,
            ssl=ssl_ctx,
        )

        # 🔑 ÖNEMLİ: transcription_session.update + "session": {...} bloğu
        session_update = {
            "type": "transcription_session.update",
            "session": {
                "input_audio_format": "pcm16",
                "input_audio_transcription": {
                    "model": TRANSCRIBE_MODEL,
                    "prompt": "",
                    "language": actual_lang,
                },
                "input_audio_noise_reduction": {"type": "near_field"},
                "turn_detection": {
                    "type": "server_vad",
                    "threshold": 0.5,
                    "prefix_padding_ms": 300,
                    "silence_duration_ms": 500,
                },
                # İstersen buraya include ekleyebilirsin:
                # "include": ["item.input_audio_transcription.logprobs"],
            },
        }

        await rt_ws.send(json.dumps(session_update))

        async def pump_browser_to_realtime() -> None:
            """
            Frontend'den gelen binary PCM16 chunk'ları al, hem
            raw_audio buffer'ına ekle hem de OpenAI Realtime'a yolla.
            """
            try:
                while True:
                    try:
                        # 👉 Sadece binary bekliyoruz, text paketleri karışmasın
                        chunk = await websocket.receive_bytes()
                    except WebSocketDisconnect:
                        break

                    if not chunk:
                        continue

                    raw_audio.extend(chunk)

                    audio_b64 = base64.b64encode(chunk).decode("ascii")
                    await rt_ws.send(
                        json.dumps(
                            {
                                "type": "input_audio_buffer.append",
                                "audio": audio_b64,
                            }
                        )
                    )

            except Exception:
                logger.exception(
                    "[realtime] error while reading from browser (session %s)",
                    session_id,
                )
            finally:
                # Son turn'ü de finalize etsin diye commit
                try:
                    await rt_ws.send(
                        json.dumps({"type": "input_audio_buffer.commit"})
                    )
                except Exception:
                    pass

        async def pump_realtime_to_browser() -> None:
            """
            OpenAI Realtime'dan transcription event'lerini oku,
            canlı olarak frontend'e JSON gönder.
            Browser WS kapanmışsa sessizce çık.
            """
            current_text = ""

            async for message in rt_ws:
                # Browser WS artık bağlı değilse, loop'tan çık
                if websocket.application_state != WebSocketState.CONNECTED:
                    logger.info(
                        "[realtime] browser websocket not connected anymore (session %s)",
                        session_id,
                    )
                    break

                try:
                    event = json.loads(message)
                except Exception:
                    # text dışı / bozuk mesajları atla
                    continue

                etype = event.get("type")

                async def safe_send(payload: dict) -> None:
                    """
                    Browser WS kapandıysa veya send sırasında hata olursa,
                    loop'tan çıkmak için exception fırlatıp üstte yakalıyoruz.
                    """
                    if websocket.application_state != WebSocketState.CONNECTED:
                        raise WebSocketDisconnect()
                    try:
                        await websocket.send_json(payload)
                    except Exception as send_err:
                        logger.info(
                            "[realtime] failed to send to browser (session %s): %s",
                            session_id,
                            send_err,
                        )
                        raise

                try:
                    # canlı delta
                    if (
                        etype
                        == "conversation.item.input_audio_transcription.delta"
                    ):
                        delta = event.get("delta") or ""
                        current_text += delta
                        await safe_send(
                            {
                                "type": "live_delta",
                                "delta": delta,
                                "text": current_text,
                            }
                        )

                    # turn tamamlandığında
                    elif (
                        etype
                        == "conversation.item.input_audio_transcription.completed"
                    ):
                        transcript = event.get("transcript") or ""
                        await safe_send(
                            {
                                "type": "live_completed",
                                "text": transcript,
                            }
                        )

                    elif etype == "error":
                        await safe_send(
                            {
                                "type": "live_error",
                                "message": event.get(
                                    "error", "Realtime hata"
                                ),
                            }
                        )

                except WebSocketDisconnect:
                    # Browser tarafı soketi kapattı → sessizce çık
                    logger.info(
                        "[realtime] browser websocket disconnected during send (session %s)",
                        session_id,
                    )
                    break
                except Exception as e:
                    # Başka bir send hatası → logla, loop'tan çık
                    logger.info(
                        "[realtime] error while sending to browser (session %s): %s",
                        session_id,
                        e,
                    )
                    break

        # iki task'i birlikte çalıştır
        await asyncio.gather(
            pump_browser_to_realtime(),
            pump_realtime_to_browser(),
        )

    except Exception as e:
        logger.exception(
            "[realtime] error in live_session_ws for session %s: %s",
            session_id,
            e,
        )
        try:
            await websocket.send_json(
                {
                    "type": "live_error",
                    "message": "Realtime transkripsiyonda bir hata oluştu.",
                }
            )
        except Exception:
            pass
    finally:
        # kayıt alınabildiyse PCM16'yı .wav'e sar ve DB'ye yaz
        if raw_audio:
            try:
                os.makedirs("recordings", exist_ok=True)
                wav_path = f"recordings/session_{session_id}_live.wav"
                # ŞU AN İÇİN 48k HEADER YAZIYORUZ
                _write_wav_from_pcm16(
                    wav_path,
                    bytes(raw_audio),
                    sample_rate=48000,
                )

                db: Session = SessionLocal()
                db_sess = db.get(SessionModel, session_id)
                if db_sess:
                    db_sess.audio_file_path = wav_path
                    db.commit()
                    logger.info(
                        "[realtime] Session %s audio_file_path set to %s",
                        session_id,
                        wav_path,
                    )
                db.close()

                logger.info(
                    "[realtime] Saved live audio for session %s to %s",
                    session_id,
                    wav_path,
                )
            except Exception:
                logger.exception(
                    "[realtime] failed to persist live audio for session %s",
                    session_id,
                )

        if rt_ws is not None:
            try:
                await rt_ws.close()
            except Exception:
                pass

        try:
            await websocket.close()
        except Exception:
            pass

        logger.info("connection closed (session %s)", session_id)
