// Пульт готов: показывает, что лежит в сторе и какие действия пришли последними
import { useAppSelector } from "./hooks";

export default function Console() {
  const { items, status } = useAppSelector((s) => s.news);
  const log = useAppSelector((s) => s.log);

  return (
    <section className="console" aria-label="Пульт связи">
      <h2>Пульт связи</h2>
      <p>status: <b className={status}>"{status}"</b></p>
      <p>новостей: <b>{items.length}</b></p>
      <ol>
        {log.length === 0 && <li>Действий ещё не было</li>}
        {log.slice(-2).map((type, i) => (
          <li key={log.length + "-" + i} className={type.split("/")[2]}>{type}</li>
        ))}
      </ol>
    </section>
  );
}
