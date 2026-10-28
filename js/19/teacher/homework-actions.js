const buy = (name) => [...document.querySelectorAll(".card")].find((c) => c.textContent.includes(name)).querySelector("button");
buy("Наушники").click();
buy("Наушники").click();
buy("Чехол").click();
document.querySelector("#promo").value = "SALE10";
document.querySelector("#apply").click();
const minus = (name) => [...document.querySelectorAll("#cart li")].find((li) => li.textContent.includes(name)).querySelector("button");
minus("Наушники").click();
minus("Чехол").click();
