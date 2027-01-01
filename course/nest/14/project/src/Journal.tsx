// Журнал готов: последние запросы страницы, как на вкладке Network
import { useEffect, useState } from "react";
import { journal } from "./net";

export default function Journal() {
  const [, redraw] = useState(0);

  useEffect(() => {
    const update = () => redraw((n) => n + 1);
    window.addEventListener("journal", update);
    return () => window.removeEventListener("journal", update);
  }, []);

  return (
    <section className="journal">
      <h2>Запросы к серверу</h2>
      <ol>
        {journal.length === 0 && <li>Запросов ещё не было</li>}
        {journal.slice(-3).map((line) => (
          <li key={line.n}>
            {line.request}
            <b className={line.status >= 200 && line.status < 300 ? "ok" : "bad"}>
              {line.status || "нет ответа"}
            </b>
          </li>
        ))}
      </ol>
    </section>
  );
}
