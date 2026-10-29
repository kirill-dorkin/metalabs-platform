// React #15 · Домашнее задание · Каталог на React Query — решение
import { useIsFetching, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { detailsQuery, useCategories, useDetails, useProducts } from "./hooks/useCatalog";

function DetailsPanel({ id }: { id: number }) {
  const details = useDetails(id);
  if (details.isPending) return <div className="details">Загрузка…</div>;
  if (details.isError) return <div className="details"><p className="error">Нет данных: {details.error.message}</p></div>;
  return (
    <div className="details">
      <ul className="specs">
        {details.data.specs.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </div>
  );
}

export default function App() {
  const [cat, setCat] = useState<string | null>(null);
  const [cheapFirst, setCheapFirst] = useState(false);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const categories = useCategories();
  const products = useProducts(cat, cheapFirst);
  const queryClient = useQueryClient();
  const fetching = useIsFetching();

  return (
    <main>
      <header>
        <span className="logo">Каталог</span>
        {fetching > 0 && <span className="badge">⏳ {fetching}</span>}
      </header>
      <h1>Каталог</h1>
      <div className="row cats">
        {categories.data?.map((c) => (
          <button key={c.id} className={cat === c.id ? "active" : ""} onClick={() => setCat(c.id)}>
            {c.title}
          </button>
        ))}
        <button className={cheapFirst ? "active" : "secondary"} onClick={() => setCheapFirst(!cheapFirst)}>Сначала дешёвые</button>
      </div>
      {products.isError && (
        <>
          <p className="error">Ошибка: {products.error.message}</p>
          <button onClick={() => products.refetch()}>Повторить</button>
        </>
      )}
      {products.data && !products.isError && (
        <ul className={"products" + (products.isPlaceholderData ? " dim" : "")}>
          {products.data.map((p) => (
            <li key={p.id}>
              <button className="title" onMouseEnter={() => queryClient.prefetchQuery(detailsQuery(p.id))} onClick={() => setSelectedId(p.id)}>
                {p.title} — {p.price} сом
              </button>
            </li>
          ))}
        </ul>
      )}
      {selectedId !== null && <DetailsPanel id={selectedId} />}
    </main>
  );
}
