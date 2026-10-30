// JavaScript #12 · Самостоятельно · Магазин игрушек — решение
const products = [
  { title: "Мяч", price: 500, stock: 3 },
  { title: "Кукла", price: 1200, stock: 0 },
  { title: "Пазл", price: 800, stock: 5 },
  { title: "Машинка", price: 650, stock: 2 },
];

products.forEach((p) => console.log(p.title + ": " + p.stock + " шт."));

console.log(products.map((p) => p.title).join(", "));

console.log(products.filter((p) => p.stock > 0).length);

console.log(products.map((p) => p.price * 0.8).join(", "));

console.log(products.filter((p) => p.price < 1000).map((p) => p.title).join(", "));

console.log(products.reduce((sum, p) => sum + p.stock, 0));

console.log(products.reduce((sum, p) => sum + p.price * p.stock, 0));

const showcase = products
  .filter((p) => p.stock > 0)
  .map((p) => p.title.toUpperCase())
  .join(" | ");
console.log(showcase);
