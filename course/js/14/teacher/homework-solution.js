// JavaScript #14 · Домашнее задание · Отчёт по меню кафе: решение

const title = document.querySelector("h1");
console.log(title.textContent);

const special = document.querySelector("#special");
console.log("Сегодня советуем: " + special.textContent);

const delivery = document.querySelector("#delivery");
if (delivery === null) {
  console.log("Доставки нет");
}

const dishes = document.querySelectorAll(".dish");
console.log(dishes.length);

const names = document.querySelectorAll(".dish .name");
names.forEach((name, i) => {
  console.log(i + 1 + ". " + name.textContent);
});

const prices = document.querySelectorAll(".dish .price");
let sum = 0;
prices.forEach((price) => {
  sum += Number(price.textContent);
});
console.log(sum);
console.log(Math.round(sum / prices.length));

const veg = document.querySelectorAll(".dish.veg .name");
const vegNames = [...veg].map((name) => name.textContent);
console.log(vegNames.join(", "));

const numbers = [...prices].map((price) => Number(price.textContent));
console.log(numbers.filter((n) => n <= 260).length);

function getText(selector) {
  const el = document.querySelector(selector);
  if (el === null) {
    return "не указано";
  }
  return el.textContent;
}
console.log("Часы работы: " + getText("#hours"));
console.log("Телефон: " + getText("#phone"));

// ОТВЕТЫ
// 1) querySelector(".nope") вернёт null, querySelectorAll(".nope") вернёт пустой список (length 0).
// 2) Сумма склеится в строку "0320290180…": textContent это строка, а += со строкой склеивает.
// 3) Мы читаем свойство у null: элемент не найден. Проверить селектор (точка, решётка, опечатка) и defer.

// ── БОНУС ──
const min = Math.min(...numbers);
console.log(min);
numbers.forEach((n, i) => {
  if (n === min) {
    console.log(names[i].textContent);
  }
});
