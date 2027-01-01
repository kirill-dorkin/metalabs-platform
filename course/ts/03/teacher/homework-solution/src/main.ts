// TypeScript #3 · Домашнее задание · Статусы заказа: решение
// Шаг 1
type OrderStatus = "pending" | "paid" | "shipped" | "cancelled";
let status: OrderStatus = "shipped";
console.log(status);

// Шаг 2
const labels: Record<OrderStatus, string> = {
  pending: "Ожидает оплаты",
  paid: "Оплачен",
  shipped: "В пути",
  cancelled: "Отменён",
};
function label(s: OrderStatus): string {
  return labels[s];
}
console.log(label(status));

// Шаг 3
function statusText(s: OrderStatus | null): string {
  if (s === null) return "Заказ не найден";
  return label(s);
}
console.log(statusText(null));
console.log(statusText("paid"));

// Шаг 4
function parsePrice(input: string | number): number {
  if (typeof input === "number") return input;
  return Number(input.replace(" сом", ""));
}
console.log(parsePrice("250 сом") + parsePrice(50));

// Шаг 5
type CartEvent =
  | { type: "add"; title: string; price: number }
  | { type: "remove"; title: string }
  | { type: "clear" }
  | { type: "discount"; percent: number };

const events: CartEvent[] = [
  { type: "add", title: "Чай", price: 180 },
  { type: "add", title: "Кофе", price: 250 },
  { type: "add", title: "Сок", price: 120 },
  { type: "remove", title: "Кофе" },
  { type: "discount", percent: 10 },
];
console.log(events.length);

// Шаг 6
function describe(e: CartEvent): string {
  switch (e.type) {
    case "add": return "+ " + e.title + " (" + e.price + ")";
    case "remove": return "- " + e.title;
    case "clear": return "Корзина очищена";
    case "discount": return "Скидка " + e.percent + "%";
    default:
      const check: never = e;
      return check;
  }
}
console.log(events.map(describe).join(" | "));

// Шаг 7
console.log(events.reduce((sum, e) => (e.type === "add" ? sum + e.price : sum), 0));

// БОНУС
type Line = { title: string; price: number };
function apply(cart: Line[], e: CartEvent): Line[] {
  switch (e.type) {
    case "add": return [...cart, { title: e.title, price: e.price }];
    case "remove": return cart.filter((l) => l.title !== e.title);
    case "clear": return [];
    case "discount": return cart;
  }
}
const empty: Line[] = [];
const cart = events.reduce(apply, empty);
console.log(cart.map((l) => l.title).join(", "));
console.log(cart.reduce((sum, l) => sum + l.price, 0));
console.log(apply(cart, { type: "clear" }).length);

const all: OrderStatus[] = ["pending", "paid", "shipped", "cancelled"];
console.log(all.map(label).join(", "));

function canCancel(s: OrderStatus): boolean {
  return s === "pending" || s === "paid";
}
console.log(canCancel("shipped"), canCancel("paid"));

const orders: Record<number, OrderStatus> = { 1: "paid", 2: "shipped" };
function findStatus(id: number): OrderStatus | null {
  return orders[id] ?? null;
}
console.log(statusText(findStatus(3)));
console.log(statusText(findStatus(2)));

// ОТВЕТЫ
// 1) Литеральный тип разрешает только перечисленные значения: опечатку видно сразу и есть подсказки.
// 2) Сужение: после проверки TypeScript знает более точный тип. Способы: typeof, === null, Array.isArray, проверка метки.
// 3) never не принимает ни одно значение: если вариант забыли, в default будет ошибка, и TypeScript покажет все такие места.
