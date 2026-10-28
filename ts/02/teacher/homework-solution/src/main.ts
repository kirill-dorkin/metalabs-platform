// TypeScript #2 · Домашнее задание · Типы интернет-магазина — решение
import type { Admin, Category, Order, Product, ProductId, User } from "./types";

const electronics: Category = { id: 1, name: "Электроника" };
const home: Category = { id: 2, name: "Дом" };
console.log(electronics.name);

const products: Product[] = [
  { id: 1, title: "Наушники", price: 2500, category: electronics, tags: ["звук"], discount: 10 },
  { id: 2, title: "Чайник", price: 1800, category: home, tags: ["кухня"] },
  { id: 3, title: "Колонка", price: 3200, category: electronics, tags: ["звук", "bluetooth"], discount: 20 },
  { id: 4, title: "Лампа", price: 900, category: home, tags: ["свет"] },
];
console.log(products.length);
console.log(products.map((p) => p.title).join(", "));
console.log(products.filter((p) => p.category.name === "Электроника").length);

function finalPrice(p: Product): number {
  return p.price - (p.price * (p.discount ?? 0)) / 100;
}
console.log(finalPrice(products[0]), finalPrice(products[2]));

const user: User = { id: 1, name: "Эмир", email: "emir@mail.kg" };
console.log(user.name, user.phone ?? "без телефона");

const order: Order = {
  id: 1,
  user,
  items: [
    { product: products[0], qty: 2 },
    { product: products[3], qty: 1 },
  ],
  status: "new",
};
console.log(order.items.reduce((sum, i) => sum + finalPrice(i.product) * i.qty, 0));

const stock: Record<ProductId, number> = { 1: 5, 2: 0, 3: 2, 4: 10 };
function writeOff(stock: Record<ProductId, number>, id: ProductId, qty: number): Record<ProductId, number> {
  return { ...stock, [id]: Math.max(0, (stock[id] ?? 0) - qty) };
}
const after = writeOff(stock, 3, 5);
console.log(after[3], stock[3]);

const admin: Admin = { id: 2, name: "Айгуль", email: "aigul@mail.kg", role: "Управляющий" };
console.log(admin.name + ": " + admin.role);

console.log(order.items.map((i) => i.product.title + " × " + i.qty).join(", "));

// ОТВЕТЫ
// 1) phone?: string — поле может отсутствовать (тип string | undefined); phone: string — обязательно.
// 2) readonly запрещает менять поле в TS-коде; после компиляции в JS защиты нет — это проверка редактора.
// 3) interface — когда поля известны заранее; Record — словарь с любыми ключами одного типа (остатки, оценки).
