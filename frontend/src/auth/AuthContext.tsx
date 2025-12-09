// src/auth/AuthContext.tsx

import React, { createContext, useContext, useEffect, useState } from "react";
import { fetchMe, loginUser, registerUser } from "../api/user/authApi";
import type { RegisterPayload, LoginPayload, User } from "../api/user/authApi";

interface AuthContextValue {
  user: User | null;
  isLoading: boolean;
  login: (payload: LoginPayload) => Promise<void>;
  register: (payload: RegisterPayload) => Promise<void>;
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Sayfa refresh sonrası user'ı tekrar yükle
  useEffect(() => {
    const token = window.localStorage.getItem("access_token");
    if (!token) {
      setIsLoading(false);
      return;
    }

    fetchMe()
      .then((u) => setUser(u))
      .catch(() => {
        window.localStorage.removeItem("access_token");
        setUser(null);
      })
      .finally(() => setIsLoading(false));
  }, []);

  const login = async (payload: LoginPayload) => {
    const tokenRes = await loginUser(payload);
    window.localStorage.setItem("access_token", tokenRes.access_token);
    const u = await fetchMe();
    setUser(u);
  };

  const register = async (payload: RegisterPayload) => {
    // 1) Önce backend'de kullanıcıyı oluştur
    await registerUser(payload);
    // 2) Sonra otomatik login yap
    await login({ email: payload.email, password: payload.password });
  };

  const logout = () => {
    window.localStorage.removeItem("access_token");
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isLoading,
        login,
        register,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = (): AuthContextValue => {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used within AuthProvider");
  }
  return ctx;
};
