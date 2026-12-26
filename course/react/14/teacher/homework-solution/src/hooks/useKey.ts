// Свой хук: реакция на клавишу
import { useEffect, useRef } from "react";

export function useKey(key: string, handler: () => void) {
  // последний handler — в ref: подписка одна, а функция всегда свежая
  const handlerRef = useRef(handler);
  useEffect(() => {
    handlerRef.current = handler;
  });

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === key) {
        e.preventDefault(); // иначе «/» напечатается в поле
        handlerRef.current();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [key]);
}
