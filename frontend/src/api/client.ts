// src/api/client.ts
import axios from "axios";

export const apiClient = axios.create({
  baseURL: "http://localhost:8000/api/v1",
});

apiClient.interceptors.request.use((config) => {
  const token = window.localStorage.getItem("access_token");
  if (token) {
    config.headers = config.headers ?? {};
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
