// React #9 · Домашнее задание · Корзина через контекст — решение
import { CartProvider, useCart } from "./CartContext";
import { products } from "./products";

function Header() {
  const { count } = useCart();
  return (
    <header>
      <span className="logo">Магазин</span>
      <span className="badge">🛒 {count}</span>
    </header>
  );
}

function ProductList() {
  const { add } = useCart();
  return (
    <>
      <h2>Каталог</h2>
      <ul className="catalog">
        {products.map((p) => (
          <li key={p.id}>
            <span>{p.title} — {p.price} сом</span>
            <button onClick={() => add(p)}>В корзину</button>
          </li>
        ))}
      </ul>
    </>
  );
}

function CartPanel() {
  const { items, count, total, changeQty, remove, clear } = useCart();

  function checkout() {
    console.log("Заказ: " + count + " шт. на " + total + " сом");
    clear();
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
              <li key={i.product.id}>
                <span>{i.product.title} × {i.qty}</span>
                <div className="row">
                  <button className="secondary" onClick={() => changeQty(i.product.id, -1)}>−</button>
                  <button className="secondary" onClick={() => changeQty(i.product.id, 1)}>+</button>
                  <button className="secondary" onClick={() => remove(i.product.id)}>✕</button>
                </div>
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
    <CartProvider>
      <main>
        <Header />
        <ProductList />
        <CartPanel />
      </main>
    </CartProvider>
  );
}
