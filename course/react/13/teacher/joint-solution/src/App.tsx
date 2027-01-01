// React #13 · Практика урока · Меню с сервера на Redux — решение
import { useEffect } from "react";
import { useAppDispatch, useAppSelector } from "./hooks";
import { fetchMenu } from "./menuSlice";

function Menu() {
  const { items, status, error } = useAppSelector((s) => s.menu);
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(fetchMenu("menu.json"));
  }, [dispatch]);

  function refresh() {
    dispatch(fetchMenu("menu.json"))
      .unwrap()
      .then((list) => console.log("Обновлено: " + list.length))
      .catch((e: Error) => console.log("Не вышло: " + e.message));
  }

  const busy = status === "loading";

  return (
    <>
      <div className="row">
        <button disabled={busy} onClick={refresh}>Обновить</button>
        <button disabled={busy} className="secondary" onClick={() => dispatch(fetchMenu("seasonal.json"))}>Сезонное меню</button>
      </div>
      {status === "loading" && <p className="status">Загрузка…</p>}
      {status === "error" && (
        <>
          <p className="error">Ошибка: {error}</p>
          <button onClick={() => dispatch(fetchMenu("menu.json"))}>Повторить</button>
        </>
      )}
      {status === "ok" && (
        <ul>
          {items.map((d) => (
            <li key={d.id}>{d.title} — {d.price} сом</li>
          ))}
        </ul>
      )}
    </>
  );
}

export default function App() {
  return (
    <main>
      <h1>Меню</h1>
      <Menu />
    </main>
  );
}
