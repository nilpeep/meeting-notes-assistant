import { apiClient } from "./client";

export interface TranslateRequest {
  text: string;
  targetLanguage: string;
}

interface TranslateResponse {
  translated_text: string;
}

export async function translateText({
  text,
  targetLanguage,
}: TranslateRequest): Promise<string> {
  const res = await apiClient.post<TranslateResponse>("/translate", {
    text,
    target_language: targetLanguage,
  });

  return res.data.translated_text;
}
