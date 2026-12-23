// React #5 · Самостоятельно · Пользователи — решение
import { useEffect, useState } from "react";

type User = { id: number; name: string; city: string };
type Status = "loading" | "ok" | "error";

function Timer() {
  const [seconds, setSeconds] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setSeconds((s) => s + 1), 1000);
    return () => {
      clearInterval(id);
      console.log("Таймер остановлен");
    };
  }, []);

  return <p className="timer">На странице: {seconds} с</p>;
}

export default function App() {
  const [status, setStatus] = useState<Status>("loading");
  const [users, setUsers] = useState<User[]>([]);
  const [query, setQuery] = useState("");
  const [showTimer, setShowTimer] = useState(true);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    setStatus("loading");
    async function load() {
      try {
        const res = await fetch("/users.json");
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data: User[] = await res.json();
        setUsers(data);
        setStatus("ok");
        console.log("Пользователей: " + data.length);
      } catch {
        setStatus("error");
      }
    }
    load();
  }, [reload]);

  const visible = users.filter((u) => u.name.toLowerCase().includes(query.toLowerCase()));

  useEffect(() => {
    document.title = "Найдено: " + visible.length;
  }, [visible.length]);

  return (
    <main>
      <h1>Пользователи</h1>
      {showTimer && <Timer />}
      <div className="row">
        <input placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button onClick={() => setShowTimer(!showTimer)}>{showTimer ? "Скрыть таймер" : "Показать таймер"}</button>
        <button onClick={() => setReload(reload + 1)}>Обновить</button>
      </div>
      {status === "loading" && <p className="status">Загрузка…</p>}
      {status === "error" && <p className="error">Ошибка загрузки</p>}
      {status === "ok" &&
        (visible.length === 0 ? (
          <p className="empty">Никого не нашли</p>
        ) : (
          <ul>
            {visible.map((u) => (
              <li key={u.id}>{u.name} · {u.city}</li>
            ))}
          </ul>
        ))}
    </main>
  );
}
