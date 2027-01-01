// React #7 · Домашнее задание · Магазин из трёх страниц: решение
import { useState } from "react";
import { Link, NavLink, Outlet, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { products, type Product } from "./data";

function Layout({ count }: { count: number }) {
  return (
    <main>
      <header>
        <span className="logo">Магазин</span>
        <nav>
          <NavLink to="/">Каталог</NavLink>
          <NavLink to="/cart">Корзина ({count})</NavLink>
        </nav>
      </header>
      <Outlet />
    </main>
  );
}

function Catalog() {
  const [params, setParams] = useSearchParams();
  const cheap = params.get("sort") === "price";
  const visible = cheap ? [...products].sort((a, b) => a.price - b.price) : products;

  return (
    <>
      <h1>Каталог</h1>
      <button onClick={() => setParams(cheap ? {} : { sort: "price" })}>Сначала дешёвые</button>
      <ul>
        {visible.map((p) => (
          <li key={p.id}>
            <Link to={"/product/" + p.id}>{p.title}: {p.price} сом</Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function ProductPage({ cart, onAdd }: { cart: Product[]; onAdd: (p: Product) => void }) {
  const { id } = useParams();
  const product = products.find((p) => p.id === Number(id));

  if (!product) return <p className="muted">Товар не найден</p>;
  return (
    <>
      <h2>{product.title}</h2>
      <p className="price">{product.price} сом</p>
      <p>{product.about}</p>
      <button disabled={cart.includes(product)} onClick={() => onAdd(product)}>В корзину</button>
    </>
  );
}

function CartPage({ cart, onClear }: { cart: Product[]; onClear: () => void }) {
  const navigate = useNavigate();
  const total = cart.reduce((s, p) => s + p.price, 0);

  function checkout() {
    console.log("Заказ на " + total + " сом");
    onClear();
    navigate("/");
  }

  if (cart.length === 0) return <p className="empty">Корзина пуста</p>;
  return (
    <>
      <h1>Корзина</h1>
      <ul>
        {cart.map((p) => (
          <li key={p.id}>{p.title}: {p.price} сом</li>
        ))}
      </ul>
      <p className="total">Итого: {total} сом</p>
      <button onClick={checkout}>Оформить</button>
    </>
  );
}

export default function App() {
  const [cart, setCart] = useState<Product[]>([]);

  function add(p: Product) {
    setCart([...cart, p]);
    console.log("В корзине: " + (cart.length + 1));
  }

  return (
    <Routes>
      <Route path="/" element={<Layout count={cart.length} />}>
        <Route index element={<Catalog />} />
        <Route path="product/:id" element={<ProductPage cart={cart} onAdd={add} />} />
        <Route path="cart" element={<CartPage cart={cart} onClear={() => setCart([])} />} />
        <Route path="*" element={<h2>Страница не найдена</h2>} />
      </Route>
    </Routes>
  );
}

// ОТВЕТЫ
// 1) По <a href> браузер загружает страницу заново, и состояние пропадает. Link меняет адрес без перезагрузки.
// 2) Адрес это текст, поэтому id приходит строкой. Товары ищем через Number(id): там номер это число.
// 3) Корзина нужна шапке, странице товара и странице корзины. App стоит выше их всех и не пропадает при переходе.

// ── БОНУС · УБРАТЬ ИЗ КОРЗИНЫ ──
// В App передаём ещё одну функцию:
//   <CartPage … onRemove={(id) => setCart(cart.filter((p) => p.id !== id))} />
// В типе props: onRemove: (id: number) => void
// Строка списка:
//   <li key={p.id} className="row">
//     {p.title}: {p.price} сом
//     <button className="secondary" onClick={() => onRemove(p.id)}>✕</button>
//   </li>
