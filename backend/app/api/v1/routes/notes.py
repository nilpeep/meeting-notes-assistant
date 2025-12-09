from typing import List

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session as OrmSession

from app.api.deps import get_db, get_current_user
from app.models.user import User
from app.models.session import Session as SessionModel
from app.models.note import Note as NoteModel
from app.schemas.note import NoteCreate, NoteRead, NoteUpdate

router = APIRouter(tags=["notes"])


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
    "/sessions/{session_id}/notes",
    response_model=NoteRead,
    status_code=status.HTTP_201_CREATED,
)
def create_note_for_session(
    session_id: int,
    payload: NoteCreate,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_session_owned_or_404(db, session_id, current_user.id)

    note = NoteModel(
        session_id=session_id,
        user_id=current_user.id,
        title=payload.title,
        content=payload.content,
    )
    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@router.get(
    "/sessions/{session_id}/notes",
    response_model=List[NoteRead],
)
def list_notes_for_session(
    session_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    _get_session_owned_or_404(db, session_id, current_user.id)

    notes = (
        db.query(NoteModel)
        .filter(
            NoteModel.session_id == session_id,
            NoteModel.user_id == current_user.id,
        )
        .order_by(NoteModel.created_at.desc())
        .all()
    )
    return notes


@router.patch(
    "/notes/{note_id}",
    response_model=NoteRead,
)
def update_note(
    note_id: int,
    payload: NoteUpdate,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    note = db.get(NoteModel, note_id)
    if not note or note.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found",
        )

    data = payload.model_dump(exclude_unset=True)
    for field, value in data.items():
        setattr(note, field, value)

    db.add(note)
    db.commit()
    db.refresh(note)
    return note


@router.delete(
    "/notes/{note_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_note(
    note_id: int,
    db: OrmSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    note = db.get(NoteModel, note_id)
    if not note or note.user_id != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Note not found",
        )
    db.delete(note)
    db.commit()
    return None
