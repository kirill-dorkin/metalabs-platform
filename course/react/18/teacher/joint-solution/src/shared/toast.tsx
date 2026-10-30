// Тосты: контекст + портал
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";

type Kind = "ok" | "error";
type Toast = { text: string; kind: Kind } | null;
type ToastValue = { show: (text: string, kind?: Kind) => void };

const ToastContext = createContext<ToastValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast>(null);
  const show = useCallback((text: string, kind: Kind = "ok") => setToast({ text, kind }), []);

  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(id);
  }, [toast]);

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast && createPortal(<div className={"toast " + toast.kind}>{toast.text}</div>, document.body)}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const value = useContext(ToastContext);
  if (!value) throw new Error("useToast — только внутри ToastProvider");
  return value;
}
