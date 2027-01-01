// React #5 · Практика · Меню с сервера — решение
import { useEffect, useState } from "react";

type Item = { id: number; title: string; price: number };
type Status = "loading" | "ok" | "error";
type Category = "coffee" | "tea" | "dessert";

const CATEGORIES: [Category, string][] = [
  ["coffee", "Кофе"],
  ["tea", "Чай"],
  ["dessert", "Десерты"],
];

export default function App() {
  const [status, setStatus] = useState<Status>("loading");
  const [items, setItems] = useState<Item[]>([]);
  const [category, setCategory] = useState<Category>("coffee");

  useEffect(() => {
    let ignore = false;
    const url = "/" + category + ".json";
    setStatus("loading");
    async function load() {
      console.log("Загружаем: " + url);
      try {
        const res = await fetch(url);
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data: Item[] = await res.json();
        if (ignore) return;
        setItems(data);
        setStatus("ok");
        console.log("Получено: " + data.length);
      } catch (e) {
        if (ignore) return;
        setStatus("error");
        console.log("Ошибка: " + (e as Error).message);
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [category]);

  useEffect(() => {
    document.title = "Меню · " + items.length;
  }, [items]);

  return (
    <main>
      <h1>Меню</h1>
      <div className="row">
        {CATEGORIES.map(([value, label]) => (
          <button key={value} className={category === value ? "active" : ""} onClick={() => setCategory(value)}>
            {label}
          </button>
        ))}
      </div>
      {status === "loading" && <p className="status">Загрузка…</p>}
      {status === "error" && <p className="error">Не удалось загрузить меню</p>}
      {status === "ok" && (
        <ul>
          {items.map((item) => (
            <li key={item.id}>{item.title} — {item.price} сом</li>
          ))}
        </ul>
      )}
    </main>
  );
}
