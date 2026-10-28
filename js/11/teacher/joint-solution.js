// JavaScript #11 · Вместе · Напиток в меню — решение
const coffee = { name: "Латте", price: 250, size: "M", inStock: true };
console.log(coffee.name, coffee.price);

const key = "size";
console.log(coffee[key]);

coffee.price = 270;
coffee.sugar = false;
console.log(coffee.price, coffee.sugar);

delete coffee.size;
console.log(coffee.size, "size" in coffee);

console.log(Object.keys(coffee).join(", "));

coffee.extras = { syrup: "карамель", milk: "овсяное" };
console.log(coffee.extras.milk, coffee.discount?.percent);

const menu = [
  { name: "Чай", price: 180 },
  { name: "Кофе", price: 250 },
  { name: "Какао", price: 220 },
];
let total = 0;
for (const item of menu) {
  total += item.price;
}
console.log(total);

for (const item of menu) {
  console.log(item.name + " — " + item.price + " сом");
}
