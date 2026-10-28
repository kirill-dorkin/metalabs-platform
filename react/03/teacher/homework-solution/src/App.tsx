// React #3 · Домашнее задание · Счётчик и корзина — решение
import { useState } from "react";

type Size = "S" | "M" | "L";
type Line = { size: Size; qty: number };
const PRICE = 1200;

export default function App() {
  const [qty, setQty] = useState(1);
  const [size, setSize] = useState<Size>("M");
  const [fav, setFav] = useState(false);
  const [cart, setCart] = useState<Line[]>([]);
  const [promo, setPromo] = useState({ code: "", percent: 0 });

  const total = cart.reduce((sum, l) => sum + l.qty * PRICE, 0);
  const final = Math.round(total * (1 - promo.percent / 100));

  function toggleFav() {
    setFav(!fav);
    console.log(fav ? "Убрано из избранного" : "В избранном");
  }

  function add() {
    setCart([...cart, { size, qty }]);
    console.log("Добавлено: " + size + " × " + qty);
  }

  function addFive() {
    for (let i = 0; i < 5; i++) setQty((p) => Math.min(10, p + 1));
  }

  return (
    <main>
      <h1>Футболка MetaLabs</h1>
      <div className="row">
        <button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
        <button onClick={() => setQty(Math.min(10, qty + 1))}>+</button>
        <button onClick={addFive}>+5</button>
      </div>
      <p className="qty">Количество: {qty}</p>
      <div className="row">
        <button className={size === "S" ? "active" : ""} onClick={() => setSize("S")}>S</button>
        <button className={size === "M" ? "active" : ""} onClick={() => setSize("M")}>M</button>
        <button className={size === "L" ? "active" : ""} onClick={() => setSize("L")}>L</button>
      </div>
      <p className="size">Размер: {size}</p>
      <button onClick={toggleFav}>{fav ? "♥" : "♡"}</button>
      <div className="row">
        <button onClick={add}>В корзину</button>
        <button onClick={() => setCart(cart.slice(1))}>Удалить первую</button>
        <button onClick={() => setPromo({ ...promo, code: "SALE10", percent: 10 })}>Применить SALE10</button>
      </div>
      <p className="total">Итого: {total} сом</p>
      <p className="final">К оплате: {final} сом</p>
    </main>
  );
}

// ОТВЕТЫ
// 1) React перерисовывает только после вызова сеттера; к тому же let обнуляется при каждом вызове компонента.
// 2) push меняет тот же массив — ссылка прежняя, React считает, что ничего не изменилось. Нужна новая копия.
// 3) Когда новое значение считается из старого, особенно если сеттер вызывается несколько раз подряд.
