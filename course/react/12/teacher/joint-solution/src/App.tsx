// React #12 · Практика урока · Кофейня на Redux — решение
import { useState } from "react";
import { add, applyPromo, cleared, decreased, remove, selectCount, selectItems, selectTitles, selectTotal } from "./cartSlice";
import { useAppDispatch, useAppSelector } from "./hooks";
import { menu } from "./menu";

function Header() {
  const count = useAppSelector(selectCount);
  const titles = useAppSelector(selectTitles);
  return (
    <header>
      <span className="logo">☕ Кофейня</span>
      <span className="muted">{titles.join(", ")}</span>
      <span className="badge">🛒 {count}</span>
    </header>
  );
}

function Menu() {
  const dispatch = useAppDispatch();
  return (
    <>
      <h2>Меню</h2>
      <ul className="menu">
        {menu.map((d) => (
          <li key={d.id}>
            <span>{d.title} — {d.price} сом</span>
            <button onClick={() => dispatch(add(d))}>+</button>
          </li>
        ))}
      </ul>
    </>
  );
}

function Cart() {
  const items = useAppSelector(selectItems);
  const total = useAppSelector(selectTotal);
  const dispatch = useAppDispatch();
  const [code, setCode] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    dispatch(applyPromo(code));
  }

  return (
    <>
      <h2>Корзина</h2>
      {items.length === 0 ? (
        <p className="empty">Корзина пуста</p>
      ) : (
        <>
          <ul className="cart">
            {items.map((i) => (
              <li key={i.id}>
                <span>{i.title} × {i.qty}</span>
                <div className="row">
                  <button className="secondary" onClick={() => dispatch(decreased(i.id))}>−</button>
                  <button className="secondary" onClick={() => dispatch(remove(i.id))}>✕</button>
                </div>
              </li>
            ))}
          </ul>
          <p className="total">Итого: {total} сом</p>
          <form className="row" onSubmit={submit}>
            <input placeholder="Промокод" value={code} onChange={(e) => setCode(e.target.value)} />
            <button>Применить</button>
            <button type="button" className="secondary" onClick={() => dispatch(cleared())}>Очистить</button>
          </form>
        </>
      )}
    </>
  );
}

export default function App() {
  return (
    <main>
      <Header />
      <Menu />
      <Cart />
    </main>
  );
}
