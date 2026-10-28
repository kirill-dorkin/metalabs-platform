// JavaScript #21 · Вместе · Кофейня по файлам — решение
import { menu, CURRENCY } from "./data.js";
import { formatPrice, total } from "./utils.js";
import greet from "./greet.js";
import { total as sumPrices } from "./utils.js";
import * as utils from "./utils.js";

console.log(menu.length);
console.log(formatPrice(250));
console.log(total(menu));
console.log(menu.map((item) => item.name + " — " + formatPrice(item.price)).join(" | "));
console.log(greet("Айдай"));
console.log(sumPrices([{ price: 100 }, { price: 50 }]));
console.log(Object.keys(utils).join(", "));
console.log("Валюта: " + CURRENCY);
