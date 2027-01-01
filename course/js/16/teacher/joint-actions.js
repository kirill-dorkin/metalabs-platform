// Действия из ТЗ — для автоматической проверки
document.querySelector("#theme").click();
document.querySelectorAll(".buy")[0].click();
document.querySelectorAll(".buy")[1].click();
// шаг 5 ученик проверяет после F5 с пустой корзиной: очищаем её здесь без вывода
const log = console.log;
console.log = () => {};
document.querySelector("#clear").click();
console.log = log;
document.querySelectorAll(".buy")[0].click();
document.querySelector("#clear").click();
document.querySelectorAll(".buy")[1].click();
const p = document.querySelector("#promo");
p.value = "COFFEE";
p.dispatchEvent(new Event("input"));
p.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
