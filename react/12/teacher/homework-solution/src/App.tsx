// React #12 · Домашнее задание · Корзина на Redux — решение
import { useState } from "react";
import { added, cleared, decreased, selectCount, selectLines, selectTotal } from "./cartSlice";
import { useAppDispatch, useAppSelector } from "./hooks";
import { priceChanged } from "./productsSlice";
import { loggedIn, loggedOut } from "./userSlice";

function Header() {
  const name = useAppSelector((s) => s.user.name);
  const count = useAppSelector(selectCount);
  return (
    <header>
      <span className="logo">Магазин</span>
      <span className="user">{name ?? "Гость"}</span>
      <span className="badge">🛒 {count}</span>
    </header>
  );
}

function LoginForm() {
  const name = useAppSelector((s) => s.user.name);
  const dispatch = useAppDispatch();
  const [text, setText] = useState("");

  if (name) return <button className="secondary" onClick={() => dispatch(loggedOut())}>Выйти</button>;

  return (
    <form
      className="row"
      onSubmit={(e) => {
        e.preventDefault();
        dispatch(loggedIn(text));
        setText("");
      }}
    >
      <input placeholder="Имя" value={text} onChange={(e) => setText(e.target.value)} />
      <button>Войти</button>
    </form>
  );
}

function ProductList() {
  const products = useAppSelector((s) => s.products);
  const dispatch = useAppDispatch();
  return (
    <>
      <h2>Каталог</h2>
      <ul className="catalog">
        {products.map((p) => (
          <li key={p.id}>
            <span>{p.title} — {p.price} сом</span>
            <div className="row">
              <button className="secondary" onClick={() => dispatch(priceChanged({ id: p.id, price: Math.round(p.price * 0.9) }))}>−10%</button>
              <button onClick={() => dispatch(added(p.id))}>В корзину</button>
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}

function Cart() {
  const lines = useAppSelector(selectLines);
  const total = useAppSelector(selectTotal);
  const dispatch = useAppDispatch();

  function checkout() {
    console.log("Заказ на " + total + " сом");
    dispatch(cleared());
  }

  return (
    <>
      <h2>Корзина</h2>
      {lines.length === 0 ? (
        <p className="empty">Корзина пуста</p>
      ) : (
        <>
          <ul className="cart">
            {lines.map((l) => (
              <li key={l.id}>
                <span>{l.title} × {l.qty} = {l.sum}</span>
                <button className="secondary" onClick={() => dispatch(decreased(l.id))}>−</button>
              </li>
            ))}
          </ul>
          <p className="total">Итого: {total} сом</p>
          <button onClick={checkout}>Оформить</button>
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <main>
      <Header />
      <LoginForm />
      <ProductList />
      <Cart />
    </main>
  );
}
