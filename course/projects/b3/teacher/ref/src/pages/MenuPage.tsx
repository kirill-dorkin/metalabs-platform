// ═══ ДО 4
// Меню и стоп-лист появятся на этапе 4
export default function MenuPage() {
  return <h1 className="page-title">Меню и стоп-лист</h1>;
}
// ═══ /ДО 4
// ═══ ЭТАП 4 · МЕНЮ И СТОП-ЛИСТ
// Меню и стоп-лист: поиск, категории, переключатель «есть / закончилось»
import { useState } from "react";
import { CATEGORY_TITLES, type Category } from "../api";
import { money } from "../format";
import { useProducts, useToggleProduct } from "../hooks";

const TABS: (Category | "all")[] = ["all", "coffee", "notcoffee", "desserts", "beans"];

export default function MenuPage() {
  const products = useProducts();
  const toggle = useToggleProduct();
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Category | "all">("all");

  const list = (products.data ?? []).filter(
    (p) => (category === "all" || p.category === category) && p.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const stopped = products.data?.filter((p) => !p.available).length ?? 0;

  return (
    <>
      <div className="page-head">
        <h1 className="page-title">Меню и стоп-лист</h1>
        <span className={stopped ? "chip chip--delivery" : "chip"}>в стоп-листе: {stopped}</span>
      </div>
      <div className="toolbar">
        <input className="search" type="search" placeholder="Найти позицию" value={query} onChange={(e) => setQuery(e.target.value)} />
        <div className="tabs">
          {TABS.map((t) => (
            <button key={t} className={`tab${t === category ? " is-active" : ""}`} onClick={() => setCategory(t)}>
              {t === "all" ? "Всё" : CATEGORY_TITLES[t]}
            </button>
          ))}
        </div>
      </div>
      {products.isPending && <p className="status">Загружаем меню…</p>}
      {products.isError && <p className="error">Не удалось загрузить меню: {products.error.message}</p>}
      {toggle.isError && <p className="error">Не сохранилось: {toggle.error.message}</p>}
      {products.data && list.length === 0 && <p className="empty">Ничего не нашли</p>}
      <ul className="products">
        {list.map((p) => (
          <li key={p.id} className={`product${p.available ? "" : " product--off"}`}>
            <img className="product__image" src={p.image} alt="" />
            <div>
              <div className="product__title">{p.title}</div>
              <div className="product__meta">
                {CATEGORY_TITLES[p.category]} · {p.size} · {p.available ? "есть" : "закончилось"}
              </div>
            </div>
            <span className="product__price">{money(p.price)}</span>
            <button
              className="switch"
              role="switch"
              aria-checked={p.available}
              aria-label={`${p.title}: ${p.available ? "есть" : "в стоп-листе"}`}
              onClick={() => toggle.mutate(p)}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
// ═══ /4
