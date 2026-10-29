// React #6 · Домашнее задание · Форма добавления товара — решение
import { useState } from "react";

type Category = "audio" | "home" | "games";
type Product = { id: number; title: string; price: number; category: Category; inStock: boolean; description: string };
type FormState = { title: string; price: string; category: Category; inStock: boolean; description: string };

const emptyForm: FormState = { title: "", price: "", category: "audio", inStock: false, description: "" };

export default function App() {
  const [form, setForm] = useState<FormState>(emptyForm);
  const [submitted, setSubmitted] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);

  const errors: { title?: string; price?: string } = {};
  if (form.title.trim().length < 2) errors.title = "Минимум 2 символа";
  if (form.price === "" || Number(form.price) <= 0) errors.price = "Цена больше 0";
  const errorCount = Object.keys(errors).length;

  const total = products.reduce((s, p) => s + p.price, 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (errorCount > 0) {
      console.log("Есть ошибки: " + errorCount);
      return;
    }
    const id = products.length ? Math.max(...products.map((p) => p.id)) + 1 : 1;
    const product: Product = { id, ...form, price: Number(form.price) };
    setProducts([...products, product]);
    console.log("Добавлен: " + product.title + " · " + product.price + " сом");
    setForm(emptyForm);
    setSubmitted(false);
  }

  function remove(id: number) {
    const p = products.find((x) => x.id === id);
    setProducts(products.filter((x) => x.id !== id));
    console.log("Удалён: " + p?.title);
  }

  return (
    <main>
      <h1>Новый товар</h1>
      <form onSubmit={handleSubmit}>
        <label>
          Название
          <input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </label>
        {submitted && errors.title && <p className="error">{errors.title}</p>}
        <label>
          Цена
          <input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
        </label>
        {submitted && errors.price && <p className="error">{errors.price}</p>}
        <label>
          Категория
          <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value as Category })}>
            <option value="audio">Звук</option>
            <option value="home">Дом</option>
            <option value="games">Игры</option>
          </select>
        </label>
        <label className="check">
          <input type="checkbox" checked={form.inStock} onChange={(e) => setForm({ ...form, inStock: e.target.checked })} /> В наличии
        </label>
        <label>
          Описание
          <textarea value={form.description} maxLength={200} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <span className="counter">{form.description.length} / 200</span>
        <div className="preview">
          {form.title || "Без названия"} — {form.price || 0} сом · {form.inStock ? "в наличии" : "нет в наличии"}
        </div>
        <button>Добавить</button>
      </form>
      <ul>
        {products.map((p) => (
          <li key={p.id} className="row">
            <span>{p.title} — {p.price} сом</span>
            <button className="secondary" onClick={() => remove(p.id)}>✕</button>
          </li>
        ))}
      </ul>
      <p className="total">Товаров: {products.length} · на сумму {total} сом</p>
    </main>
  );
}
