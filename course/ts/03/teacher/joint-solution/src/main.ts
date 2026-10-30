// TypeScript #3 · Вместе · Статусы и загрузка — решение
let id: string | number = 42;
console.log(typeof id);
id = "A-42";
console.log(id);

type OrderStatus = "new" | "paid" | "shipped" | "delivered";
let status: OrderStatus = "new";
console.log(status);

function statusLabel(s: OrderStatus): string {
  switch (s) {
    case "new": return "Новый";
    case "paid": return "Оплачен";
    case "shipped": return "Отправлен";
    case "delivered": return "Доставлен";
  }
}
console.log(statusLabel("paid"));

function formatId(id: string | number): string {
  if (typeof id === "number") return "#" + id;
  return id.toUpperCase();
}
console.log(formatId(42));
console.log(formatId("a-7"));

function count(items: string | string[]): number {
  return Array.isArray(items) ? items.length : 1;
}
console.log(count("Чай"), count(["Чай", "Кофе"]));

type LoadState =
  | { status: "loading" }
  | { status: "success"; data: string[] }
  | { status: "error"; message: string };

function render(state: LoadState): string {
  if (state.status === "loading") return "Загрузка…";
  if (state.status === "error") return "Ошибка: " + state.message;
  if (state.data.length === 0) return "Пусто";
  return state.data.join(", ");
}
console.log(render({ status: "loading" }));
console.log(render({ status: "success", data: ["Чай", "Кофе"] }));
console.log(render({ status: "error", message: "Нет сети" }));
console.log(render({ status: "success", data: [] }));
