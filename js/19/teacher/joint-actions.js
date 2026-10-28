const btn = (cat) => document.querySelector('.filters [data-cat="' + cat + '"]');
const buy = (name) => [...document.querySelectorAll(".card")].find((c) => c.textContent.includes(name)).querySelector("button");
btn("food").click();
buy("Круассан").click();
buy("Сэндвич").click();
[...document.querySelectorAll("#cart li")].find((li) => li.textContent.includes("Круассан")).querySelector("button").click();
document.querySelector("#clear").click();
btn("all").click();
