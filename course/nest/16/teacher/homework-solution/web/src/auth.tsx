// Сессия на клиенте (урок 15). Вход отдаёт профиль сразу — кладём его в кэш без лишнего запроса
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api, getToken, setToken } from "./api";
import type { Login } from "./types";

type Auth = { token: string | null; notice: string; login: (data: Login) => void; logout: (notice?: string) => void };

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setTokenState] = useState(getToken);
  const [notice, setNotice] = useState("");

  const login = (data: Login) => {
    setToken(data.accessToken);
    queryClient.setQueryData(["me"], data.user); // профиль уже есть — /auth/me не нужен
    setNotice("");
    setTokenState(data.accessToken);
  };
  // выход: личное (профиль, избранное) — из кэша прочь, публичный каталог остаётся
  const logout = useCallback((message = "") => {
    setToken(null);
    setTokenState(null);
    setNotice(message);
    queryClient.removeQueries({ queryKey: ["me"] });
    queryClient.removeQueries({ queryKey: ["favorites"] });
  }, [queryClient]);

  useEffect(() => {
    const expired = () => logout("Сессия истекла — войдите снова");
    window.addEventListener("auth:expired", expired);
    return () => window.removeEventListener("auth:expired", expired);
  }, [logout]);

  return <AuthContext.Provider value={{ token, notice, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth — только внутри <AuthProvider>");
  return auth;
}

export function useMe() {
  const { token } = useAuth();
  return useQuery({ queryKey: ["me"], queryFn: api.me, enabled: !!token, staleTime: Infinity });
}

// закрытая страница: нет входа — на /login, запомнив адрес (урок 15)
export function RequireAuth({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const location = useLocation();
  if (!token) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  return <>{children}</>;
}
