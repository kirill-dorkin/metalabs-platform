// JavaScript #13 · Домашнее задание · Склад без мутаций: решение
const stock = [
  { sku: "A1", name: "Ручка", qty: 120, price: 30 },
  { sku: "B2", name: "Тетрадь", qty: 0, price: 80 },
  { sku: "C3", name: "Пенал", qty: 15, price: 450 },
  { sku: "D4", name: "Ластик", qty: 60, price: 25 },
];

const item = stock.find((p) => p.sku === "C3");
console.log(item.name, item.qty);

console.log(stock.findIndex((p) => p.name === "Ластик"));

function priceOf(sku) {
  return stock.find((p) => p.sku === sku)?.price;
}
console.log(priceOf("B2"), priceOf("Z9"));

const soldOut = stock.some((p) => p.qty === 0);
const over25 = stock.every((p) => p.price > 25);
console.log(soldOut, over25);

const bigger = [...stock, { sku: "E5", name: "Линейка", qty: 25, price: 60 }];
console.log(bigger.at(-1).name, bigger.length, stock.length);

const pen = { ...stock[0], price: stock[0].price * 0.8 };
console.log(pen.price, stock[0].price);

function sell(sku, count) {
  return stock.map((p) =>
    p.sku === sku ? { ...p, qty: p.qty - count } : p
  );
}
const afterSale = sell("C3", 5);
console.log(afterSale[2].qty, stock[2].qty);

const report = afterSale
  .filter((p) => p.sku !== "D4")
  .map((p) => `${p.name}: ${p.qty}`)
  .join(", ");
console.log(report);

// ОТВЕТЫ
// 1) find возвращает первый подходящий элемент (или undefined), filter возвращает массив всех подходящих.
// 2) = копирует только ссылку: обе переменные указывают на один массив, изменения видны через обе.
// 3) some даёт true, если подходит хотя бы один; every даёт true, только если подходят все.

// ── БОНУС ──
function canSell(order) {
  return order.every((o) => stock.find((p) => p.sku === o.sku)?.qty >= o.count);
}
console.log(
  canSell([{ sku: "A1", count: 120 }]),
  canSell([{ sku: "A1", count: 10 }, { sku: "C3", count: 16 }]),
  canSell([{ sku: "Z9", count: 1 }])
);
