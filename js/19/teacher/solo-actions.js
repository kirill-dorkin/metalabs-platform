document.querySelector('.filters [data-genre="comedy"]').click();
const add = (t) => [...document.querySelectorAll(".card")].find((c) => c.textContent.includes(t)).querySelector("button");
add("Маска").click();
add("Маска").click();
document.querySelector("#watch li button").click();
