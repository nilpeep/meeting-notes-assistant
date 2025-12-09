from typing import Optional, Any

from app.core.config import settings
from app.core.openai_client import get_openai_client

def _format_timestamp(seconds: float | int | None) -> str:
    """
    12.345 -> '00:00:12.345' gibi okunabilir timestamp döner.
    None gelirse boş string.
    """
    if seconds is None:
        return ""
    try:
        total_ms = int(round(float(seconds) * 1000))
    except (TypeError, ValueError):
        return ""
    total_seconds, ms = divmod(total_ms, 1000)
    hours, rem = divmod(total_seconds, 3600)
    minutes, secs = divmod(rem, 60)
    return f"{hours:02d}:{minutes:02d}:{secs:02d}.{ms:03d}"

def transcribe_audio_file(
    file_path: str,
    *,
    original_language: Optional[str] = None,
    diarization: bool = False,
) -> str:
    """
    Ses dosyasını OpenAI ile transcribe eder.

    diarization=True ise:
      - gpt-4o-transcribe-diarize modeli kullanılır
      - response_format='diarized_json'
      - chunking_strategy='auto'
      - Gelen segmentleri "speaker: text" formatında birleştirip döner.

    diarization=False ise:
      - OPENAI_TRANSCRIPTION_MODEL (örn: gpt-4o-mini-transcribe)
      - response.text döner.
    """
    client = get_openai_client()

    with open(file_path, "rb") as f:
        if diarization:
            # Speaker-aware diarization
            response: Any = client.audio.transcriptions.create(
                model=settings.OPENAI_DIARIZATION_MODEL,
                file=f,
                response_format="diarized_json",
                chunking_strategy="auto",
                language=original_language or None,
            )

            # response.segments -> [{ speaker, text, start, end, ... }]
            segments = getattr(response, "segments", None)
            if segments is None and isinstance(response, dict):
                segments = response.get("segments")

            if segments:
                lines: list[str] = []
                for seg in segments:
                    # segment attr/dict iki tür de olabilir
                    speaker = getattr(seg, "speaker", None)
                    if speaker is None and isinstance(seg, dict):
                        speaker = seg.get("speaker")

                    text = getattr(seg, "text", None)
                    if text is None and isinstance(seg, dict):
                        text = seg.get("text", "")

                    start = getattr(seg, "start", None)
                    end = getattr(seg, "end", None)
                    if isinstance(seg, dict):
                        if start is None:
                            start = seg.get("start")
                        if end is None:
                            end = seg.get("end")

                    speaker_label = speaker or "speaker"
                    text_str = text or ""

                    start_ts = _format_timestamp(start)
                    end_ts = _format_timestamp(end)

                    if start_ts and end_ts:
                        prefix = f"[{start_ts} - {end_ts}] {speaker_label}:"
                    elif start_ts:
                        prefix = f"[{start_ts}] {speaker_label}:"
                    else:
                        prefix = f"{speaker_label}:"

                    lines.append(f"{prefix} {text_str}".rstrip())

                return "\n".join(lines)

            # Fallback: sadece full text alanı varsa
            text_attr = getattr(response, "text", None)
            if text_attr:
                return text_attr
            if isinstance(response, dict):
                return str(response.get("text", ""))

            return ""

        # diarization = False → düz transcript
        response = client.audio.transcriptions.create(
            model=settings.OPENAI_TRANSCRIPTION_MODEL,
            file=f,
            language=original_language or None,
        )
        text_attr = getattr(response, "text", None)
        if text_attr:
            return text_attr
        if isinstance(response, dict):
            return str(response.get("text", ""))

        return ""


def translate_text(
    text: str,
    *,
    target_language: Optional[str],
) -> Optional[str]:
    """
    Verilen metni hedef dile çevirir.
    target_language None ise None döner (çeviri yok).
    """
    if not target_language:
        return None

    client = get_openai_client()

    completion = client.chat.completions.create(
        model=settings.OPENAI_TRANSLATION_MODEL,
        messages=[
            {
                "role": "system",
                "content": (
                    "You are a translation assistant. "
                    "Translate the user's text into the target language, "
                    "preserving speaker labels (like 'speaker 1: ...') if present."
                ),
            },
            {
                "role": "user",
                "content": f"Target language: {target_language}\n\n{text}",
            },
        ],
    )

    return completion.choices[0].message.content or ""
