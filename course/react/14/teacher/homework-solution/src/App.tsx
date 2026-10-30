// React #14 · Домашнее задание · useFetch и модалка — решение
import { useRef, useState } from "react";
import { ErrorBoundary } from "./ErrorBoundary";
import { useDebounce } from "./hooks/useDebounce";
import { useFetch } from "./hooks/useFetch";
import { useKey } from "./hooks/useKey";
import { useLocalStorage } from "./hooks/useLocalStorage";
import { Modal } from "./Modal";

type Product = { id: number; title: string; price: number };
type Details = { id: number; specs?: string[] };

function ProductDetails({ id }: { id: number }) {
  const { data, status, error, reload } = useFetch<Details>("/details/" + id + ".json");
  if (status === "loading") return <p className="status">Загрузка…</p>;
  if (status === "error")
    return (
      <>
        <p className="error">Ошибка: {error}</p>
        <button className="secondary" onClick={reload}>Повторить</button>
      </>
    );
  if (data && !data.specs) throw new Error("Нет характеристик");
  return (
    <ul className="specs">
      {data?.specs?.map((s) => (
        <li key={s}>{s}</li>
      ))}
    </ul>
  );
}

export default function App() {
  const products = useFetch<Product[]>("/products.json");
  const [query, setQuery] = useState("");
  const shown = useDebounce(query, 300);
  const [favs, setFavs] = useLocalStorage<number[]>("favs", []);
  const [recent, setRecent] = useLocalStorage<number[]>("recent", []);
  const [open, setOpen] = useState<Product | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);

  useKey("/", () => searchRef.current?.focus());
  useKey("Escape", () => setOpen(null));

  const list = (products.data ?? []).filter((p) => p.title.toLowerCase().includes(shown.toLowerCase()));
  const titleOf = (id: number) => products.data?.find((p) => p.id === id)?.title ?? "?";

  function toggleFav(id: number) {
    setFavs(favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id]);
  }

  function openProduct(p: Product) {
    setOpen(p);
    setRecent([p.id, ...recent.filter((r) => r !== p.id)].slice(0, 3));
    console.log("Открыт: " + p.title);
  }

  return (
    <main>
      <h1>Каталог</h1>
      <input ref={searchRef} placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="favs">★ {favs.length}</p>
      {products.status === "loading" && <p className="status">Загрузка…</p>}
      <ul className="catalog">
        {list.map((p) => (
          <li key={p.id}>
            <button className="title" onClick={() => openProduct(p)}>{p.title} — {p.price} сом</button>
            <button className="star" onClick={() => toggleFav(p.id)}>{favs.includes(p.id) ? "★" : "☆"}</button>
          </li>
        ))}
      </ul>
      {recent.length > 0 && <p className="recent">Недавно: {recent.map(titleOf).join(", ")}</p>}
      {open && (
        <Modal title={open.title} onClose={() => setOpen(null)}>
          <ErrorBoundary>
            <ProductDetails id={open.id} />
          </ErrorBoundary>
        </Modal>
      )}
    </main>
  );
}
