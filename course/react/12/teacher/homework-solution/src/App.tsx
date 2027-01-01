// React #12 · Домашнее задание · Корзина на Redux: решение
import { useState } from "react";
import { added, cleared, removed, selectDelivery, selectLines, selectTotal } from "./cartSlice";
import { useAppDispatch, useAppSelector } from "./hooks";
import { saleStarted } from "./productsSlice";
import { loggedIn, loggedOut } from "./userSlice";

function Header() {
  const name = useAppSelector((s) => s.user.name);
  const total = useAppSelector(selectTotal);
  return (
    <header>
      <span className="user">{name ?? "Гость"}</span>
      <span className="badge">🛒 {total} сом</span>
    </header>
  );
}

function LoginForm() {
  const name = useAppSelector((s) => s.user.name);
  const dispatch = useAppDispatch();
  const [text, setText] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    dispatch(loggedIn(text.trim()));
    setText("");
  }

  if (name) return <button onClick={() => dispatch(loggedOut())}>Выйти</button>;
  return (
    <form className="row" onSubmit={submit}>
      <input placeholder="Имя" value={text} onChange={(e) => setText(e.target.value)} />
      <button>Войти</button>
    </form>
  );
}

function ProductList() {
  const products = useAppSelector((s) => s.products);
  const name = useAppSelector((s) => s.user.name);
  const dispatch = useAppDispatch();
  return (
    <>
      <h2>Каталог</h2>
      {name && <button onClick={() => dispatch(saleStarted())}>Скидка 10% на всё</button>}
      <ul className="catalog">
        {products.map((p) => (
          <li key={p.id}>
            <span>{p.title}: {p.price} сом</span>
            <button onClick={() => dispatch(added(p.id))}>В корзину</button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Cart() {
  const lines = useAppSelector(selectLines);
  const delivery = useAppSelector(selectDelivery);
  const toPay = useAppSelector(selectTotal) + delivery;
  const dispatch = useAppDispatch();

  function checkout() {
    console.log("Заказ на " + toPay + " сом");
    dispatch(cleared());
  }

  return (
    <>
      <h2>Корзина</h2>
      <ul className="cart">
        {lines.map((l) => (
          <li key={l.id}>
            <span>{l.title} × {l.qty} = {l.sum}</span>
            <RemoveButton id={l.id} />
          </li>
        ))}
      </ul>
      {lines.length === 0 ? (
        <p className="empty">Корзина пуста</p>
      ) : (
        <>
          <p className="delivery">Доставка: {delivery} сом</p>
          <p className="total">К оплате: {toPay} сом</p>
          <button onClick={checkout}>Оформить</button>
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <main>
      <h1>Магазин</h1>
      <Header />
      <LoginForm />
      <ProductList />
      <Cart />
    </main>
  );
}

// ── БОНУС · КОРЗИНА ПОСЛЕ F5 ── сохранение в store.ts, здесь кнопка «✕»
function RemoveButton({ id }: { id: number }) {
  const dispatch = useAppDispatch();
  return <button className="secondary" onClick={() => dispatch(removed(id))}>✕</button>;
}
