// React #15 · Практика урока · Меню на React Query — решение
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { fetchMenu } from "./api";

const CATEGORIES: [string, string][] = [
  ["coffee", "Кофе"],
  ["tea", "Чай"],
  ["dessert", "Десерты"],
];

export default function App() {
  const [category, setCategory] = useState("coffee");
  const [cheap, setCheap] = useState(false);

  const menu = useQuery({
    queryKey: ["menu", category],
    queryFn: () => fetchMenu(category),
    staleTime: 60_000,
    select: (data) => (cheap ? data.filter((d) => d.price < 260) : data),
  });

  return (
    <main>
      <h1>Меню {menu.isFetching && <span className="badge">обновляется…</span>}</h1>
      <div className="row">
        {CATEGORIES.map(([value, label]) => (
          <button key={value} className={category === value ? "active" : ""} onClick={() => setCategory(value)}>
            {label}
          </button>
        ))}
        <button className="secondary" onClick={() => menu.refetch()}>Обновить</button>
      </div>
      <label className="check">
        <input type="checkbox" checked={cheap} onChange={(e) => setCheap(e.target.checked)} /> Дешевле 260
      </label>
      {menu.isPending && <p className="status">Загрузка…</p>}
      {menu.isError && <p className="error">Ошибка: {menu.error.message}</p>}
      {menu.data && (
        <ul className="menu">
          {menu.data.map((d) => (
            <li key={d.id}>{d.title} — {d.price} сом</li>
          ))}
        </ul>
      )}
    </main>
  );
}
