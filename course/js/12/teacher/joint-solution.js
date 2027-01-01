// JavaScript #12 · Практика урока · Заказы в кафе: решение
const orders = [
  { dish: "Плов", price: 350, paid: true },
  { dish: "Лагман", price: 300, paid: false },
  { dish: "Манты", price: 280, paid: true },
  { dish: "Чай", price: 60, paid: true },
];

orders.forEach((o) => console.log(o.dish + ": " + o.price));

const dishes = orders.map((o) => o.dish);
console.log(dishes.join(", "));

const perFriend = orders.map((o) => Math.round(o.price / 3));
console.log(perFriend.join(", "));

const cheap = orders.filter((o) => o.price < 300);
console.log(cheap.length);

const expensive = orders.filter((o) => o.price >= 300).map((o) => o.dish);
console.log(expensive.join(", "));

const total = orders.reduce((sum, o) => sum + o.price, 0);
console.log(total);

const foodTotal = orders
  .filter((o) => o.paid && o.price > 100)
  .reduce((sum, o) => sum + o.price, 0);
console.log(foodTotal);

const paidDishes = orders
  .filter((o) => o.paid)
  .map((o) => o.dish)
  .join(", ");
console.log("Оплачено: " + paidDishes);
