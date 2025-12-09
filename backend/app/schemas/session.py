from datetime import datetime
from typing import Optional

from pydantic import BaseModel


class SessionBase(BaseModel):
    title: str
    description: Optional[str] = None


class SessionCreate(SessionBase):
    # şimdilik sadece title/description; ileride burada config gibi alanlar olabilir
    pass


class SessionUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    short_summary: Optional[str] = None


class SessionRead(SessionBase):
    id: int
    short_summary: Optional[str] = None
    audio_file_path: Optional[str] = None
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True
