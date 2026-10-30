// JavaScript #15 · Вместе · Распродажа — решение
const title = document.querySelector("h1");
title.textContent = "Распродажа «Утро»";
console.log(title.textContent);

const count = document.querySelector("#count");
count.textContent = 2;
console.log(count.textContent, typeof count.textContent);

const cards = document.querySelectorAll(".card");
cards[1].classList.add("hit");
console.log(cards[1].className);

const firstSale = document.querySelector(".card.sale");
firstSale.classList.remove("sale");
console.log(firstSale.className, document.querySelectorAll(".sale").length);

const result = cards[3].classList.toggle("sold");
console.log(result, cards[3].className);

const btn = cards[3].querySelector("button");
btn.textContent = "Нет в наличии";
btn.disabled = true;
console.log(btn.disabled);

cards.forEach((card) => {
  const newPrice = Number(card.dataset.price) * 0.8;
  card.querySelector(".price").textContent = newPrice;
  console.log(newPrice);
});

const banner = document.querySelector("#banner");
banner.innerHTML = "<b>−20%</b> на всё до воскресенья";
console.log(banner.textContent);

title.style.color = "tomato";
console.log(title.style.color);
