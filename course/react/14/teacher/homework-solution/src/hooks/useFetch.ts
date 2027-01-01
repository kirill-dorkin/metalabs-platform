// Свой хук: загрузка данных, ответ в data, loading и error
import { useEffect, useState } from "react";

export function useFetch<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      const res = await fetch(url);
      if (!res.ok) throw new Error("HTTP " + res.status);
      setData(await res.json());
      setLoading(false);
    }
    load().catch((e) => {
      setError(e.message);
      setLoading(false);
    });
  }, [url]);

  return { data, loading, error };
}
