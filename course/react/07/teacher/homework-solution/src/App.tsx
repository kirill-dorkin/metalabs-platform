// React #7 · Домашнее задание · Магазин из трёх страниц — решение
import { useState } from "react";
import { Link, NavLink, Outlet, Route, Routes, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { products, type Product } from "./data";

type CartItem = { product: Product; qty: number };

function Layout({ count }: { count: number }) {
  return (
    <main>
      <header>
        <span className="logo">Магазин</span>
        <nav>
          <NavLink to="/" end>Каталог</NavLink>
          <NavLink to="/cart">Корзина ({count})</NavLink>
        </nav>
      </header>
      <Outlet />
    </main>
  );
}

function Catalog() {
  const [params, setParams] = useSearchParams();
  const sort = params.get("sort");
  const visible = sort === "price" ? [...products].sort((a, b) => a.price - b.price) : products;

  return (
    <>
      <h1>Каталог</h1>
      <button className={sort === "price" ? "active" : ""} onClick={() => setParams(sort === "price" ? {} : { sort: "price" })}>
        Сначала дешёвые
      </button>
      <ul>
        {visible.map((p) => (
          <li key={p.id}>
            <Link to={"/product/" + p.id}>{p.title} — {p.price} сом</Link>
          </li>
        ))}
      </ul>
    </>
  );
}

function ProductPage({ onAdd }: { onAdd: (p: Product) => void }) {
  const { id } = useParams();
  const product = products.find((p) => p.id === Number(id));

  if (!product) {
    return (
      <>
        <p className="muted">Товар не найден</p>
        <Link to="/">В каталог</Link>
      </>
    );
  }

  return (
    <>
      <h2>{product.title}</h2>
      <p className="price">{product.price} сом</p>
      <p>{product.about}</p>
      <button onClick={() => onAdd(product)}>В корзину</button>
    </>
  );
}

type CartProps = { cart: CartItem[]; onRemove: (id: number) => void; onCheckout: () => void };

function CartPage({ cart, onRemove, onCheckout }: CartProps) {
  const total = cart.reduce((s, i) => s + i.product.price * i.qty, 0);

  if (cart.length === 0) {
    return (
      <>
        <h1>Корзина</h1>
        <p className="empty">Корзина пуста</p>
        <Link to="/">В каталог</Link>
      </>
    );
  }

  return (
    <>
      <h1>Корзина</h1>
      <ul>
        {cart.map((i) => (
          <li key={i.product.id} className="row">
            <span>{i.product.title} × {i.qty}</span>
            <button className="secondary" onClick={() => onRemove(i.product.id)}>✕</button>
          </li>
        ))}
      </ul>
      <p className="total">Итого: {total} сом</p>
      <button onClick={onCheckout}>Оформить</button>
    </>
  );
}

export default function App() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const navigate = useNavigate();
  const count = cart.reduce((s, i) => s + i.qty, 0);

  function add(product: Product) {
    const exists = cart.some((i) => i.product.id === product.id);
    setCart(exists ? cart.map((i) => (i.product.id === product.id ? { ...i, qty: i.qty + 1 } : i)) : [...cart, { product, qty: 1 }]);
    console.log("В корзине: " + (count + 1));
  }

  function remove(id: number) {
    const item = cart.find((i) => i.product.id === id);
    setCart(cart.filter((i) => i.product.id !== id));
    console.log("Удалено: " + item?.product.title);
  }

  function checkout() {
    const total = cart.reduce((s, i) => s + i.product.price * i.qty, 0);
    console.log("Заказ на " + total + " сом");
    setCart([]);
    navigate("/");
  }

  return (
    <Routes>
      <Route path="/" element={<Layout count={count} />}>
        <Route index element={<Catalog />} />
        <Route path="product/:id" element={<ProductPage onAdd={add} />} />
        <Route path="cart" element={<CartPage cart={cart} onRemove={remove} onCheckout={checkout} />} />
        <Route
          path="*"
          element={
            <>
              <h2>Страница не найдена</h2>
              <Link to="/">В каталог</Link>
            </>
          }
        />
      </Route>
    </Routes>
  );
}
