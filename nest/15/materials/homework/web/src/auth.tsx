// Сессия на клиенте (как на совместной). ШАГ 1: state.from; ШАГ 2: RequireRole; ШАГИ 3–4: пара токенов
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate } from "react-router-dom";
import { api, getToken, setToken } from "./api";

type Auth = {
  token: string | null;
  notice: string; // сообщение на странице входа
  login: (token: string) => void;
  logout: (notice?: string) => void;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [token, setTokenState] = useState(getToken); // после F5 — из localStorage
  const [notice, setNotice] = useState("");

  const login = (t: string) => { setToken(t); setNotice(""); setTokenState(t); };
  const logout = useCallback((message = "") => {
    setToken(null);
    setTokenState(null);
    setNotice(message);
    queryClient.removeQueries(); // данные прошлого пользователя — из кэша прочь
  }, [queryClient]);

  // api.ts получил 401 с токеном — выходим и объясняем почему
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

// Кто вошёл — один запрос на сессию: staleTime: Infinity (имя не меняется, пока не выйдем)
export function useMe() {
  const { token } = useAuth();
  return useQuery({ queryKey: ["me"], queryFn: api.me, enabled: !!token, staleTime: Infinity });
}

// Охрана страницы: нет токена — на вход; есть — сначала спрашиваем сервер, кто это (/me)
export function RequireAuth({ children }: { children: ReactNode }) {
  const { token } = useAuth();
  const me = useMe();
  if (!token) return <Navigate to="/login" replace />;
  if (me.isPending) return <p className="loading">Проверяем вход…</p>;
  if (me.isError) return <p className="error">{me.error.message}</p>;
  return <>{children}</>;
}
