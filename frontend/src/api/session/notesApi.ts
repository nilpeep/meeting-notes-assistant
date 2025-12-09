import { apiClient } from "../client";

export interface Note {
  id: number;
  session_id: number;
  title: string | null;
  content: string;
  created_at: string;
  updated_at: string;
}

export interface NoteCreatePayload {
  title?: string | null;
  content: string;
}

export interface NoteUpdatePayload {
  title?: string | null;
  content?: string;
}

export const fetchNotesBySession = async (
  sessionId: number
): Promise<Note[]> => {
  const { data } = await apiClient.get<Note[]>(`/sessions/${sessionId}/notes`);
  return data;
};

export const createNote = async (
  sessionId: number,
  payload: NoteCreatePayload
): Promise<Note> => {
  const { data } = await apiClient.post<Note>(
    `/sessions/${sessionId}/notes`,
    payload
  );
  return data;
};

export const updateNote = async (
  id: number,
  payload: NoteUpdatePayload
): Promise<Note> => {
  const { data } = await apiClient.patch<Note>(`/notes/${id}`, payload);
  return data;
};

export const deleteNote = async (id: number): Promise<void> => {
  await apiClient.delete(`/notes/${id}`);
};
