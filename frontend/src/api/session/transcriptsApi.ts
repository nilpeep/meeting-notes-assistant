import { apiClient } from "../client";

export interface Transcript {
  id: number;
  session_id: number;
  title: string;
  content: string;
  original_language: string | null;
  target_language: string | null;
  translated_content: string | null;
  has_speaker_labels: boolean;
  created_at: string;
  updated_at: string;
}

export interface TranscriptCreatePayload {
  title: string;
  content: string;
  original_language?: string | null;
  target_language?: string | null;
  translated_content?: string | null;
  has_speaker_labels?: boolean;
}

export interface TranscriptUpdatePayload {
  title?: string;
  content?: string;
  original_language?: string | null;
  target_language?: string | null;
  translated_content?: string | null;
  has_speaker_labels?: boolean;
}

export const fetchTranscriptsBySession = async (
  sessionId: number
): Promise<Transcript[]> => {
  const { data } = await apiClient.get<Transcript[]>(
    `/sessions/${sessionId}/transcripts`
  );
  return data;
};

export const createTranscript = async (
  sessionId: number,
  payload: TranscriptCreatePayload
): Promise<Transcript> => {
  const { data } = await apiClient.post<Transcript>(
    `/sessions/${sessionId}/transcripts`,
    payload
  );
  return data;
};

export const updateTranscript = async (
  id: number,
  payload: TranscriptUpdatePayload
): Promise<Transcript> => {
  const { data } = await apiClient.patch<Transcript>(
    `/transcripts/${id}`,
    payload
  );
  return data;
};

export const deleteTranscript = async (id: number): Promise<void> => {
  await apiClient.delete(`/transcripts/${id}`);
};

export const downloadTranscript = async (id: number): Promise<Blob> => {
  const { data } = await apiClient.get(`/transcripts/${id}/download`, {
    responseType: "blob",
  });
  return data as Blob;
};

export interface TranscriptGeneratePayload {
  title: string;
  original_language?: string | null;
  target_language?: string | null;
  diarization?: boolean;
}

export const generateTranscriptFromAudio = async (
  sessionId: number,
  payload: TranscriptGeneratePayload
): Promise<Transcript> => {
  const { data } = await apiClient.post<Transcript>(
    `/sessions/${sessionId}/transcripts/generate`,
    payload
  );
  return data;
};
