// Контекст: вся страница знает, есть ли у гостя карта
import { useQueryClient } from "@tanstack/react-query";
import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { readPass, type Pass } from "./pass";

type Session = { pass: Pass | null; checkOut: () => void };
const SessionContext = createContext<Session | null>(null);

export function SessionProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [pass, setPass] = useState(readPass);

  useEffect(() => {
    const update = (e: Event) => setPass((e as CustomEvent<Pass>).detail);
    window.addEventListener("pass", update);
    return () => window.removeEventListener("pass", update);
  }, []);

  // кнопка «Сдать карту»
  function checkOut() {
    setPass(null);
    // ▸ 7
    localStorage.removeItem("pass");
    queryClient.removeQueries();
    // ◂
  }

  return <SessionContext.Provider value={{ pass, checkOut }}>{children}</SessionContext.Provider>;
}

export function useSession() {
  const session = useContext(SessionContext);
  if (!session) throw new Error("useSession работает только внутри SessionProvider");
  return session;
}
