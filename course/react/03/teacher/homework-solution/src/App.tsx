// React #3 · Домашнее задание · Футболка и корзина: решение
import { useState } from "react";

type Color = "белая" | "синяя";
type Line = { color: Color; qty: number };
const PRICE = 1200;

export default function App() {
  const [qty, setQty] = useState(1);
  const [color, setColor] = useState<Color>("синяя");
  const [cart, setCart] = useState<Line[]>([]);
  const [order, setOrder] = useState({ city: "Бишкек", gift: false });

  const total = cart.reduce((sum, l) => sum + l.qty * PRICE, order.gift ? 150 : 0);

  function add() {
    setCart([...cart, { color: color, qty: qty }]);
    console.log("Добавлено: " + color + " × " + qty);
  }

  function addSet() {
    setCart((prev) => [...prev, { color: "белая", qty: 1 }]);
    setCart((prev) => [...prev, { color: "синяя", qty: 1 }]);
  }

  return (
    <main>
      <h1>Футболка MetaLabs</h1>
      <p className="qty">Количество: {qty}</p>
      <button onClick={() => setQty(Math.max(1, qty - 1))}>−</button>
      <button onClick={() => setQty(Math.min(10, qty + 1))}>+</button>
      <p className="color">Цвет: {color}</p>
      <button onClick={() => setColor(color === "синяя" ? "белая" : "синяя")}>Сменить цвет</button>
      <button onClick={add}>В корзину</button>
      <button onClick={addSet}>Набор</button>
      <p className="cart">Позиций: {cart.length}</p>
      <button onClick={() => setCart(cart.filter((l) => l.color !== "синяя"))}>Убрать синие</button>
      <p className="order">
        {order.gift ? "Подарок" : "Посылка"} едет в {order.city}
      </p>
      <button onClick={() => setOrder({ ...order, gift: !order.gift })}>Подарок</button>
      <button onClick={() => setOrder({ ...order, city: "Ош" })}>Везти в Ош</button>
      <p className="total">Итого: {total} сом</p>
      {/* БОНУС: компоненты Promo и Fav внизу файла */}
      <Promo total={total} />
      <Fav />
    </main>
  );
}

// ОТВЕТЫ
// 1) React перерисовывает только после вызова сеттера; к тому же let обнуляется при каждом вызове компонента.
// 2) push меняет тот же массив: ссылка прежняя, React считает, что ничего не изменилось. Нужна новая копия.
// 3) Когда новое значение считается из старого, особенно если сеттер вызывается несколько раз подряд.

// ── БОНУС · ПРОМОКОД ──
function Promo({ total }: { total: number }) {
  const [percent, setPercent] = useState(0);

  return (
    <>
      <p className="final">К оплате: {Math.round(total * (1 - percent / 100))} сом</p>
      <button onClick={() => setPercent(10)}>Применить SALE10</button>
    </>
  );
}

// ── БОНУС · ИЗБРАННОЕ ──
function Fav() {
  const [fav, setFav] = useState(false);

  function toggleFav() {
    setFav(!fav);
    console.log(fav ? "Убрано" : "В избранном");
  }

  return <button onClick={toggleFav}>{fav ? "♥" : "♡"}</button>;
}
