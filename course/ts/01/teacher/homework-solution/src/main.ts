// TypeScript #1 · Домашнее задание · Типы для карточки товара: решение
import { ratings, getRating } from "./product";

// Шаг 1
const title: string = "Наушники";
const price: number = 2500;
const inStock: boolean = true;
console.log(title, price, inStock);

// Шаг 2
const tags: string[] = ["звук", "bluetooth"];
console.log(tags.join(", "));

// Шаг 3
function finalPrice(price: number, discount: number): number {
  return price - (price * discount) / 100;
}
console.log(finalPrice(price, 10));
console.log(finalPrice(900, 0));

// Шаг 4
const inputPrice = "4000";
function addDelivery(price: number, delivery: number): number {
  return price + delivery;
}
console.log(addDelivery(Number(inputPrice), 200));

// Шаг 5
function priceText(price: number, currency = "сом"): string {
  return price + " " + currency;
}
console.log(priceText(2250));
console.log(priceText(25, "USD"));

// Шаг 6
console.log(getRating(ratings));

// Шаг 7
function readTitle(text: string): string {
  const data: unknown = JSON.parse(text);
  if (typeof data === "string") {
    return data.toUpperCase();
  }
  return "без названия";
}
console.log(readTitle('"Колонка"'));
console.log(readTitle("404"));

// БОНУС
function pickupText(title: string, city?: string): string {
  return title + (city ? ", самовывоз из города " + city : ", доставка на дом");
}
console.log(pickupText(title));
console.log(pickupText(title, "Ош"));

function stockText(inStock: boolean): string {
  return inStock ? "в наличии" : "нет в наличии";
}
console.log(stockText(inStock));
console.log(stockText(false));

function cheapest(prices: number[]): number {
  return Math.min(...prices);
}
console.log(cheapest([2500, 900, 1800]));

console.log(pickupText(title, "Ош") + ": " + priceText(finalPrice(price, 10)));

// ОТВЕТЫ
// 1) TypeScript находит ошибки до запуска: опечатки, не тот тип, undefined. Их видите вы, а не покупатель.
// 2) Пишем у параметров функций и там, где значение появится позже. Из присвоенного значения TypeScript выведет тип сам.
// 3) any выключает проверку, а unknown требует сначала проверить тип (typeof), и ошибку не пропустить.
