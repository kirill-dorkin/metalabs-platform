// React #4 · Домашнее задание · Список с фильтром — решение
import { useState } from "react";

type Category = "audio" | "home" | "games";
type Product = { id: number; title: string; price: number; category: Category; inStock: boolean };
type Sort = "none" | "asc" | "desc";

const initialProducts: Product[] = [
  { id: 1, title: "Наушники", price: 2500, category: "audio", inStock: true },
  { id: 2, title: "Чайник", price: 1800, category: "home", inStock: false },
  { id: 3, title: "Колонка", price: 3200, category: "audio", inStock: true },
  { id: 4, title: "Лампа", price: 900, category: "home", inStock: true },
  { id: 5, title: "Uno", price: 450, category: "games", inStock: true },
  { id: 6, title: "Шахматы", price: 1800, category: "games", inStock: false },
];

const CATEGORIES: [Category | "all", string][] = [
  ["all", "Все"],
  ["audio", "Звук"],
  ["home", "Дом"],
  ["games", "Игры"],
];

function ProductItem({ product, onRemove }: { product: Product; onRemove: (id: number) => void }) {
  return (
    <li>
      <span>{product.title} — {product.price} сом</span>
      <button onClick={() => onRemove(product.id)}>✕</button>
    </li>
  );
}

export default function App() {
  const [products, setProducts] = useState(initialProducts);
  const [category, setCategory] = useState<Category | "all">("all");
  const [onlyStock, setOnlyStock] = useState(false);
  const [sort, setSort] = useState<Sort>("none");

  const filtered = products.filter((p) => (category === "all" || p.category === category) && (!onlyStock || p.inStock));
  const visible = sort === "none" ? filtered : [...filtered].sort((a, b) => (sort === "asc" ? a.price - b.price : b.price - a.price));
  const sum = visible.reduce((s, p) => s + p.price, 0);

  function remove(id: number) {
    const p = products.find((x) => x.id === id);
    setProducts(products.filter((x) => x.id !== id));
    console.log("Удалено: " + p?.title);
  }

  function reset() {
    setCategory("all");
    setOnlyStock(false);
    setSort("none");
    console.log("Фильтры сброшены");
  }

  return (
    <main>
      <h1>Каталог</h1>
      <div className="row">
        {CATEGORIES.map(([value, label]) => (
          <button key={value} className={category === value ? "active" : ""} onClick={() => setCategory(value)}>{label}</button>
        ))}
      </div>
      <div className="row">
        <button className={onlyStock ? "active" : ""} onClick={() => setOnlyStock(!onlyStock)}>Только в наличии</button>
        <button className={sort === "asc" ? "active" : ""} onClick={() => setSort("asc")}>Дешевле</button>
        <button className={sort === "desc" ? "active" : ""} onClick={() => setSort("desc")}>Дороже</button>
        <button onClick={reset}>Сбросить фильтры</button>
      </div>
      {visible.length === 0 ? (
        <p className="empty">Ничего не найдено</p>
      ) : (
        <ul>
          {visible.map((p) => (
            <ProductItem key={p.id} product={p} onRemove={remove} />
          ))}
        </ul>
      )}
      <p className="stats">Найдено: {visible.length}, на сумму {sum} сом</p>
    </main>
  );
}

// ОТВЕТЫ
// 1) key помогает React понять, какой элемент какой при изменениях. Индекс меняется при удалении и сортировке — состояние строк путается.
// 2) Это вычисление из состояния: храним выбор пользователя, а результат считаем — иначе две «правды» разойдутся.
// 3) sort меняет массив на месте — это мутация состояния. Копия [...list] безопасна.
