import os
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, status, UploadFile, File
from fastapi.responses import FileResponse

from app.core.config import settings

from typing import List

from sqlalchemy.orm import Session as OrmSession

from app.api.deps import get_db, get_current_user
from app.models.session import Session as SessionModel
from app.models.user import User
from app.schemas.session import SessionCreate, SessionRead, SessionUpdate

router = APIRouter(prefix="/sessions", tags=["sessions"])


@router.post(
    "",
    response_model=SessionRead,
    status_code=status.HTTP_201_CREATED,
)
def create_session(
    payload: SessionCreate,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = SessionModel(
        user_id=current_user.id,
        title=payload.title,
        description=payload.description,
    )
    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.get("", response_model=List[SessionRead])
def list_sessions(
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    sessions = (
        db.query(SessionModel)
        .filter(SessionModel.user_id == current_user.id)
        .order_by(SessionModel.created_at.desc())
        .all()
    )
    return sessions


@router.get("/{session_id}", response_model=SessionRead)
def get_session(
    session_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.get(SessionModel, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )
    return session


@router.patch("/{session_id}", response_model=SessionRead)
def update_session(
    session_id: int,
    payload: SessionUpdate,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.get(SessionModel, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(session, field, value)

    db.add(session)
    db.commit()
    db.refresh(session)
    return session


@router.delete(
    "/{session_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_session(
    session_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.get(SessionModel, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )
    db.delete(session)
    db.commit()
    return None

@router.post(
    "/{session_id}/audio",
    response_model=SessionRead,
    status_code=status.HTTP_200_OK,
)
async def upload_session_audio(
    session_id: int,
    file: UploadFile = File(...),
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.get(SessionModel, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    # Sadece ses dosyasına izin ver
    if not file.content_type or not file.content_type.startswith("audio/"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only audio files are allowed.",
        )

    upload_dir = Path(settings.AUDIO_UPLOAD_DIR)
    upload_dir.mkdir(parents=True, exist_ok=True)

    _, ext = os.path.splitext(file.filename or "")
    unique_name = f"session_{session_id}_{uuid.uuid4().hex}{ext or '.wav'}"
    dest_path = upload_dir / unique_name

    # akış halinde dosyayı kaydet
    with dest_path.open("wb") as out_file:
        while True:
            chunk = await file.read(1024 * 1024)
            if not chunk:
                break
            out_file.write(chunk)

    # Eski ses dosyası varsa silebiliriz
    if session.audio_file_path and os.path.exists(session.audio_file_path):
        try:
            os.remove(session.audio_file_path)
        except OSError:
            pass

    session.audio_file_path = str(dest_path)
    db.add(session)
    db.commit()
    db.refresh(session)

    return session


@router.get(
    "/{session_id}/audio",
)
def stream_session_audio(
    session_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    session = db.get(SessionModel, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    if not session.audio_file_path or not os.path.exists(
        session.audio_file_path
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audio file not found",
        )

    filename = os.path.basename(session.audio_file_path)

    return FileResponse(
        session.audio_file_path,
        media_type="audio/mpeg",
        filename=filename,
    )


@router.get(
    "/{session_id}/audio/download",
)
def download_session_audio(
    session_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Şimdilik stream endpoint ile aynı davranıyor,
    # ama ayrı path indir butonuna güzel gidiyor :)
    session = db.get(SessionModel, session_id)
    if not session or session.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Session not found",
        )

    if not session.audio_file_path or not os.path.exists(
        session.audio_file_path
    ):
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Audio file not found",
        )

    filename = os.path.basename(session.audio_file_path)

    return FileResponse(
        session.audio_file_path,
        media_type="audio/mpeg",
        filename=filename,
    )

