// Действия из ТЗ — для автоматической проверки
document.querySelector("#theme").click();
document.querySelectorAll(".buy")[0].click();
document.querySelectorAll(".buy")[1].click();
document.querySelector("#clear").click();
const p = document.querySelector("#promo");
p.value = "COFFEE";
p.dispatchEvent(new Event("input"));
p.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter" }));
