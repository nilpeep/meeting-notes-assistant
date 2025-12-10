import asyncio
import json
from typing import Any

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

router = APIRouter(prefix="/ws", tags=["realtime"])


@router.websocket("/sessions/{session_id}/live")
async def live_session_ws(websocket: WebSocket, session_id: int) -> None:
    """
    Şimdilik DEMO: client 'start_demo' yolladığında
    birkaç satırlık sahte canlı transkript akıtıyoruz.

    Sonraki adımda buraya:
      - gelen audio chunk'larını alacağız
      - OpenAI Realtime / streaming'e forward edeceğiz
      - oradan gelen gerçek transcript event'lerini geri göndereceğiz.
    """
    await websocket.accept()
    await websocket.send_json(
        {
            "type": "info",
            "message": f"Connected to live session {session_id}",
        }
    )

    try:
        while True:
            msg = await websocket.receive_text()
            try:
                payload: dict[str, Any] = json.loads(msg)
            except json.JSONDecodeError:
                await websocket.send_json(
                    {
                        "type": "error",
                        "message": "Invalid JSON message",
                    }
                )
                continue

            msg_type = payload.get("type")

            # Demo akışı başlat
            if msg_type == "start_demo":
                demo_segments = [
                    "Toplantı başladı.",
                    "Bugünkü gündem: akıllı not asistanı projesi.",
                    "Önce backend mimarisini konuşuyoruz.",
                    "Şimdi ise canlı transkript akışını deniyoruz.",
                    "Bu metinler şu anda sadece DEMO, OpenAI bağlı değil.",
                ]

                running_text = ""
                for seg in demo_segments:
                    # Parça parça gelen text gibi davranalım
                    if running_text:
                        running_text += " " + seg
                    else:
                        running_text = seg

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

            # Client canlı oturumu durdurmak isterse
            elif msg_type == "stop":
                await websocket.send_json(
                    {
                        "type": "info",
                        "message": "Live session stopped by client",
                    }
                )
                break

            # Realtime alanı temizleme isteği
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
        # Kullanıcı sayfayı kapattı / bağlantı koptu
        return
