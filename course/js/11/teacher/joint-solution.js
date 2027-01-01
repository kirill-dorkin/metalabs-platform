// JavaScript #11 · Практика урока · Заказ пиццы: решение
const pizza = { name: "Пепперони", price: 590, size: 30, inStock: true };
console.log(pizza.name, pizza.size);

const key = "price";
console.log(pizza[key]);

pizza.price += 40;
pizza.spicy = true;
console.log(pizza.price, pizza.spicy);

delete pizza.size;
console.log(pizza.size, "size" in pizza);

console.log(Object.keys(pizza).join(", "));

pizza.dough = { type: "тонкое", grams: 300 };
console.log(pizza.dough.type, pizza.gift?.name);

const order = [
  { name: "Маргарита", price: 450, count: 2 },
  { name: "Грибная", price: 520, count: 1 },
  { name: "Морс", price: 120, count: 3 },
];
let total = 0;
for (const item of order) {
  total += item.price * item.count;
}
console.log(total);

for (const item of order) {
  const sum = item.price * item.count;
  console.log(item.name + ": " + item.count + " шт., " + sum + " сом");
}
