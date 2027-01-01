// React #3 · Практика урока · Счётчик и корзина кофейни — решение
import { useState } from "react";

export default function App() {
  const [count, setCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [cart, setCart] = useState<string[]>([]);
  const [size, setSize] = useState<"S" | "M" | "L">("M");
  const [user, setUser] = useState({ name: "Гость", vip: false });

  function addThree() {
    setCount((prev) => prev + 1);
    setCount((prev) => prev + 1);
    setCount((prev) => prev + 1);
  }

  function addToCart(title: string) {
    const next = [...cart, title];
    setCart(next);
    console.log("Корзина: " + next.join(", "));
  }

  function removeLast() {
    const next = cart.slice(0, -1);
    setCart(next);
    console.log("Осталось: " + next.length);
  }

  return (
    <main>
      <h1>Кофейня</h1>
      <p className="count">Чашек: {count}</p>
      <div className="row">
        <button className="plus" onClick={() => setCount(count + 1)}>+</button>
        <button className="minus" onClick={() => setCount(Math.max(0, count - 1))}>−</button>
        <button className="three" onClick={addThree}>+3</button>
      </div>

      <button className="menu-btn" onClick={() => setIsOpen(!isOpen)}>Меню</button>
      {isOpen && (
        <ul className="menu">
          <li>Латте</li>
          <li>Раф</li>
        </ul>
      )}

      <div className="row">
        <button className="add-latte" onClick={() => addToCart("Латте")}>+ Латте</button>
        <button className="add-raf" onClick={() => addToCart("Раф")}>+ Раф</button>
        <button className="pop" onClick={removeLast}>Убрать</button>
      </div>
      <p className="cart">В корзине: {cart.length}</p>

      <div className="row">
        <button className={size === "S" ? "active" : ""} onClick={() => setSize("S")}>S</button>
        <button className={size === "M" ? "active" : ""} onClick={() => setSize("M")}>M</button>
        <button className={size === "L" ? "active" : ""} onClick={() => setSize("L")}>L</button>
      </div>
      <p className="size">Размер: {size}</p>

      <p className="user">{user.name}{user.vip && " (VIP)"}</p>
      <button className="vip" onClick={() => setUser({ ...user, vip: true })}>Стать VIP</button>
    </main>
  );
}
