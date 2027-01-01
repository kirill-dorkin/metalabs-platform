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
    async function load() {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      const json = await res.json();
      if (ignore) return;
      setData(json);
      setStatus("ok");
    }
    load().catch((e) => {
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
