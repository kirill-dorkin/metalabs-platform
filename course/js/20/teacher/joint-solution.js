// JavaScript #20 · Практика · Карточка заказа — решение
const order = { id: 17, client: "Айдай", items: ["Плов", "Чай"], total: 410 };

const { client, total } = order;
console.log(client, total);

const { id: orderId } = order;
console.log(orderId);

const { status = "новый" } = order;
console.log(status);

const [main, drink] = order.items;
console.log(main, drink);

const { id, ...info } = order;
console.log(Object.keys(info).join(", "));

function label({ client, total }) {
  return client + ": " + total + " сом";
}
console.log(label(order));

function sum(...prices) {
  return prices.reduce((s, p) => s + p, 0);
}
console.log(sum(180, 250, 60));

const prices = [350, 300, 60];
console.log(Math.max(...prices));
