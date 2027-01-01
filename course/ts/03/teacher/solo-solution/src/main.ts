// TypeScript #3 · Самостоятельно · Светофор и оплата: решение
type Light = "red" | "yellow" | "green";

function action(l: Light): string {
  switch (l) {
    case "red": return "Стой";
    case "yellow": return "Жди";
    case "green": return "Иди";
  }
}
console.log(action("red"), action("yellow"), action("green"));

function next(l: Light): Light {
  if (l === "red") return "green";
  if (l === "green") return "yellow";
  return "red";
}
console.log(next("red"), next("green"), next("yellow"));

type Payment =
  | { method: "cash" }
  | { method: "card"; last4: string }
  | { method: "qr"; bank: string };

function describe(p: Payment): string {
  switch (p.method) {
    case "cash": return "Наличные";
    case "card": return "Карта *" + p.last4;
    case "qr": return "QR: " + p.bank;
  }
}
console.log(describe({ method: "cash" }));
console.log(describe({ method: "card", last4: "1234" }));
console.log(describe({ method: "qr", bank: "Мбанк" }));

type Method = "cash" | "card" | "qr";
const methods: Method[] = ["cash", "card", "qr"];
console.log(methods.join(" / "));

function finalPrice(price: number, discount: number | null): number {
  if (discount === null) return price;
  return price - discount;
}
console.log(finalPrice(200, 50), finalPrice(200, null));

function lastVisit(days: number | null): string {
  if (days === null) return "Ещё не был";
  if (days === 0) return "Был сегодня";
  return "Был " + days + " дн. назад";
}
console.log(lastVisit(null));
console.log(lastVisit(0));
console.log(lastVisit(3));
