// React #5 · Домашнее задание · Каталог с API: решение
import { useEffect, useState } from "react";
import type { Details, Product, Status } from "./types";

export default function App() {
  const [status, setStatus] = useState<Status>("loading");
  const [products, setProducts] = useState<Product[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [details, setDetails] = useState("");
  const [cheap, setCheap] = useState(false);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch("/products.json");
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data: Product[] = await res.json();
        setProducts(data);
        setStatus("ok");
        console.log("Загружено товаров: " + data.length);
      } catch {
        setStatus("error");
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (selectedId === null) return;
    let ignore = false;
    setDetails("Загрузка…");
    console.log("Детали: " + selectedId);
    async function load() {
      try {
        const res = await fetch("/details/" + selectedId + ".json");
        if (!res.ok) throw new Error("HTTP " + res.status);
        const data: Details = await res.json();
        if (ignore) return;
        setDetails(data.description);
      } catch {
        if (ignore) return;
        setDetails("Описание недоступно");
      }
    }
    load();
    return () => {
      ignore = true;
    };
  }, [selectedId]);

  const visible = cheap ? products.filter((p) => p.price <= 1800) : products;

  useEffect(() => {
    document.title = "Каталог · " + visible.length;
  }, [visible.length]);

  return (
    <main>
      <h1>Каталог</h1>
      {status === "loading" && <p className="status">Загрузка…</p>}
      {status === "error" && <p className="error">Не удалось загрузить каталог</p>}
      <button className={cheap ? "active" : ""} onClick={() => setCheap(!cheap)}>До 1800 сом</button>
      <ul>
        {visible.map((p) => (
          <li key={p.id} className={p.id === selectedId ? "selected" : ""}>
            <button className="title" onClick={() => setSelectedId(p.id)}>{p.title} — {p.price} сом</button>
          </li>
        ))}
      </ul>
      {selectedId !== null && <div className="details">{details}</div>}
      <Search products={products} />
    </main>
  );
}

// ── БОНУС · ПОИСК ──
function Search({ products }: { products: Product[] }) {
  const [query, setQuery] = useState("");
  const found = products
    .filter((p) => p.title.toLowerCase().includes(query.toLowerCase()))
    .sort((a, b) => a.price - b.price);
  return (
    <>
      <input placeholder="Поиск" value={query}
        onChange={(e) => setQuery(e.target.value)} />
      <p className="found">{found.map((p) => p.title).join(", ") || "Ничего не нашли"}</p>
    </>
  );
}
