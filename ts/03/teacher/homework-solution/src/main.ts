// TypeScript #3 · Домашнее задание · Статусы заказа — решение
type OrderStatus = "pending" | "paid" | "shipped" | "cancelled";

function label(s: OrderStatus): string {
  switch (s) {
    case "pending": return "Ожидает оплаты";
    case "paid": return "Оплачен";
    case "shipped": return "В пути";
    case "cancelled": return "Отменён";
  }
}
console.log(label("shipped"));

const all: OrderStatus[] = ["pending", "paid", "shipped", "cancelled"];
console.log(all.map(label).join(", "));

function canCancel(s: OrderStatus): boolean {
  return s === "pending" || s === "paid";
}
console.log(canCancel("shipped"), canCancel("paid"));

type Line = { title: string; price: number };
type CartEvent =
  | { type: "add"; title: string; price: number }
  | { type: "remove"; title: string }
  | { type: "clear" };

function apply(cart: Line[], e: CartEvent): Line[] {
  switch (e.type) {
    case "add": return [...cart, { title: e.title, price: e.price }];
    case "remove": return cart.filter((l) => l.title !== e.title);
    case "clear": return [];
  }
}

const events: CartEvent[] = [
  { type: "add", title: "Чай", price: 180 },
  { type: "add", title: "Кофе", price: 250 },
  { type: "add", title: "Сок", price: 120 },
  { type: "remove", title: "Кофе" },
];
const cart = events.reduce(apply, [] as Line[]);
console.log(cart.map((l) => l.title).join(", "));
console.log(cart.reduce((s, l) => s + l.price, 0));
console.log(apply(cart, { type: "clear" }).length);

function describe(e: CartEvent): string {
  switch (e.type) {
    case "add": return "+ " + e.title + " (" + e.price + ")";
    case "remove": return "− " + e.title;
    case "clear": return "Корзина очищена";
    default: {
      const check: never = e;
      return check;
    }
  }
}
console.log(events.map(describe).join(" | "));

function parsePrice(input: string | number): number {
  if (typeof input === "number") return input;
  return Number(input.replace(" сом", ""));
}
console.log(parsePrice("250 сом") + parsePrice(50));

const orders: Record<number, OrderStatus> = { 1: "paid", 2: "shipped" };
function findStatus(id: number): OrderStatus | null {
  return orders[id] ?? null;
}
const s3 = findStatus(3);
console.log(s3 === null ? "Заказ не найден" : label(s3));
const s2 = findStatus(2);
console.log(s2 === null ? "Заказ не найден" : label(s2));

// ОТВЕТЫ
// 1) Литеральный тип разрешает только перечисленные значения: опечатку видно сразу и есть подсказки.
// 2) Сужение — TS после проверки понимает более точный тип. Способы: typeof, === / !==, in, Array.isArray.
// 3) never не принимает ни одно значение: если вариант забыли, в default будет ошибка — TS покажет все такие места.
