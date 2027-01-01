// JavaScript #20 · Домашнее задание · Корзина магазина: решение
const cart = [
  { title: "Наушники", price: 2500, qty: 1 },
  { title: "Чехол", price: 600, qty: 2 },
  { title: "Кабель", price: 350, qty: 3 },
];
const user = { name: "Эмир", city: "Бишкек", promo: "SALE10", bonus: 0 };

const { name, city } = user;
console.log(`${name}, ${city}`);

const { promo: code, bonus = 100, delivery = 150 } = user;
console.log(code, bonus, delivery);

const [, current, ...waiting] = cart;
console.log(current.title, waiting.length);

cart.forEach(({ title, qty }) => console.log(`${title}: ${qty} шт.`));

const sums = cart.map(({ price, qty }) => price * qty);
console.log(sums.join(", "));

function lineText({ title, price, qty = 1 }) {
  return `${title}: ${price * qty} сом`;
}
console.log(lineText(cart[1]));
console.log(lineText({ title: "Пакет", price: 20 }));

function priceRange(...prices) {
  return `от ${Math.min(...prices)} до ${Math.max(...prices)} сом`;
}
console.log(priceRange(90, 40, 70));
console.log(priceRange(...cart.map(({ price }) => price)));

const [head, ...tail] = cart;
const updated = [{ ...head, qty: 2 }, ...tail];
console.log(updated[0].qty, cart[0].qty, updated.length);

const newCart = [...cart, { title: "Стекло", price: 250, qty: 1 }];
function orderTotal(items) {
  const total = items.reduce((sum, { price, qty }) => sum + price * qty, 0);
  if (total < 5000) {
    return total + delivery;
  }
  return total;
}
console.log(orderTotal(cart));
console.log(orderTotal(newCart));

// ── БОНУС ──
const { length: count } = newCart;
console.log(count);

// ОТВЕТЫ
// 1) Через двоеточие: const { promo: code } = user. Слева ключ promo, справа переменная code.
// 2) rest собирает значения в массив или объект (слева от = или в параметрах), spread высыпает (справа от = или в вызове).
// 3) Когда свойства нет или в нём undefined. При null или 0 не срабатывает.
