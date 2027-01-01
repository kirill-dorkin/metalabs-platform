// JavaScript #2 · Домашнее задание · Чек в кафе: решение
const cafe = "Утро";
let isPaid = false;
console.log(cafe, isPaid);

const coffeeText = "180";
const cakeText = "120";
console.log(typeof coffeeText, typeof cakeText, typeof isPaid);

console.log(coffeeText + cakeText);

const coffee = Number(coffeeText);
const cake = Number(cakeText);
console.log(coffee + cake);

const total = coffee * 2 + cake;
console.log(total);

const comment = "";
console.log(Boolean(comment), Boolean(cafe));

console.log("<p>" + cafe + ": " + total + " сом</p>");

// ОТВЕТЫ
// 1) Обе цены в кавычках, это строки, а плюс строки склеивает: получается "180120".
// 2) NaN, «не число»: Number превращает строку, только если в ней одно число, а тут есть ещё « сом».
// 3) "" это пустая строка, она даёт false. В "0" есть символ, строка не пустая, поэтому true.

// ── БОНУС ──
console.log(Number("50 сом"));
const tip = Number("50");
const totalWithTip = total + tip;
console.log("С чаевыми: " + totalWithTip + " сом");
