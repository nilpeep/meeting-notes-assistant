// src/api/user/authApi.ts
import { apiClient } from "../client";

export interface RegisterPayload {
  email: string;
  full_name: string;
  password: string;
}

export interface LoginPayload {
  email: string;
  password: string;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  created_at: string;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
}

export const registerUser = async (payload: RegisterPayload) => {
  const { data } = await apiClient.post<User>("/auth/register", payload);
  return data;
};

export const loginUser = async (payload: LoginPayload) => {
  const { data } = await apiClient.post<TokenResponse>("/auth/login", payload);
  return data;
};

export const fetchMe = async () => {
  const { data } = await apiClient.get<User>("/auth/me");
  return data;
};
