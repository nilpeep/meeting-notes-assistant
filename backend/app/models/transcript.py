from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, Boolean, func
from sqlalchemy.orm import relationship

from app.db.session import Base


class Transcript(Base):
    __tablename__ = "transcripts"

    id = Column(Integer, primary_key=True, index=True)

    session_id = Column(Integer, ForeignKey("sessions.id", ondelete="CASCADE"), nullable=False)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    title = Column(String(255), nullable=False)

    original_language = Column(String(10), nullable=True)  # örn: "tr", "en"
    target_language = Column(String(10), nullable=True)    # translate için

    content = Column(Text, nullable=False)                 # asıl transkript
    translated_content = Column(Text, nullable=True)       # çevrilmiş hali

    has_speaker_labels = Column(Boolean, default=False)    # diarization kullanıldı mı?

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    session = relationship("Session", backref="transcripts")
    user = relationship("User", backref="transcripts")
