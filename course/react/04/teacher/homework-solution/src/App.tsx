// React #4 · Домашнее задание · Каталог магазина: решение
import { useState } from "react";
import { initialProducts, Product } from "./products";

type ItemProps = { product: Product; onRemove: (id: number) => void; onSale: (id: number) => void };

function ProductItem({ product, onRemove, onSale }: ItemProps) {
  return (
    <li>
      {!product.inStock && <b>нет в наличии</b>}
      <button onClick={() => onSale(product.id)}>Скидка</button>
      <span>{product.title} — {product.price} сом</span>
      <button onClick={() => onRemove(product.id)}>✕</button>
    </li>
  );
}

export default function App() {
  const [products, setProducts] = useState(initialProducts);
  const [limit, setLimit] = useState(0);
  const [onlyStock, setOnlyStock] = useState(false);
  const [sort, setSort] = useState<"none" | "asc" | "desc">("none");

  const filtered = products.filter((p) => (limit === 0 || p.price <= limit) && (!onlyStock || p.inStock));
  const visible = sort === "none" ? filtered : [...filtered].sort((a, b) => (sort === "asc" ? a.price - b.price : b.price - a.price));
  const sum = visible.reduce((s, p) => s + p.price, 0);

  function remove(id: number) {
    setProducts(products.filter((p) => p.id !== id));
  }

  function sale(id: number) {
    setProducts(products.map((p) => (p.id === id ? { ...p, price: p.price - 100 } : p)));
  }

  return (
    <main>
      <h1>Каталог</h1>
      <div className="row">
        <button onClick={() => setLimit(400)}>До 400</button>
        <button onClick={() => setLimit(1000)}>До 1000</button>
        <button onClick={() => setLimit(0)}>Любая цена</button>
        <button onClick={() => setOnlyStock(!onlyStock)}>Только в наличии</button>
        <button onClick={() => setSort("asc")}>Дешевле</button>
        <button onClick={() => setSort("desc")}>Дороже</button>
      </div>
      {visible.length === 0 ? (
        <p className="empty">Подходящих товаров нет. В каталоге: {products.length}</p>
      ) : (
        <ul>
          {visible.map((p) => (
            <ProductItem key={p.id} product={p} onRemove={remove} onSale={sale} />
          ))}
        </ul>
      )}
      {visible.length > 0 && (
        <p className="stats">Найдено: {visible.length}, средняя цена {Math.round(sum / visible.length)} сом</p>
      )}
    </main>
  );
}

// БОНУС
// в App рядом с remove:
//   function reset() {
//     setLimit(0);
//     setOnlyStock(false);
//     setSort("none");
//   }
// кнопка: <button onClick={reset}>Сбросить</button>
// выделение: <button className={limit === 1000 ? "active" : ""} onClick={() => setLimit(1000)}>До 1000</button>,
// у остальных так же: limit === 400, limit === 0, onlyStock, sort === "asc", sort === "desc"

// ОТВЕТЫ
// 1) По key React узнаёт строку, когда список меняется. Индекс сдвигается при удалении и сортировке, и состояние строк путается.
// 2) Его можно посчитать из состояния. Храним выбор человека, а список считаем: иначе две копии разойдутся.
// 3) sort переставляет сам массив. Если это массив из состояния, он изменится без сеттера. Копия [...list] безопасна.
