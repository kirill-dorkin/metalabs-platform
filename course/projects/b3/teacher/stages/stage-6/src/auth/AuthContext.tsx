// Кто вошёл: сессия в Context + localStorage (переживает F5).
// Токен передаём в API (setToken) — он пойдёт в заголовке Authorization.
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useState, type ReactNode } from "react";
import { api, setToken, type Session, type User } from "../api";

const KEY = "zerno-session";

type Auth = {
  user: User | null;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};

const AuthContext = createContext<Auth | null>(null);

function readSession(): Session | null {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) ?? "null") as Session | null;
    setToken(s?.token ?? null); // до первого запроса: страницы после F5 уже с токеном
    return s;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readSession);
  const queryClient = useQueryClient();

  async function login(email: string, password: string) {
    const s = await api.login(email, password); // ошибка (401) улетит в форму входа
    setToken(s.token);
    localStorage.setItem(KEY, JSON.stringify(s));
    setSession(s);
  }

  function logout() {
    setToken(null);
    localStorage.removeItem(KEY);
    setSession(null);
    queryClient.clear(); // данные прошлого сотрудника не должны увидеть следующие
  }

  return <AuthContext.Provider value={{ user: session?.user ?? null, login, logout }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth — только внутри <AuthProvider>");
  return ctx;
}
