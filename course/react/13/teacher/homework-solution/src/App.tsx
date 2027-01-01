// React #13 · Домашнее задание · Загрузка через thunk: решение
import { useEffect } from "react";
import { cacheCleared, fetchCategories, fetchProducts, selectCachedCount, selectIsLoading, selected } from "./catalogSlice";
import { useAppDispatch, useAppSelector } from "./hooks";

function Products() {
  const { selected: cat, byCategory, status, errors } = useAppSelector((s) => s.catalog);
  const dispatch = useAppDispatch();
  if (!cat) return <p className="muted">Выберите категорию</p>;
  if (status[cat] === "loading") return <p className="status">Загрузка…</p>;
  if (status[cat] === "error")
    return (
      <>
        <p className="error">{errors[cat]}</p>
        <button onClick={() => dispatch(fetchProducts(cat))}>Повторить</button>
      </>
    );
  return (
    <ul className="products">
      {(byCategory[cat] ?? []).map((p) => (
        <li key={p.id}>{p.title}: {p.price} сом</li>
      ))}
    </ul>
  );
}

export default function App() {
  const { categories, selected: cat } = useAppSelector((s) => s.catalog);
  const dispatch = useAppDispatch();

  useEffect(() => {
    dispatch(fetchCategories());
  }, [dispatch]);

  function choose(id: string) {
    dispatch(selected(id));
    dispatch(fetchProducts(id));
  }

  function resetCache() {
    dispatch(cacheCleared());
    if (cat) dispatch(fetchProducts(cat));
  }

  return (
    <main>
      <h1>Каталог</h1>
      <div className="row cats">
        {categories.map((c) => (
          <button key={c.id} className={cat === c.id ? "active" : ""} onClick={() => choose(c.id)}>
            {c.title}
          </button>
        ))}
        <button className="secondary" onClick={resetCache}>Сбросить кэш</button>
      </div>
      <Products />
      <CacheInfo />
    </main>
  );
}

// ── БОНУС · СЧЁТЧИК И ЗНАЧОК ──
function CacheInfo() {
  const cached = useAppSelector(selectCachedCount);
  const loading = useAppSelector(selectIsLoading);
  return (
    <p className="cache">
      Товаров в кэше: {cached} {loading && <span className="badge">⏳</span>}
    </p>
  );
}
