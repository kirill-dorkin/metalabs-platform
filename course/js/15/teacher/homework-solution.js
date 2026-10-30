// JavaScript #15 · Домашнее задание · Карточка товара — решение
const title = document.querySelector("#title");
title.textContent = "Наушники X1 Pro";
console.log(title.textContent);

const price = document.querySelector("#price");
const newPrice = Number(price.dataset.price);
const oldPrice = Number(price.dataset.oldPrice);
const discount = Math.round((oldPrice - newPrice) / oldPrice * 100);
console.log(discount);

const badge = document.querySelector("#badge");
badge.innerHTML = "<b>−17%</b> скидка";
console.log(badge.textContent);

price.classList.add("sale");
console.log(price.className);

const photo = document.querySelector("#photo");
photo.src = "img/x1.svg";
photo.alt = "Наушники X1 Pro";
console.log(photo.alt);

const more = document.querySelector("#more");
more.href = "specs.html";
console.log(more.getAttribute("href"));

const stock = document.querySelector("#stock");
stock.textContent = "нет на складе";
const buy = document.querySelector("#buy");
buy.disabled = Number(stock.dataset.stock) === 0;
console.log(buy.disabled);

document.querySelectorAll(".features li").forEach((li) => li.classList.add("check"));
console.log(document.querySelectorAll(".check").length);

title.style.color = "#c2531d";
console.log(title.style.color);

// ОТВЕТЫ
// 1) textContent показывает строку как текст, innerHTML разбирает теги. innerHTML опасен для текста от пользователя (XSS).
// 2) className = заменяет все классы, и карточка теряет "card" со всеми стилями.
// 3) dataset всегда возвращает строку, а для расчётов нужно число.
