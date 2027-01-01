// JavaScript #15 · Домашнее задание · Карточка товара: решение
const title = document.querySelector("#title");
title.textContent = "Наушники X1 Pro";
console.log(title.textContent);

const price = document.querySelector("#price");
const now = Number(price.dataset.price);
const old = Number(price.dataset.oldPrice);
const discount = Math.round((old - now) / old * 100);
console.log(discount);

const badge = document.querySelector("#badge");
badge.innerHTML = "Скидка <b>" + discount + "%</b>";
console.log(badge.textContent);

price.classList.remove("plain");
if (discount >= 20) {
  price.classList.add("hot");
} else {
  price.classList.add("sale");
}
console.log(price.className);

const photo = document.querySelector("#photo");
photo.src = "img/x1.svg";
photo.alt = title.textContent;
console.log(photo.alt);

document.querySelectorAll(".color").forEach((button) => {
  button.disabled = Number(button.dataset.count) === 0;
  console.log(button.textContent, button.disabled);
});

const bar = document.querySelector("#bar");
const left = Number(bar.dataset.left);
const all = Number(bar.dataset.all);
bar.style.width = left / all * 100 + "%";
console.log(bar.style.width);

const total = document.querySelector("#total");
const buy = document.querySelector("#buy");
function showTotal(count) {
  total.textContent = "Сумма: " + now * count + " сом";
  buy.disabled = count > left;
  console.log(total.textContent, buy.disabled);
}
showTotal(13);
showTotal(12);
showTotal(2);

// ОТВЕТЫ
// 1) textContent показывает строку как текст, innerHTML разбирает теги. innerHTML опасен для текста от пользователя (XSS).
// 2) className = заменяет все классы: цена потеряла бы класс price, а с ним крупный жирный шрифт и «сом».
// 3) dataset всегда возвращает строку, а для расчётов и сравнения === нужно число.

// БОНУС
document.querySelectorAll(".features li").forEach((item) => item.classList.add("check"));
console.log(document.querySelectorAll(".check").length);

const more = document.querySelector("#more");
more.href = "#features";
console.log(more.getAttribute("href"));

const likeButton = document.querySelector("#like");
function toggleLike() {
  likeButton.classList.toggle("on");
  likeButton.textContent = likeButton.classList.contains("on") ? "В избранном" : "В избранное";
  console.log(likeButton.textContent);
}
toggleLike();
toggleLike();
