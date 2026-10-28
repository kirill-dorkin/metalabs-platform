// JavaScript #16 · Домашнее задание · Счётчик и избранное — решение
let count = 0;
const value = document.querySelector("#value");
const plus = document.querySelector("#plus");
const minus = document.querySelector("#minus");

plus.addEventListener("click", () => {
  if (count < 10) {
    count++;
  } else {
    console.log("Максимум");
  }
  if (count >= 8) {
    value.classList.add("hot");
  }
  value.textContent = count;
  console.log(count);
});

minus.addEventListener("click", () => {
  if (count > 0) {
    count--;
    value.textContent = count;
    console.log(count);
  } else {
    console.log("Меньше нуля нельзя");
  }
});

document.querySelector("#reset").addEventListener("click", () => {
  count = 0;
  value.textContent = count;
  console.log("Сброшено");
});

const favCount = document.querySelector("#favCount");
document.querySelectorAll(".fav").forEach((btn) => {
  btn.addEventListener("click", (event) => {
    const active = event.target.classList.toggle("active");
    event.target.textContent = active ? "★" : "☆";
    favCount.textContent = document.querySelectorAll(".fav.active").length;
    console.log(event.target.dataset.name + " " + event.target.textContent);
  });
});

document.querySelector("#showFav").addEventListener("click", () => {
  document.querySelector("#list").classList.toggle("only-fav");
  console.log("Избранное: " + document.querySelectorAll(".fav.active").length);
});

document.addEventListener("keydown", (event) => {
  if (event.key === "+") plus.click();
  if (event.key === "-") minus.click();
});

// ОТВЕТЫ
// 1) Внутри обработчика переменная создаётся заново при каждом клике и всегда равна 0. Снаружи — помнит значение.
// 2) fn — передаём функцию, браузер вызовет её при клике. fn() — вызываем сразу при загрузке, слушателю достаётся результат (undefined).
// 3) event.target — та кнопка, на которую нажали. Один обработчик работает для всех кнопок.
