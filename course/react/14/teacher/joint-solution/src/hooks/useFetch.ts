// Свой хук: загрузка данных с тремя состояниями
import { useEffect, useState } from "react";

type Status = "loading" | "ok" | "error";

export function useFetch<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<Status>("loading");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let ignore = false;
    setStatus("loading");
    fetch(url)
      .then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then((json: T) => {
        if (ignore) return;
        setData(json);
        setStatus("ok");
      })
      .catch((e: Error) => {
        if (ignore) return;
        setError(e.message);
        setStatus("error");
      });
    return () => {
      ignore = true;
    };
  }, [url]);

  return { data, status, error };
}
