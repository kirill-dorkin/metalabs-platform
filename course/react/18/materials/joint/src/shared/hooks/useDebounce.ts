// Свой хук: значение «догоняет» с задержкой
import { useEffect, useState } from "react";

export function useDebounce<T>(value: T, delay: number): T {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setShown(value), delay);
    return () => clearTimeout(id);
  }, [value, delay]);
  return shown;
}
