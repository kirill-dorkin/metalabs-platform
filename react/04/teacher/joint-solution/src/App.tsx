// React #4 · Вместе · Меню с фильтром — решение
import { useState } from "react";

type Category = "coffee" | "tea" | "dessert";
type Item = { id: number; title: string; price: number; category: Category };

const initialMenu: Item[] = [
  { id: 1, title: "Латте", price: 250, category: "coffee" },
  { id: 2, title: "Раф", price: 280, category: "coffee" },
  { id: 3, title: "Зелёный чай", price: 150, category: "tea" },
  { id: 4, title: "Чизкейк", price: 320, category: "dessert" },
  { id: 5, title: "Капучино", price: 230, category: "coffee" },
];

type MenuItemProps = { item: Item; onRemove: (id: number) => void };

function MenuItem({ item, onRemove }: MenuItemProps) {
  return (
    <li>
      <span>{item.title} — {item.price} сом</span>
      <button onClick={() => onRemove(item.id)}>✕</button>
    </li>
  );
}

const FILTERS: [Category | "all", string][] = [
  ["all", "Все"],
  ["coffee", "Кофе"],
  ["tea", "Чай"],
  ["dessert", "Десерты"],
];

export default function App() {
  const [menu, setMenu] = useState(initialMenu);
  const [category, setCategory] = useState<Category | "all">("all");
  const [cheapFirst, setCheapFirst] = useState(false);

  const filtered = menu.filter((m) => category === "all" || m.category === category);
  const visible = cheapFirst ? [...filtered].sort((a, b) => a.price - b.price) : filtered;
  const sum = visible.reduce((s, m) => s + m.price, 0);

  function remove(id: number) {
    const item = menu.find((m) => m.id === id);
    setMenu(menu.filter((m) => m.id !== id));
    console.log("Удалено: " + item?.title);
  }

  return (
    <main>
      <h1>Меню</h1>
      <div className="row">
        {FILTERS.map(([value, label]) => (
          <button key={value} className={category === value ? "active" : ""} onClick={() => setCategory(value)}>
            {label}
          </button>
        ))}
        <button className={cheapFirst ? "active" : ""} onClick={() => setCheapFirst(!cheapFirst)}>Сначала дешёвые</button>
      </div>
      <p className="shown">Показано: {visible.length}</p>
      {visible.length === 0 ? (
        <p className="empty">Ничего не найдено</p>
      ) : (
        <ul>
          {visible.map((item) => (
            <MenuItem key={item.id} item={item} onRemove={remove} />
          ))}
        </ul>
      )}
      <p className="sum">Сумма: {sum} сом</p>
    </main>
  );
}
