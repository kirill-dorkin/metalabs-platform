// React #10 · Вместе · Каталог без лишней работы — решение
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { products, type Product } from "./data";

function filterProducts(list: Product[], q: string) {
  console.log("Фильтруем");
  return list.filter((p) => p.title.toLowerCase().includes(q.toLowerCase()));
}

type ListProps = { items: Product[]; onPick: (p: Product) => void };

const ProductList = memo(function ProductList({ items, onPick }: ListProps) {
  console.log("Рендер списка");
  return (
    <ul>
      {items.slice(0, 10).map((p) => (
        <li key={p.id}>
          <button onClick={() => onPick(p)}>{p.title}</button>
          <span>{p.price} сом</span>
        </li>
      ))}
    </ul>
  );
});

export default function App() {
  const [query, setQuery] = useState("");
  const [dark, setDark] = useState(false);
  const [picked, setPicked] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);
  const picks = useRef(0);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  const visible = useMemo(() => filterProducts(products, query), [query]);

  const handlePick = useCallback((p: Product) => {
    picks.current += 1;
    setPicked(p.title);
    console.log("Выбран: " + p.title + " (выборов: " + picks.current + ")");
  }, []);

  function clear() {
    setQuery("");
    inputRef.current?.focus();
  }

  return (
    <main className={dark ? "dark" : ""}>
      <h1>Каталог</h1>
      <div className="row">
        <input ref={inputRef} placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="secondary" onClick={clear}>Очистить</button>
        <button className="secondary" onClick={() => setDark(!dark)}>Тема</button>
      </div>
      <p className="found">Найдено: {visible.length}</p>
      {picked && <p className="picked">Выбран: {picked}</p>}
      <ProductList items={visible} onPick={handlePick} />
    </main>
  );
}
