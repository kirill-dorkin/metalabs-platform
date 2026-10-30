// JavaScript #21 · Самостоятельно · Калькулятор по модулям — решение
import { add, multiply, subtract as minus, PI } from "./math.js";
import money from "./format.js";
import * as math from "./math.js";

console.log(add(2, 3));
console.log(multiply(4, 5));
console.log(minus(10, 4));
console.log(PI);
console.log(money(99.5));
console.log(math.add(1, math.multiply(2, 3)));
console.log(Object.keys(math).join(", "));
console.log(money(multiply(3, 150)));
