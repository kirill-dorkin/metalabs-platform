// JavaScript #21 · Домашнее задание · Каталог по файлам — решение
import { products, categories } from "./products.js";
import { byCategory, cheaperThan } from "./filters.js";
import formatPrice from "./format.js";
import { addToCart, cartTotal, cartTotal as getTotal } from "./cart.js";
import * as filters from "./filters.js";

console.log(products.length);
console.log(byCategory(products, "игры").map((p) => p.title).join(", "));
console.log(cheaperThan(products, 1000).map((p) => p.title).join(", "));
console.log(formatPrice(1500));

let cart = [];
cart = addToCart(cart, products[0]);
cart = addToCart(cart, products[2]);
console.log(cart.length);
console.log(cartTotal(cart));
console.log(formatPrice(cartTotal(cart)));
console.log(Object.keys(filters).join(", "));
console.log(categories.map((c) => c + ": " + byCategory(products, c).length).join(", "));
console.log(getTotal([]));

// ОТВЕТЫ
// 1) Именованных сколько угодно, импорт в { } с тем же именем. Default — один на файл, импорт без скобок под любым именем.
// 2) Модули грузятся только по http — с file:// браузер блокирует их (CORS). Нужен Live Server.
// 3) "./" — свой файл из этой папки, а не пакет; ".js" — браузер не угадывает расширение.
