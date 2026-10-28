// JavaScript #14 · Домашнее задание · Отчёт по меню кафе — решение

console.log(document.querySelector("h1").textContent);
console.log(document.querySelector("#special").textContent);

const dishes = document.querySelectorAll(".dish");
console.log(dishes.length);

document.querySelectorAll(".dish .name").forEach((n) => console.log(n.textContent));

const prices = document.querySelectorAll(".price");
let sum = 0;
prices.forEach((p) => {
  sum += Number(p.textContent);
});
console.log(sum);

console.log(Math.round(sum / dishes.length));

const veg = document.querySelectorAll(".dish.veg");
console.log(veg.length);
document.querySelectorAll(".veg .name").forEach((n) => console.log(n.textContent));

const numbers = [...prices].map((p) => Number(p.textContent));
console.log(Math.min(...numbers));

const delivery = document.querySelector("#delivery");
if (delivery === null) {
  console.log("Доставки нет");
}

// ОТВЕТЫ
// 1) querySelector(".nope") → null, querySelectorAll(".nope") → пустой NodeList (length 0).
// 2) textContent — строка, += со строкой склеивает: "0320290…".
// 3) Мы читаем свойство у null — элемент не найден. Проверить селектор (точка, решётка, опечатка) и defer.
