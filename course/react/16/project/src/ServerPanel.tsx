// Пульт готов: показывает, сколько записей на сервере, сколько в книге (в кэше) и какие запросы ушли последними
import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { getCount, journal, savedCount } from "./server";

export default function ServerPanel() {
  const count = useQuery({ queryKey: ["book", "count"], queryFn: getCount });
  const [, update] = useState(0);

  // сервер сообщает событием, что в журнале новая строка
  useEffect(() => {
    const redraw = () => update((n) => n + 1);
    window.addEventListener("server", redraw);
    return () => window.removeEventListener("server", redraw);
  }, []);

  const saved = savedCount(), inBook = count.data ?? saved;

  return (
    <section className="server" aria-label="Сервер лагеря">
      <p>На сервере <b>{saved}</b></p>
      <p className={inBook === saved ? "" : "late"}>В книге <b>{inBook}</b></p>
      <ol>
        {journal.slice(-3).map((line) => (
          <li key={line.n} className={line.status}>
            {line.request} <i>{line.status}</i>
          </li>
        ))}
      </ol>
    </section>
  );
}
