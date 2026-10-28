// TypeScript #1 · Домашнее задание · Типы для карточки товара — решение
import { product, getCardText, shout } from "./product";

const title: string = "Наушники";
const price: number = 2500;
const inStock: boolean = true;
console.log(title, price, inStock);

const tags: string[] = ["звук", "bluetooth"];
console.log(tags.join(", "));

let discount: number = 0;
discount = 10;
console.log(discount);

function finalPrice(price: number, discount: number): number {
  return price - (price * discount) / 100;
}
console.log(finalPrice(price, discount));

function formatPrice(n: number): string {
  return n + " сом";
}
console.log(formatPrice(finalPrice(price, discount)));

function delivery(city = "Бишкек"): string {
  return "Доставка: " + city;
}
console.log(delivery());
console.log(delivery("Ош"));

function label(title: string, badge?: string): string {
  return badge ? title + " — " + badge : title;
}
console.log(label(title));
console.log(label(title, "хит"));

console.log(getCardText(product));
console.log(shout(product));

const raw: unknown = JSON.parse("5");
if (typeof raw === "number") {
  console.log(raw * 2);
}

// ОТВЕТЫ
// 1) TS находит ошибки до запуска — опечатки, не тот тип, undefined — а не у пользователя.
// 2) Пишем у параметров функций и там, где значение появится позже; из присвоенного значения TS выведет сам.
// 3) any выключает проверки, а unknown требует сначала проверить тип (typeof) — ошибку не пропустить.
