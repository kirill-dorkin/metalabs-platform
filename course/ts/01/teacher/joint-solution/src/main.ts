// TypeScript #1 · Практика урока · Корзина находит свои ошибки: решение
import { products, getTotal, productTitle } from "./cart";

let price: number = 250;
console.log(price);

let title = "Чай";
console.log(typeof title);

console.log(price * 2);

function formatPrice(price: number): string {
  return price + " сом";
}
console.log(formatPrice(180));

console.log(getTotal(products));
console.log(productTitle(2));
console.log(productTitle(9));

const data: unknown = JSON.parse('{"title":"Uno"}');
if (typeof data === "object" && data !== null && "title" in data) {
  console.log(data.title);
}
