// React #5 · Домашнее задание · Каталог с API — решение
import { useEffect, useState } from "react";

type Product = { id: number; title: string; price: number };
type Details = { id: number; description: string };
type Status = "loading" | "ok" | "error";

export default function App() {
  const [status, setStatus] = useState<Status>("loading");
  const [products, setProducts] = useState<Product[]>([]);
  const [query, setQuery] = useState("");
  const [cheapFirst, setCheapFirst] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [details, setDetails] = useState<Details | null>(null);
  const [detailsStatus, setDetailsStatus] = useState<Status>("loading");

  useEffect(() => {
    fetch("/products.json")
      .then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then((data: Product[]) => {
        setProducts(data);
        setStatus("ok");
        console.log("Загружено товаров: " + data.length);
      })
      .catch(() => setStatus("error"));
  }, []);

  useEffect(() => {
    if (selectedId === null) return;
    let ignore = false;
    setDetailsStatus("loading");
    console.log("Детали: " + selectedId);
    fetch("/details/" + selectedId + ".json")
      .then((r) => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.json();
      })
      .then((data: Details) => {
        if (ignore) return;
        setDetails(data);
        setDetailsStatus("ok");
      })
      .catch(() => {
        if (ignore) return;
        setDetailsStatus("error");
        console.log("Нет деталей: " + selectedId);
      });
    return () => {
      ignore = true;
    };
  }, [selectedId]);

  const found = products.filter((p) => p.title.toLowerCase().includes(query.toLowerCase()));
  const visible = cheapFirst ? [...found].sort((a, b) => a.price - b.price) : found;

  useEffect(() => {
    document.title = "Каталог · " + visible.length;
  }, [visible.length]);

  if (status === "loading") return <main><p className="status">Загрузка…</p></main>;
  if (status === "error") return <main><p className="error">Не удалось загрузить каталог</p></main>;

  return (
    <main>
      <h1>Каталог</h1>
      <div className="row">
        <input placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className={cheapFirst ? "active" : ""} onClick={() => setCheapFirst(!cheapFirst)}>Сначала дешёвые</button>
      </div>
      <ul>
        {visible.map((p) => (
          <li key={p.id} className={p.id === selectedId ? "selected" : ""}>
            <button className="title" onClick={() => setSelectedId(p.id)}>{p.title} — {p.price} сом</button>
          </li>
        ))}
      </ul>
      {selectedId !== null && (
        <div className="details">
          {detailsStatus === "loading" && "Загрузка…"}
          {detailsStatus === "error" && "Описание недоступно"}
          {detailsStatus === "ok" && details?.description}
        </div>
      )}
    </main>
  );
}
