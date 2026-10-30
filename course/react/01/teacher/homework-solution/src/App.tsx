// React #1 · Домашнее задание · Витрина на JSX — решение
function Delivery() {
  return (
    <>
      <p className="city">Доставка по Бишкеку</p>
      <p className="days">1–2 дня</p>
    </>
  );
}

function OutOfStock({ inStock }: { inStock: boolean }) {
  if (inStock) return null;
  return <p className="out">Нет в наличии</p>;
}

export default function App() {
  const product = { title: "Наушники", price: 2500, oldPrice: 3000, inStock: true, rating: 4.7 };
  const sale = Math.round((1 - product.price / product.oldPrice) * 100);

  return (
    <main className="card">
      <h1>Витрина</h1>
      <h2 className="title">{product.title}</h2>
      <p className="price">{product.price} сом</p>
      <p className="sale">Скидка {sale}%</p>
      {product.inStock && <span className="stock">В наличии</span>}
      <p className="rating">{product.rating >= 4.5 ? "Хит продаж" : "Рейтинг " + product.rating}</p>
      <Delivery />
      <button className="buy" style={{ background: "#61dafb", color: "#0b1a33" }}>В корзину</button>
      <OutOfStock inStock={product.inStock} />
      {/* подвал карточки */}
      <footer>Обновлено: 2026</footer>
    </main>
  );
}

// ОТВЕТЫ
// 1) JSX превращается в JavaScript, а class — занятое слово JS. Поэтому атрибут называется className.
// 2) && показывает элемент или ничего; ? : показывает одно из двух.
// 3) С маленькой буквы React считает тег HTML-тегом (div, span), с большой — нашим компонентом.
