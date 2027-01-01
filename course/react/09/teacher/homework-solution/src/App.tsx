// React #9 · Домашнее задание · Корзина через контекст: решение
import { CartProvider, useCart } from "./CartContext";
import { products, type Product } from "./products";

function CartBadge() {
  const { count } = useCart();
  return <span className="badge">🛒 {count}</span>;
}

function ProductList() {
  const { add } = useCart();
  return (
    <>
      <h2>Каталог</h2>
      <ul className="catalog">
        {products.map((product) => (
          <li key={product.id}>
            <span>{product.title}: {product.price} сом</span>
            <button onClick={() => add(product)}>В корзину</button>
          </li>
        ))}
      </ul>
    </>
  );
}

function CartPanel() {
  const { items, total, remove } = useCart();
  return (
    <>
      <h2>Корзина</h2>
      {items.length === 0 && <p className="empty">Корзина пуста</p>}
      <ul className="cart">
        {items.map(({ product, qty }) => (
          <li key={product.id}>
            <span>{product.title} × {qty}</span>
            <div className="row">
              <QtyButtons product={product} />
              <button onClick={() => remove(product)}>✕</button>
            </div>
          </li>
        ))}
      </ul>
      <p className="total">Итого: {total} сом</p>
      <Checkout />
    </>
  );
}

export default function App() {
  return (
    <CartProvider>
      <main>
        <header>
          <h1>Магазин</h1>
          <CartBadge />
        </header>
        <ProductList />
        <CartPanel />
      </main>
    </CartProvider>
  );
}

// ── БОНУС · КОЛИЧЕСТВО И ЗАКАЗ ──
function QtyButtons({ product }: { product: Product }) {
  const { changeQty } = useCart();
  return (
    <>
      <button onClick={() => changeQty(product, -1)}>−</button>
      <button onClick={() => changeQty(product, 1)}>+</button>
    </>
  );
}

function Checkout() {
  const { count, total, clear } = useCart();
  if (count === 0) return null;

  function checkout() {
    console.log("Заказ: " + count + " шт. на " + total + " сом");
    clear();
  }

  return <button onClick={checkout}>Оформить</button>;
}
