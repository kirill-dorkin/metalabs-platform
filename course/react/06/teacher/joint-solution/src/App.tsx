// React #6 · Практика · Заказ кофе — решение
import { useState } from "react";

type Drink = "Латте" | "Раф" | "Капучино";
type Form = { name: string; drink: Drink; quantity: number; sugar: boolean; comment: string };
const empty: Form = { name: "", drink: "Латте", quantity: 1, sugar: false, comment: "" };

export default function App() {
  const [form, setForm] = useState<Form>(empty);
  const [orders, setOrders] = useState<{ id: number; text: string }[]>([]);

  const errors: { name?: string; quantity?: string } = {};
  if (form.name.trim() === "") errors.name = "Введите имя";
  if (form.quantity < 1) errors.quantity = "Минимум 1 чашка";
  const ok = !errors.name && !errors.quantity;

  function reset() {
    setForm(empty);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const line = form.name + " · " + form.drink + " · " + form.quantity + " шт. · " + (form.sugar ? "с сахаром" : "без сахара");
    console.log("Заказ: " + line);
    setOrders([...orders, { id: orders.length + 1, text: line }]);
    reset();
  }

  return (
    <main>
      <h1>Заказ кофе</h1>
      <p className="hello">Привет, {form.name || "гость"}!</p>
      <form onSubmit={handleSubmit}>
        <label>
          Имя
          <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
        </label>
        {errors.name && <p className="error">{errors.name}</p>}
        <label>
          Напиток
          <select value={form.drink} onChange={(e) => setForm({ ...form, drink: e.target.value as Drink })}>
            <option>Латте</option>
            <option>Раф</option>
            <option>Капучино</option>
          </select>
        </label>
        <label>
          Количество
          <input type="number" value={form.quantity} onChange={(e) => setForm({ ...form, quantity: Number(e.target.value) })} />
        </label>
        {errors.quantity && <p className="error">{errors.quantity}</p>}
        <label className="check">
          <input type="checkbox" checked={form.sugar} onChange={(e) => setForm({ ...form, sugar: e.target.checked })} /> С сахаром
        </label>
        <label>
          Комментарий
          <textarea value={form.comment} maxLength={100} onChange={(e) => setForm({ ...form, comment: e.target.value })} />
        </label>
        <span className="counter">{form.comment.length} / 100</span>
        <div className="row">
          <button disabled={!ok}>Заказать</button>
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
