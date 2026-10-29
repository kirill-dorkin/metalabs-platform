// React #10 · Домашнее задание · Быстрый поиск — решение
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { products, type Product } from "./data";

type RowProps = { product: Product; fav: boolean; onToggle: (id: number) => void };

const Row = memo(function Row({ product, fav, onToggle }: RowProps) {
  return (
    <li>
      <button className="star" onClick={() => onToggle(product.id)}>{fav ? "★" : "☆"}</button>
      <span>{product.title} — {product.price} сом</span>
    </li>
  );
});

export default function App() {
  const [query, setQuery] = useState("");
  const [debounced, setDebounced] = useState("");
  const [limit, setLimit] = useState(20);
  const [favorites, setFavorites] = useState<number[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const clicks = useRef(0);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (query === debounced) return;
    const id = setTimeout(() => {
      setDebounced(query);
      setLimit(20);
      console.log("Ищем: " + query);
    }, 300);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "/" && document.activeElement !== inputRef.current) {
        e.preventDefault();
        inputRef.current?.focus();
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const found = useMemo(() => products.filter((p) => p.title.toLowerCase().includes(debounced.toLowerCase())), [debounced]);

  const toggle = useCallback((id: number) => {
    clicks.current += 1;
    console.log("Нажатий на звёзды: " + clicks.current);
    setFavorites((f) => (f.includes(id) ? f.filter((x) => x !== id) : [...f, id]));
  }, []);

  function onInputKey(e: React.KeyboardEvent) {
    if (e.key === "Escape") {
      setQuery("");
      setDebounced("");
      setLimit(20);
      console.log("Очищено");
    }
  }

  return (
    <main>
      <h1>Поиск</h1>
      <input ref={inputRef} placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} onKeyDown={onInputKey} />
      <p className="found">Найдено: {found.length}</p>
      <p className="fav">★ {favorites.length}</p>
      {found.length === 0 ? (
        <p className="empty">Ничего не найдено</p>
      ) : (
        <>
          <ul>
            {found.slice(0, limit).map((p) => (
              <Row key={p.id} product={p} fav={favorites.includes(p.id)} onToggle={toggle} />
            ))}
          </ul>
          {limit < found.length && <button onClick={() => setLimit(limit + 20)}>Показать ещё</button>}
        </>
      )}
    </main>
  );
}
