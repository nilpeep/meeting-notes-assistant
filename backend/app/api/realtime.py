# app/api/realtime.py
import asyncio
import base64
import json
from pathlib import Path
from typing import Any

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from app.db.session import SessionLocal
from app.models.session import Session as SessionModel

router = APIRouter(prefix="/ws", tags=["realtime"])


@router.websocket("/sessions/{session_id}/live")
async def live_session_ws(websocket: WebSocket, session_id: int) -> None:
    """
    Canlı oturum WebSocket'i.

    Şu anda:
      - client 'start_demo' gönderirse sahte transcript akıtıyoruz.
      - client 'audio_chunk' gönderirse base64 audio'yu çözüp
        recordings/session_{id}_live.webm dosyasına append ediyoruz.
      - bağlantı kapanınca bu dosya path'ini ilgili Session kaydına yazıyoruz.
    """
    await websocket.accept()

    recordings_dir = Path("recordings")
    recordings_dir.mkdir(parents=True, exist_ok=True)

    audio_file_path = recordings_dir / f"session_{session_id}_live.webm"
    audio_file = audio_file_path.open("ab")

    try:
        # Tüm WS gönderme/alma işleri bu try bloğunda;
        # client bağlantıyı kapatırsa WebSocketDisconnect yakalanacak.
        try:
            await websocket.send_json(
                {
                    "type": "info",
                    "message": f"Connected to live session {session_id}",
                }
            )

            while True:
                msg = await websocket.receive_text()
                try:
                    payload: dict[str, Any] = json.loads(msg)
                except json.JSONDecodeError:
                    await websocket.send_json(
                        {"type": "error", "message": "Invalid JSON message"}
                    )
                    continue

                msg_type = payload.get("type")

                # DEMO akışı (sahte transcript)
                if msg_type == "start_demo":
                    demo_segments = [
                        "Toplantı başladı.",
                        "Bugünkü gündem: akıllı not asistanı projesi.",
                        "Önce backend mimarisini konuşuyoruz.",
                        "Şimdi ise canlı transkript akışını deniyoruz.",
                        "Bu metinler şu anda sadece DEMO, OpenAI'ye daha bağlamadık.",
                    ]

                    running_text = ""
                    for seg in demo_segments:
                        running_text = (running_text + " " + seg).strip()
                        await websocket.send_json(
                            {
                                "type": "partial_text",
                                "text": running_text,
                            }
                        )
                        await asyncio.sleep(0.8)

                    await websocket.send_json(
                        {
                            "type": "final_segment",
                            "text": running_text,
                        }
                    )

                # Mikrofon chunk'ları
                elif msg_type == "audio_chunk":
                    audio_b64 = payload.get("audio")
                    if not audio_b64:
                        await websocket.send_json(
                            {
                                "type": "error",
                                "message": "audio_chunk mesajında 'audio' alanı eksik.",
                            }
                        )
                        continue

                    try:
                        audio_bytes = base64.b64decode(audio_b64)
                    except Exception:
                        await websocket.send_json(
                            {
                                "type": "error",
                                "message": "Geçersiz base64 audio verisi.",
                            }
                        )
                        continue

                    audio_file.write(audio_bytes)

                    await websocket.send_json(
                        {
                            "type": "info",
                            "message": f"Audio chunk alındı, boyut={len(audio_bytes)} bayt",
                        }
                    )

                elif msg_type == "stop":
                    await websocket.send_json(
                        {
                            "type": "info",
                            "message": "Live session stopped by client",
                        }
                    )
                    break

                elif msg_type == "clear":
                    await websocket.send_json({"type": "reset"})

                else:
                    await websocket.send_json(
                        {
                            "type": "error",
                            "message": f"Unknown message type: {msg_type}",
                        }
                    )

        except WebSocketDisconnect:
            # Tarayıcı sayfayı kapattı / WS'i kesti, bu normal.
            print(f"[realtime] Client disconnected from session {session_id}")

    finally:
        audio_file.close()
        print(
            f"[realtime] Saved live audio for session {session_id} "
            f"to {audio_file_path}"
        )

        # Bu canlı kaydı Session kaydına bağla
        db = SessionLocal()
        try:
            db_session = (
                db.query(SessionModel)
                .filter(SessionModel.id == session_id)
                .first()
            )
            if db_session:
                db_session.audio_file_path = str(audio_file_path)
                db.commit()
                print(
                    f"[realtime] Session {session_id} audio_file_path "
                    f"set to {audio_file_path}"
                )
            else:
                print(f"[realtime] Session {session_id} not found in DB")
        finally:
            db.close()
