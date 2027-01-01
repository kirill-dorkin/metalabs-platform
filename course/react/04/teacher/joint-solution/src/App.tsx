// React #4 · Практика · Меню с фильтром — решение
import { useState } from "react";
import { initialMenu, Item, Category } from "./menu";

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
