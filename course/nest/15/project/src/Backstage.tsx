// За кулисами: что лежит в localStorage и какие запросы ушли. То же самое видно в F12: Application и Network
import { useEffect, useState } from "react";
import { journal } from "./server";
import { useSession } from "./session";

export default function Backstage() {
  const [, redraw] = useState(0);
  useSession(); // карта изменилась: прочитаем localStorage ещё раз

  useEffect(() => {
    const update = () => redraw((n) => n + 1);
    window.addEventListener("journal", update);
    return () => window.removeEventListener("journal", update);
  }, []);

  return (
    <section className="backstage">
      <div>
        <h2>Память браузера</h2>
        <code className="memory">{localStorage.getItem("pass")?.replaceAll(",", ", ") ?? "пусто"}</code>
      </div>
      <div>
        <h2>Запросы</h2>
        <ol>
          {journal.length === 0 && <li>пока ни одного</li>}
          {journal.slice(-3).map((line) => (
            <li key={line.n}>{line.request} <b className={line.status < 400 ? "ok" : "bad"}>{line.status}</b></li>
          ))}
        </ol>
      </div>
    </section>
  );
}
