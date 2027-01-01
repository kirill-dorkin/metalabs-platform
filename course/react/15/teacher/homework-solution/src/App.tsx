// React #15 · Домашнее задание · Каталог на React Query: решение
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Product } from "./api";
import { detailsQuery, useCategories, useDetails, useProducts } from "./hooks/useCatalog";
import { useLocalStorage } from "./hooks/useLocalStorage";

function DetailsPanel({ id }: { id: number }) {
  const details = useDetails(id);
  return (
    <div className="details">
      {details.isPending && <p className="status">Загрузка…</p>}
      {details.isError && <p className="error">Нет данных: {details.error.message}</p>}
      {details.data && (
        <ul>
          {details.data.specs.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function App() {
  const [cat, setCat] = useLocalStorage<string | null>("cat", null);
  const [cheapFirst, setCheapFirst] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const categories = useCategories();
  const products = useProducts(cat, cheapFirst);

  return (
    <main>
      <h1>Каталог <Fetching /></h1>
      <div className="row cats">
        {categories.data?.map((c) => (
          <button key={c.id} className={cat === c.id ? "active" : ""} onClick={() => setCat(c.id)}>
            {c.title}
          </button>
        ))}
        <button className={cheapFirst ? "active" : "secondary"} onClick={() => setCheapFirst(!cheapFirst)}>
          Сначала дешёвые
        </button>
      </div>
      {cat !== null && products.isPending && <p className="status">Загрузка…</p>}
      {products.isError && (
        <>
          <p className="error">Ошибка: {products.error.message}</p>
          <button onClick={() => products.refetch()}>Повторить</button>
        </>
      )}
      {products.data && !products.isError && (
        <ul className={products.isPlaceholderData ? "products dim" : "products"}>
          {products.data.map((p) => (
            <li key={p.id}>
              <ProductButton product={p} onPick={() => setSelectedId(p.id)} />
            </li>
          ))}
        </ul>
      )}
      {selectedId !== null && <DetailsPanel id={selectedId} />}
    </main>
  );
}

// ── БОНУС · ЗАГРУЗКА ЗАРАНЕЕ И СЧЁТЧИК ── без бонуса: обычная <button> без onMouseEnter
function ProductButton({ product, onPick }: { product: Product; onPick: () => void }) {
  const queryClient = useQueryClient();
  return (
    <button className="title" onMouseEnter={() => queryClient.prefetchQuery(detailsQuery(product.id))} onClick={onPick}>
      {product.title}: {product.price} сом
    </button>
  );
}

function Fetching() {
  const count = useIsFetching();
  return count > 0 ? <span className="badge">{count}</span> : null;
}
