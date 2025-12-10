from typing import Annotated

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from openai import OpenAI

from app.core.config import settings
from app.core.dependencies import get_current_user
from app.models.user import User

router = APIRouter(prefix="/translate", tags=["translate"])

# OpenAI client
client = OpenAI(api_key=settings.OPENAI_API_KEY)


class TranslateRequest(BaseModel):
    text: str
    target_language: str = "en"  # örn: "en", "tr", "de"


class TranslateResponse(BaseModel):
    translated_text: str


@router.post("", response_model=TranslateResponse, status_code=status.HTTP_200_OK)
def translate_text_endpoint(
    payload: TranslateRequest,
    current_user: Annotated[User, Depends(get_current_user)],
) -> TranslateResponse:
    """
    Canlı transkript gibi anlık metinleri çevirmek için basit endpoint.
    Hiçbir şeyi DB'de saklamıyor, sadece çevirip geri dönüyor.
    """
    if not payload.text.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Text is empty.",
        )

    try:
        system_prompt = (
            "You are a translation engine. Translate the user's text into the "
            f"target language: {payload.target_language}. "
            "Return only the translated text, no explanations."
        )

        # Responses API ile çeviri
        response = client.responses.create(
            model=settings.OPENAI_TRANSLATION_MODEL,
            input=[
                {
                    "role": "system",
                    "content": system_prompt,
                },
                {
                    "role": "user",
                    "content": payload.text,
                },
            ],
        )

        # Yeni OpenAI Responses yapısı:
        # output[0].content[0].text
        translated = response.output[0].content[0].text

        return TranslateResponse(translated_text=translated)

    except Exception as e:
        # Hata mesajını çok detay vermeden dönelim
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Translation failed: {e}",
        )
