// React #1 · Домашнее задание · Витрина на JSX: решение
const product = {
  title: "Наушники", price: 2500, oldPrice: 3000,
  inStock: true, left: 5, rating: 4.5, gifts: 2, reviews: 0,
};

function Delivery() {
  return (
    <>
      <p>Доставка по Бишкеку</p>
      <p>Привезём завтра</p>
    </>
  );
}

function Left() {
  if (product.left > 5) return null;
  return <p className="left">Осталось: {product.left} шт.</p>;
}

export default function App() {
  const part = 1 - product.price / product.oldPrice;
  const sale = Math.round(part * 100);

  return (
    <main className="card">
      <h1>Витрина</h1>
      <h2 className="title">{product.title}</h2>
      <p className="price">{product.price} сом</p>
      <p className="sale">Скидка {sale}%</p>
      {product.inStock && <p className="stock">В наличии</p>}
      {product.gifts > 0 && <p>Подарков: {product.gifts}</p>}
      {product.reviews > 0 && <p>Отзывов: {product.reviews}</p>}
      <p className="rating">
        {product.rating >= 4.5 ? "Хит продаж" : "Рейтинг " + product.rating}
      </p>
      <Delivery />
      <Left />
      <button style={{ background: "#61dafb", color: "#0b1a33" }}>
        В корзину
      </button>
      {/* БОНУС: оплата по частям, функция perMonth внизу файла */}
      <footer>По частям: {perMonth(6)} сом в месяц</footer>
    </main>
  );
}

// ОТВЕТЫ
// 1) JSX превращается в JavaScript, а class это занятое слово JS. Поэтому атрибут называется className.
// 2) && показывает элемент или ничего, ? : показывает одно из двух.
// 3) С маленькой буквы React считает тег HTML-тегом (div, span), с большой нашим компонентом.

// ── БОНУС · ОПЛАТА ПО ЧАСТЯМ ──
function perMonth(months: number) {
  return Math.round(product.price / months);
}
