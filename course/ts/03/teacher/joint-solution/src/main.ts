// TypeScript #3 · Практика урока · Роли и доставка: решение
let id: string | number = 42;
console.log(typeof id);
id = "A-42";
console.log(id);

type Role = "guest" | "client" | "courier" | "admin";
let role: Role = "client";
console.log(role);

function roleLabel(r: Role): string {
  switch (r) {
    case "guest": return "Гость";
    case "client": return "Покупатель";
    case "courier": return "Курьер";
    case "admin": return "Администратор";
    default:
      const check: never = r;
      return check;
  }
}
console.log(roleLabel("guest"), roleLabel("client"), roleLabel("courier"), roleLabel("admin"));

function formatId(id: string | number): string {
  if (typeof id === "number") return "#" + id;
  return id.toUpperCase();
}
console.log(formatId(42));
console.log(formatId("a-7"));

type Delivery =
  | { status: "cooking" }
  | { status: "onway"; minutes: number }
  | { status: "delivered"; items: string[] };

function track(d: Delivery): string {
  if (d.status === "cooking") return "Готовим";
  if (d.status === "onway") return "Курьер будет через " + d.minutes + " мин";
  if (d.items.length === 0) return "Пусто";
  return d.items.join(", ");
}
console.log(track({ status: "cooking" }));
console.log(track({ status: "onway", minutes: 15 }));
console.log(track({ status: "delivered", items: ["Чай", "Кофе"] }));
console.log(track({ status: "delivered", items: [] }));

function count(items: string | string[]): number {
  return Array.isArray(items) ? items.length : 1;
}
console.log(count("Чай"), count(["Чай", "Кофе"]));
