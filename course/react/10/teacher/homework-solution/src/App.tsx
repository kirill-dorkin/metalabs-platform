// React #10 · Домашнее задание · Быстрый поиск: решение
import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { books } from "./data";

type FavoritesProps = { count: number; onClear: () => void };

const Favorites = memo(function Favorites({ count, onClear }: FavoritesProps) {
  console.log("Панель: " + count);
  return (
    <div className="row">
      <p className="fav">★ {count}</p>
      <button onClick={onClear}>Очистить</button>
    </div>
  );
});

export default function App() {
  const [query, setQuery] = useState("");
  const [term, setTerm] = useState("");
  const [limit, setLimit] = useState(20);
  const [favorites, setFavorites] = useState<number[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const clicks = useRef(0);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    if (query === term) return;
    const id = setTimeout(() => {
      console.log("Ищем: " + query);
      setTerm(query);
      setLimit(20);
    }, 300);
    return () => clearTimeout(id);
  }, [query, term]);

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

  const found = useMemo(() => {
    const text = term.toLowerCase();
    const list = books.filter((b) => b.title.toLowerCase().includes(text) || b.author.toLowerCase().includes(text));
    console.log("Отобрано: " + list.length);
    return list;
  }, [term]);

  function toggle(id: number) {
    clicks.current += 1;
    setFavorites(favorites.includes(id) ? favorites.filter((x) => x !== id) : [...favorites, id]);
  }

  const clear = useCallback(() => {
    console.log("Очищено, нажатий: " + clicks.current);
    setFavorites([]);
  }, []);

  return (
    <main>
      <h1>Поиск</h1>
      <input ref={inputRef} placeholder="Название или автор" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="found">Найдено: {found.length}</p>
      {favorites.length > 0 && <Favorites count={favorites.length} onClear={clear} />}
      {found.length === 0 && <p className="empty">Ничего не найдено</p>}
      <ul>
        {found.slice(0, limit).map((b) => (
          <li key={b.id}>
            <button className="star" onClick={() => toggle(b.id)}>{favorites.includes(b.id) ? "★" : "☆"}</button>
            <span>{b.title}: {b.author}</span>
          </li>
        ))}
      </ul>
      {limit < found.length && <button onClick={() => setLimit(limit + 20)}>Показать ещё</button>}
    </main>
  );
}

// ОТВЕТЫ
// 1) useState меняет экран, useRef хранит значение без перерисовки. Здесь в useRef поле ввода и число нажатий на звёзды.
// 2) memo сравнивает props. Без useCallback функция onClear новая при каждой отрисовке App, и memo видит другой prop.
// 3) Сработают все таймеры: «Ищем: г», «Ищем: го», «Ищем: гор», по строке на каждую букву.

// ── БОНУС · КЛАВИША ESCAPE ──
// У поля ещё один обработчик:
//   onKeyDown={(e) => {
//     if (e.key !== "Escape") return;
//     setQuery("");
//     setTerm("");
//     setLimit(20);
//   }}
