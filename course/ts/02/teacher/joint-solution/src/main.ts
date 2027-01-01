// TypeScript #2 · Практика урока · Типы интернет-магазина — решение
import type { Category, Product, CartItem } from "./types";

const games: Category = { id: 1, name: "Игры" };
console.log(games.name);

const uno: Product = { id: 1, title: "Uno", price: 450, category: games };
console.log(uno.title, uno.price);

console.log(uno.inStock ?? "нет данных");

console.log(uno.id);

const chess: Product = { id: 2, title: "Шахматы", price: 1800, category: games, inStock: true };
const puzzle: Product = { id: 3, title: "Пазл", price: 650, category: games, inStock: false };
const catalog: Product[] = [uno, chess, puzzle];
console.log(catalog.filter((p) => p.inStock === true).map((p) => p.title).join(", "));

console.log(catalog.map((p) => p.title.toUpperCase()).join(", "));

const cart: CartItem[] = [
  { product: uno, qty: 2 },
  { product: chess, qty: 1 },
];
console.log(cart.reduce((sum, item) => sum + item.product.price * item.qty, 0));

const stock: Record<string, number> = { uno: 12, chess: 0 };
console.log(stock["uno"]);
