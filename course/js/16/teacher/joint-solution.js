// JavaScript #16 · Вместе · Корзина кофейни — решение
const buyButtons = document.querySelectorAll(".buy");
console.log(buyButtons.length);

const theme = document.querySelector("#theme");
theme.addEventListener("click", () => {
  document.body.classList.toggle("dark");
  console.log(document.body.classList.contains("dark"));
});

let count = 0;
let total = 0;
const countEl = document.querySelector("#count");
const totalEl = document.querySelector("#total");

buyButtons.forEach((button) => {
  button.addEventListener("click", (event) => {
    count++;
    total += Number(event.target.dataset.price);
    countEl.textContent = count;
    totalEl.textContent = total;
    console.log(event.target.dataset.name + " → " + count + " шт., " + total + " сом");
    event.target.textContent = "✓ В корзине";
    event.target.disabled = true;
  });
});

document.querySelector("#clear").addEventListener("click", () => {
  count = 0;
  total = 0;
  countEl.textContent = count;
  totalEl.textContent = total;
  buyButtons.forEach((b) => {
    b.textContent = "Купить";
    b.disabled = false;
  });
  console.log("Корзина пуста");
});

document.querySelectorAll(".card").forEach((card) => {
  card.addEventListener("mouseenter", () => card.classList.add("hover"));
  card.addEventListener("mouseleave", () => card.classList.remove("hover"));
});

const promo = document.querySelector("#promo");
promo.addEventListener("input", () => {
  if (promo.value === "COFFEE") {
    console.log("Промокод принят");
  }
});
promo.addEventListener("keydown", (event) => {
  if (event.key === "Enter") {
    console.log("Применяем: " + promo.value);
  }
});
