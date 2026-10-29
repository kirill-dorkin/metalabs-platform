// Пользователь: контекст, провайдер и хук
import { createContext, useContext, useState, type ReactNode } from "react";

type UserValue = { user: string | null; login: (name: string) => void; logout: () => void };

const UserContext = createContext<UserValue | null>(null);

export function UserProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<string | null>(null);

  function login(name: string) {
    setUser(name);
    console.log("Вход: " + name);
  }

  function logout() {
    setUser(null);
    console.log("Выход");
  }

  return <UserContext.Provider value={{ user, login, logout }}>{children}</UserContext.Provider>;
}

export function useUser() {
  const value = useContext(UserContext);
  if (!value) throw new Error("useUser — только внутри UserProvider");
  return value;
}
