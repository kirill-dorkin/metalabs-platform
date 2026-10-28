// JavaScript #13 · Домашнее задание · Склад без мутаций — решение
const stock = [
  { sku: "A1", name: "Ручка", qty: 120, price: 30 },
  { sku: "B2", name: "Тетрадь", qty: 0, price: 80 },
  { sku: "C3", name: "Пенал", qty: 15, price: 450 },
  { sku: "D4", name: "Ластик", qty: 60, price: 25 },
];

const item = stock.find((i) => i.sku === "C3");
console.log(item.name, item.qty);

console.log(stock.find((i) => i.sku === "Z9")?.name);

console.log(stock.findIndex((i) => i.name === "Ластик"));

console.log(stock.some((i) => i.qty === 0));

console.log(stock.every((i) => i.price > 20));

const copy = [...stock];
copy.pop();
console.log(stock.length, copy.length);

const pen = { ...stock[0], price: 35 };
console.log(pen.price, stock[0].price);

const restocked = stock.map((i) => (i.qty === 0 ? { ...i, qty: 40 } : i));
console.log(restocked.every((i) => i.qty > 0), stock[1].qty);

console.log(stock.filter((i) => i.sku !== "D4").map((i) => i.name).join(", "));

const bigger = [...stock, { sku: "E5", name: "Линейка", qty: 25, price: 60 }];
console.log(bigger.length, stock.length);

// ОТВЕТЫ
// 1) find возвращает первый подходящий элемент (или undefined), filter — массив всех подходящих.
// 2) = копирует только ссылку: обе переменные смотрят на один массив, изменения видны в обеих.
// 3) some — true, если подходит хотя бы один; every — true, только если подходят все.
