from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class TranscriptBase(BaseModel):
    title: str
    content: str
    original_language: Optional[str] = None
    target_language: Optional[str] = None
    translated_content: Optional[str] = None
    has_speaker_labels: Optional[bool] = False


class TranscriptCreate(TranscriptBase):
    pass
    # ileride: sadece audio + language verip backend'in OpenAI ile doldurması da olabilir


class TranscriptUpdate(BaseModel):
    title: Optional[str] = None
    content: Optional[str] = None
    translated_content: Optional[str] = None
    original_language: Optional[str] = None
    target_language: Optional[str] = None
    has_speaker_labels: Optional[bool] = None


class TranscriptRead(TranscriptBase):
    id: int
    session_id: int
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

class TranscriptGenerateRequest(BaseModel):
    title: str
    original_language: Optional[str] = None
    target_language: Optional[str] = None
    diarization: bool = False
