// TypeScript #3 · Самостоятельно · Светофор и оплата — решение
type Light = "red" | "yellow" | "green";

function action(l: Light): string {
  switch (l) {
    case "red": return "Стой";
    case "yellow": return "Жди";
    case "green": return "Иди";
  }
}
console.log(action("green"));

function next(l: Light): Light {
  if (l === "red") return "green";
  if (l === "green") return "yellow";
  return "red";
}
console.log(next("red"));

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

const methods: Payment["method"][] = ["cash", "card", "qr"];
console.log(methods.join(" / "));

function toNumber(v: string | number): number {
  return typeof v === "string" ? Number(v) : v;
}
console.log(toNumber("15") + toNumber(5));

function greet(name: string | null): string {
  return name === null ? "Привет, гость!" : "Привет, " + name + "!";
}
console.log(greet(null));
