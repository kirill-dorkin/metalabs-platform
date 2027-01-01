// React #6 · Домашнее задание · Форма добавления товара: решение
import { useState } from "react";
import { empty, type Product } from "./form";

export default function App() {
  const [form, setForm] = useState(empty);
  const [submitted, setSubmitted] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);

  const errors: { title?: string; price?: string } = {};
  if (form.title.trim().length < 2) errors.title = "Минимум 2 буквы";
  if (Number(form.price) <= 0) errors.price = "Цена больше 0";

  const total = products.reduce((sum, p) => sum + p.price, 0);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (errors.title || errors.price) return;
    setProducts([...products, { id: products.length + 1, title: form.title, price: Number(form.price) }]);
    console.log("Добавлен: " + form.title + ", " + form.price + " сом");
    setForm(empty);
    setSubmitted(false);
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
        <label className="check">
          <input type="checkbox" checked={form.inStock} onChange={(e) => setForm({ ...form, inStock: e.target.checked })} /> В наличии
        </label>
        <label>
          Описание
          <textarea value={form.description} maxLength={200} onChange={(e) => setForm({ ...form, description: e.target.value })} />
        </label>
        <span className="counter">{form.description.length} / 200</span>
        <button>Добавить</button>
      </form>
      <p className="preview">
        {form.title || "Без названия"} · {form.price || 0} сом · {form.inStock ? "в наличии" : "под заказ"}
      </p>
      <ul>
        {products.map((p) => (
          <li key={p.id}>{p.title}: {p.price} сом</li>
        ))}
      </ul>
      <p className="total">Товаров: {products.length}, на сумму {total} сом</p>
    </main>
  );
}

// ОТВЕТЫ
// 1) Поле показывает значение из состояния, а onChange записывает в состояние каждую букву. Без onChange
//    состояние не меняется, и React снова показывает прежнее значение.
// 2) Отправка формы по умолчанию перезагружает страницу, и состояние пропадает. preventDefault это отменяет.
// 3) Поле отдаёт строку, а пустое поле это "", не 0. Товару нужно число: строки при сложении склеились бы.

// ── БОНУС · КАТЕГОРИЯ И УДАЛЕНИЕ ──
// Список в форме; в карточке после цены: · {form.category}
//  <label>
//    Категория
//    <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
//      <option>Звук</option>
//      <option>Дом</option>
//      <option>Игры</option>
//    </select>
//  </label>
// Номер нового товара в handleSubmit, пустой список отдельно:
//   id: products.length ? Math.max(...products.map((p) => p.id)) + 1 : 1
// Строка списка:
//   <li key={p.id} className="row">
//     {p.title}: {p.price} сом
//     <button onClick={() => setProducts(products.filter((x) => x.id !== p.id))}>✕</button>
//   </li>
