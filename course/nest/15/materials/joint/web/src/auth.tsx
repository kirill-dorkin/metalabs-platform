// Сессия на клиенте. Готово: тип Auth, контекст, useAuth.
// ШАГ 2: AuthProvider, useMe, RequireAuth
import { createContext, useContext, type ReactNode } from "react";

type Auth = {
  token: string | null;
  login: (token: string) => void;
  logout: (notice?: string) => void;
};

const AuthContext = createContext<Auth | null>(null);

// ШАГ 2: вместо null отдайте { token, login, logout }
export function AuthProvider({ children }: { children: ReactNode }) {
  return <AuthContext.Provider value={null}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const auth = useContext(AuthContext);
  if (!auth) throw new Error("useAuth: в контексте пусто, проверьте AuthProvider");
  return auth;
}
