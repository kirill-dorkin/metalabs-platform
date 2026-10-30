// Сессия на клиенте: пара токенов, охрана по входу и по роли
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { Navigate, useLocation } from "react-router-dom";
import { api, getAccess, setSession } from "./api";
import type { Pair, Role } from "./types";

type Auth = {
  signedIn: boolean;
  notice: string;
  login: (pair: Pair) => void;
  logout: () => Promise<void>;
};

const AuthContext = createContext<Auth | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [signedIn, setSignedIn] = useState(() => !!getAccess());
  const [notice, setNotice] = useState("");

  const end = useCallback((message: string) => {
    setSession(null);
    setSignedIn(false);
    setNotice(message);
    queryClient.removeQueries();
  }, [queryClient]);

  const login = (pair: Pair) => { setSession(pair); setNotice(""); setSignedIn(true); };
  // выход по кнопке: сначала сервер забывает refresh, потом чистим у себя
  const logout = async () => { await api.logout().catch(() => undefined); end(""); };

  useEffect(() => {
    const expired = () => end("Сессия истекла — войдите снова");
    window.addEventListener("auth:expired", expired);
    return () => window.removeEventListener("auth:expired", expired);
  }, [end]);

  return <AuthContext.Provider value={{ signedIn, notice, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth — только внутри <AuthProvider>");
  return auth;
}

export function useMe() {
  const { signedIn } = useAuth();
  return useQuery({ queryKey: ["me"], queryFn: api.me, enabled: signedIn, staleTime: Infinity });
}

// нет входа — на /login, но запоминаем, куда хотели (state.from)
export function RequireAuth({ children }: { children: ReactNode }) {
  const { signedIn } = useAuth();
  const location = useLocation();
  const me = useMe();
  if (!signedIn) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (me.isPending) return <p className="loading">Проверяем вход…</p>;
  if (me.isError) return <p className="error">{me.error.message}</p>;
  return <>{children}</>;
}

// страница только для роли — остальным «Нет доступа» (сервер всё равно проверит сам: 403)
export function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const me = useMe();
  if (me.data?.role !== role) return <p className="forbidden">Нет доступа</p>;
  return <>{children}</>;
}
