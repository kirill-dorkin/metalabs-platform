// JavaScript #21 · Домашнее задание · Каталог по файлам: решение
import { products, categories } from "./products.js";
import { byCategory, upTo, search } from "./filters.js";
import formatPrice from "./format.js";
import { addToCart, total as cartTotal, removeFromCart } from "./cart.js";
import * as basket from "./cart.js";

// ШАГ 1
console.log(products.length);
console.log(categories.join(", "));

// ШАГ 2
console.log(byCategory(products, "игры").map((p) => p.title).join(", "));

// ШАГ 3
console.log(upTo(products, 650).map((p) => p.title).join(", "));

// ШАГ 4
console.log(formatPrice(products[1].price));
console.log(formatPrice(0));

// ШАГ 5
const empty = [];
const cart = addToCart(addToCart(empty, products[0]), products[2]);
console.log(cart.length, empty.length);

// ШАГ 6
const total = cartTotal(cart);
console.log(formatPrice(total));
console.log(cartTotal(empty));

// ШАГ 7
const smaller = removeFromCart(cart, 1);
console.log(smaller.map((p) => p.title).join(", "));
console.log(cart.length);

// ШАГ 8
const order = basket.addToCart(smaller, products[1]);
console.log(formatPrice(basket.total(order)));

// ШАГ 9
categories.forEach((category) => {
  const list = byCategory(products, category);
  console.log(`${category}: ${list.length} шт. на ${formatPrice(cartTotal(list))}`);
});

// ── БОНУС ──
console.log(search(products, "ПО").map((p) => p.title).join(", "));
console.log(search(products, "чай").length);

// ОТВЕТЫ
// 1) Именованных сколько угодно, берут их в { } с тем же именем. Default один на файл, берут без скобок и под любым именем.
// 2) Модули грузятся только с адреса http. С file:// браузер их блокирует (CORS), поэтому нужен Live Server.
// 3) "./" значит «файл рядом», без него браузер ищет библиотеку. ".js" браузер сам не допишет.
