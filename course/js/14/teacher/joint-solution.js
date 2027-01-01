// JavaScript #14 · Практика урока · Ревизия витрины: решение

// ШАГ 1
const title = document.querySelector("h1");
console.log(title.textContent);

// ШАГ 2
const count = document.querySelector("#count");
console.log(count.textContent, typeof count.textContent);

// ШАГ 3
const price = document.querySelector(".card .price");
console.log(price.textContent);

// ШАГ 4
const cards = document.querySelectorAll(".card");
console.log(cards.length);

// ШАГ 5
const names = document.querySelectorAll(".card h2");
names.forEach((n) => console.log(n.textContent));

// ШАГ 6
const prices = document.querySelectorAll(".price");
let sum = 0;
prices.forEach((p) => {
  sum += Number(p.textContent);
});
console.log(sum);

// ШАГ 7
const saleCards = document.querySelectorAll(".card.sale");
console.log(saleCards.length);
document.querySelectorAll(".sale h2").forEach((t) => console.log(t.textContent));

// ШАГ 8
const discount = document.querySelector(".discount");
console.log(discount);
if (discount === null) {
  console.log("Блока скидок нет");
} else {
  console.log(discount.textContent);
}

// БОНУС
const numbers = [...prices].map((p) => Number(p.textContent));
console.log(Math.max(...numbers));
