// JavaScript #12 · Вместе · Заказы в кафе — решение
const orders = [
  { dish: "Плов", price: 350, paid: true },
  { dish: "Лагман", price: 300, paid: false },
  { dish: "Манты", price: 280, paid: true },
  { dish: "Чай", price: 60, paid: true },
];

orders.forEach((o) => console.log(o.dish + " — " + o.price));

const dishes = orders.map((o) => o.dish);
console.log(dishes.join(", "));

const withService = orders.map((o) => Math.round(o.price * 1.1));
console.log(withService.join(", "));

const paidOrders = orders.filter((o) => o.paid);
console.log(paidOrders.length);

const expensive = orders.filter((o) => o.price >= 300).map((o) => o.dish);
console.log(expensive.join(", "));

const total = orders.reduce((sum, o) => sum + o.price, 0);
console.log(total);

const paidTotal = orders.filter((o) => o.paid).reduce((sum, o) => sum + o.price, 0);
console.log(paidTotal);

const debt = orders
  .filter((o) => !o.paid)
  .map((o) => o.dish)
  .join(", ");
console.log("Не оплачено: " + debt);
