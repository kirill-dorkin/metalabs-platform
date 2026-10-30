// JavaScript #20 · Домашнее задание · Рефакторинг корзины — решение
const cart = [
  { title: "Наушники", price: 2500, qty: 1 },
  { title: "Чехол", price: 600, qty: 2 },
  { title: "Кабель", price: 350, qty: 3 },
];
const user = { name: "Эмир", city: "Бишкек", promo: "SALE10" };

const { name, city } = user;
console.log(`${name}, ${city}`);

const { promo: code, discount = 0 } = user;
console.log(code, discount);

const [first, ...others] = cart;
console.log(first.title, others.length);

cart.forEach(({ title, qty }) => console.log(title + " × " + qty));

console.log(cart.map(({ price, qty }) => price * qty).join(", "));

console.log(cart.reduce((sum, { price, qty }) => sum + price * qty, 0));

function lineText({ title, price, qty }) {
  return `${title}: ${price * qty} сом`;
}
console.log(lineText(cart[1]));

function maxPrice(...prices) {
  return Math.max(...prices);
}
console.log(maxPrice(...cart.map(({ price }) => price)));

const [head, ...tail] = cart;
const updated = [{ ...head, qty: 2 }, ...tail];
console.log(updated[0].qty, cart[0].qty);

const newCart = [...cart, { title: "Зарядка", price: 900, qty: 1 }];
const { length } = newCart;
console.log(length);

// ОТВЕТЫ
// 1) Через двоеточие: const { promo: code } = user — ключ promo, переменная code.
// 2) rest собирает значения в массив/объект (слева от = или в параметрах), spread высыпает (справа от = или в вызове).
// 3) Когда свойства нет или в нём undefined. При null или 0 — не срабатывает.
