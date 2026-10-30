// React #6 · Вместе · Заказ кофе — решение
import { useState } from "react";

type Drink = "Латте" | "Раф" | "Капучино";

export default function App() {
  const [name, setName] = useState("");
  const [drink, setDrink] = useState<Drink>("Латте");
  const [quantity, setQuantity] = useState(1);
  const [sugar, setSugar] = useState(false);
  const [comment, setComment] = useState("");
  const [orders, setOrders] = useState<{ id: number; text: string }[]>([]);

  const error = name.trim() === "" ? "Введите имя" : quantity < 1 ? "Минимум 1 чашка" : "";

  function reset() {
    setName("");
    setDrink("Латте");
    setQuantity(1);
    setSugar(false);
    setComment("");
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const line = name + " · " + drink + " · " + quantity + " шт. · " + (sugar ? "с сахаром" : "без сахара");
    console.log("Заказ: " + line);
    setOrders([...orders, { id: orders.length + 1, text: line }]);
    reset();
  }

  return (
    <main>
      <h1>Заказ кофе</h1>
      <p className="hello">Привет, {name || "гость"}!</p>
      <form onSubmit={handleSubmit}>
        <label>
          Имя
          <input value={name} onChange={(e) => setName(e.target.value)} />
        </label>
        <label>
          Напиток
          <select value={drink} onChange={(e) => setDrink(e.target.value as Drink)}>
            <option>Латте</option>
            <option>Раф</option>
            <option>Капучино</option>
          </select>
        </label>
        <label>
          Количество
          <input type="number" value={quantity} onChange={(e) => setQuantity(Number(e.target.value))} />
        </label>
        <label className="check">
          <input type="checkbox" checked={sugar} onChange={(e) => setSugar(e.target.checked)} /> С сахаром
        </label>
        <label>
          Комментарий
          <textarea value={comment} maxLength={100} onChange={(e) => setComment(e.target.value)} />
        </label>
        <span className="counter">{comment.length} / 100</span>
        {error && <p className="error">{error}</p>}
        <div className="row">
          <button disabled={error !== ""}>Заказать</button>
          <button type="button" className="secondary" onClick={reset}>Очистить</button>
        </div>
      </form>
      <ul>
        {orders.map((o) => (
          <li key={o.id}>{o.text}</li>
        ))}
      </ul>
    </main>
  );
}
