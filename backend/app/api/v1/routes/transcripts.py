from typing import List

from fastapi import APIRouter, Depends, HTTPException, status, Response
from sqlalchemy.orm import Session as OrmSession

from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.session import Session as SessionModel
from app.models.transcript import Transcript as TranscriptModel
from app.schemas.transcript import (
    TranscriptCreate,
    TranscriptRead,
    TranscriptUpdate,
    TranscriptGenerateRequest,
)
from app.services.transcription_service import (
    transcribe_audio_file,
    translate_text,
)
from app.core.config import settings

router = APIRouter(tags=["transcripts"])


def _get_session_owned_or_404(
    db: OrmSession, session_id: int, user_id: int
) -> SessionModel:
    session = db.get(SessionModel, session_id)
    if not session or session.user_id != user_id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )
    return session


@router.post(
    "/sessions/{session_id}/transcripts",
    response_model=TranscriptRead,
    status_code=status.HTTP_201_CREATED,
)
def create_transcript_for_session(
    session_id: int,
    payload: TranscriptCreate,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_session_owned_or_404(db, session_id, current_user.id)

    transcript = TranscriptModel(
        session_id=session_id,
        user_id=current_user.id,
        title=payload.title,
        content=payload.content,
        original_language=payload.original_language,
        target_language=payload.target_language,
        translated_content=payload.translated_content,
        has_speaker_labels=payload.has_speaker_labels or False,
    )
    db.add(transcript)
    db.commit()
    db.refresh(transcript)
    return transcript


@router.get(
    "/sessions/{session_id}/transcripts",
    response_model=List[TranscriptRead],
)
def list_transcripts_for_session(
    session_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_session_owned_or_404(db, session_id, current_user.id)

    transcripts = (
        db.query(TranscriptModel)
        .filter(
            TranscriptModel.session_id == session_id,
            TranscriptModel.user_id == current_user.id,
        )
        .order_by(TranscriptModel.created_at.desc())
        .all()
    )
    return transcripts


@router.get(
    "/transcripts/{transcript_id}",
    response_model=TranscriptRead,
)
def get_transcript(
    transcript_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    transcript = db.get(TranscriptModel, transcript_id)
    if not transcript or transcript.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcript not found",
        )
    return transcript


@router.patch(
    "/transcripts/{transcript_id}",
    response_model=TranscriptRead,
)
def update_transcript(
    transcript_id: int,
    payload: TranscriptUpdate,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    transcript = db.get(TranscriptModel, transcript_id)
    if not transcript or transcript.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcript not found",
        )

    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(transcript, field, value)

    db.add(transcript)
    db.commit()
    db.refresh(transcript)
    return transcript


@router.delete(
    "/transcripts/{transcript_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_transcript(
    transcript_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    transcript = db.get(TranscriptModel, transcript_id)
    if not transcript or transcript.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcript not found",
        )
    db.delete(transcript)
    db.commit()
    return None


@router.get("/transcripts/{transcript_id}/download")
def download_transcript(
    transcript_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    transcript = db.get(TranscriptModel, transcript_id)
    if not transcript or transcript.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Transcript not found",
        )

    content = transcript.translated_content or transcript.content or ""
    filename = f"session-{transcript.session_id}-transcript-{transcript.id}.txt"

    return Response(
        content,
        media_type="text/plain; charset=utf-8",
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"'
        },
    )

@router.post(
    "/sessions/{session_id}/transcripts/generate",
    response_model=TranscriptRead,
    status_code=status.HTTP_201_CREATED,
)
def generate_transcript_from_audio(
    session_id: int,
    payload: TranscriptGenerateRequest,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Session kullanıcıya ait mi ve audio var mı?
    session = db.get(SessionModel, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    if not session.audio_file_path:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This session does not have an audio file.",
        )

    # OpenAI API key var mı?
    if not settings.OPENAI_API_KEY:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="OPENAI_API_KEY is not configured on the server.",
        )

    # 1) Ses dosyasını transcribe et
    try:
        text = transcribe_audio_file(
            session.audio_file_path,
            original_language=payload.original_language,
            diarization=payload.diarization,
        )
    except Exception as exc:  # istersen loglarsın
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to transcribe audio: {exc}",
        )

    # 2) İstenirse çeviri yap
    translated = None
    if payload.target_language:
        try:
            translated = translate_text(
                text,
                target_language=payload.target_language,
            )
        except Exception as exc:
            # Çeviri hatalı olsa bile orijinal transkript kaydedilsin
            translated = None

    # 3) Transcript kaydını oluştur
    transcript = TranscriptModel(
        session_id=session_id,
        user_id=current_user.id,
        title=payload.title,
        content=text,
        original_language=payload.original_language,
        target_language=payload.target_language,
        translated_content=translated,
        has_speaker_labels=payload.diarization,
    )
    db.add(transcript)
    db.commit()
    db.refresh(transcript)

    return transcript
