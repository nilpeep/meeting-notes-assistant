import { apiClient } from "../client";

export interface Session {
  id: number;
  title: string;
  description: string | null;
  short_summary: string | null;
  audio_file_path: string | null;
  created_at: string;
  updated_at: string;
}

export interface SessionCreatePayload {
  title: string;
  description?: string;
}

export interface SessionUpdatePayload {
  title?: string;
  description?: string;
  short_summary?: string;
}

export const fetchSessions = async (): Promise<Session[]> => {
  const { data } = await apiClient.get<Session[]>("/sessions");
  return data;
};

export const createSession = async (
  payload: SessionCreatePayload
): Promise<Session> => {
  const { data } = await apiClient.post<Session>("/sessions", payload);
  return data;
};

export const getSession = async (id: number): Promise<Session> => {
  const { data } = await apiClient.get<Session>(`/sessions/${id}`);
  return data;
};

export const updateSession = async (
  id: number,
  payload: SessionUpdatePayload
): Promise<Session> => {
  const { data } = await apiClient.patch<Session>(`/sessions/${id}`, payload);
  return data;
};

export const deleteSession = async (id: number): Promise<void> => {
  await apiClient.delete(`/sessions/${id}`);
};
