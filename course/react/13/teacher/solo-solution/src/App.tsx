// React #13 · Самостоятельно · Пользователи через thunk — решение
import { useEffect, useState } from "react";
import { useAppDispatch, useAppSelector } from "./hooks";
import { fetchUser, fetchUsers } from "./usersSlice";

function Details() {
  const { current, detailsStatus, detailsError } = useAppSelector((s) => s.users);
  if (detailsStatus === "idle") return null;
  return (
    <div className="details">
      {detailsStatus === "loading" && "Загрузка…"}
      {detailsStatus === "error" && detailsError}
      {detailsStatus === "ok" && current && current.email + " · " + current.city}
    </div>
  );
}

export default function App() {
  const { list, status } = useAppSelector((s) => s.users);
  const dispatch = useAppDispatch();
  const [query, setQuery] = useState("");

  useEffect(() => {
    dispatch(fetchUsers());
  }, [dispatch]);

  const visible = list.filter((u) => u.name.toLowerCase().includes(query.toLowerCase()));

  return (
    <main>
      <h1>Пользователи</h1>
      <input placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
      {status === "loading" && <p className="status">Загрузка…</p>}
      <p className="count">Загружено: {list.length}</p>
      <ul className="users">
        {visible.map((u) => (
          <li key={u.id}>
            <button className="secondary" onClick={() => dispatch(fetchUser(u.id))}>{u.name}</button>
          </li>
        ))}
      </ul>
      <Details />
    </main>
  );
}
