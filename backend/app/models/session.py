from sqlalchemy import Column, Integer, String, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship

from app.db.session import Base


class Session(Base):
    __tablename__ = "sessions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id", ondelete="CASCADE"), nullable=False)

    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)

    # Oturumun kısa özeti (OpenAI ile sonra dolduracağız)
    short_summary = Column(Text, nullable=True)

    # Ses dosyasını nereye kaydettiysek onun yolu/url'si
    audio_file_path = Column(String(512), nullable=True)

    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
    )

    user = relationship("User", backref="sessions")
    # ileride: transcripts = relationship(...), notes = relationship(...), audio_records vs.
