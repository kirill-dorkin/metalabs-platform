// React #14 · Домашнее задание · useFetch и модалка: решение
import { useState } from "react";
import { ErrorBoundary } from "./ErrorBoundary";
import { useFavorites } from "./hooks/useFavorites";
import { useFetch } from "./hooks/useFetch";
import { Modal } from "./Modal";

type Product = { id: number; title: string; price: number };
type ProductDetails = { id: number; specs?: string[] };

function Details({ id }: { id: number }) {
  const { data, loading, error } = useFetch<ProductDetails>("/details/" + id + ".json");
  if (loading) return <p className="status">Загрузка…</p>;
  if (error) return <p className="error">Ошибка: {error}</p>;
  if (!data?.specs) throw new Error("Нет характеристик");
  return (
    <ul className="specs">
      {data.specs.map((text) => (
        <li key={text}>{text}</li>
      ))}
    </ul>
  );
}

export default function App() {
  const products = useFetch<Product[]>("/products.json");
  const { favs, toggle } = useFavorites();
  const [opened, setOpened] = useState<Product | null>(null);

  return (
    <main>
      <h1>Каталог</h1>
      <p className="favs">★ {favs.length}</p>
      {products.loading && <p className="status">Загрузка…</p>}
      <ul className="catalog">
        {products.data?.map((p) => (
          <li key={p.id}>
            <button className="title" onClick={() => setOpened(p)}>{p.title}: {p.price} сом</button>
            <button className="star" onClick={() => toggle(p.id)}>{favs.includes(p.id) ? "★" : "☆"}</button>
          </li>
        ))}
      </ul>
      {opened && (
        <Modal title={opened.title} price={opened.price} onClose={() => setOpened(null)}>
          <p>Характеристики:</p>
          <ErrorBoundary fallback={<p className="fallback">Не удалось показать: {opened.title}</p>}>
            <Details id={opened.id} />
          </ErrorBoundary>
        </Modal>
      )}
    </main>
  );
}

// ОТВЕТЫ
// 1) Хук это общая логика, а состояние у каждого вызова своё: data в App и data в Details разные.
// 2) Внутри <main> окну могут помешать стили родителей: overflow его обрежет, transform сдвинет. В <body> оно поверх всего.
// 3) Ловушка видит только ошибки отрисовки. Ответ 404 приходит позже, его поймал catch внутри useFetch и записал в error.

// ── БОНУС · ESCAPE, ПОИСК, ПОВТОР И НЕДАВНИЕ ──
// Escape. В Modal перед return:
//   useEffect(() => {
//     function onKey(e: KeyboardEvent) {
//       if (e.key === "Escape") onClose();
//     }
//     window.addEventListener("keydown", onKey);
//     return () => window.removeEventListener("keydown", onKey);
//   }, [onClose]);
//
// Поиск. Файл src/hooks/useDebounce.ts:
//   export function useDebounce<T>(value: T, delay: number): T {
//     const [shown, setShown] = useState(value);
//     useEffect(() => {
//       const id = setTimeout(() => setShown(value), delay);
//       return () => clearTimeout(id);
//     }, [value, delay]);
//     return shown;
//   }
// В App:
//   const [query, setQuery] = useState("");
//   const shown = useDebounce(query, 300);
//   const list = (products.data ?? []).filter((p) => p.title.toLowerCase().includes(shown.toLowerCase()));
//   <input placeholder="Поиск" value={query} onChange={(e) => setQuery(e.target.value)} />
//
// Повтор. В useFetch ещё одно состояние, оно стоит в зависимостях эффекта:
//   const [attempt, setAttempt] = useState(0);
//   useEffect(() => { … }, [url, attempt]);
//   function reload() {
//     setError(null);
//     setLoading(true);
//     setAttempt((a) => a + 1);
//   }
//   return { data, loading, error, reload };
// В Details под ошибкой: <button onClick={reload}>Повторить</button>
//
// Недавние. Файл src/hooks/useLocalStorage.ts из практики урока. В App:
//   const [recent, setRecent] = useLocalStorage<number[]>("recent", []);
//   function openProduct(p: Product) {
//     setOpened(p);
//     setRecent([p.id, ...recent.filter((id) => id !== p.id)].slice(0, 3));
//   }
//   const titleOf = (id: number) => products.data?.find((p) => p.id === id)?.title;
//   {recent.length > 0 && <p className="recent">Недавно: {recent.map(titleOf).join(", ")}</p>}
