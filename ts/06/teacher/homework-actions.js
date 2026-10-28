const card = (t) => [...document.querySelectorAll(".card")].find((c) => c.textContent.includes(t));
const $ = (s) => document.querySelector(s);
const send = () => $("#add").dispatchEvent(new Event("submit", { cancelable: true }));
// ── HELPERS END ──
card("Uno").querySelector("button").click();
card("Uno").querySelector("button").click();
card("Дюна").querySelector("button").click();
$("#checkout").click();
$("#filter").value = "игры"; $("#filter").dispatchEvent(new Event("change"));
$("#title").value = "Пазл"; $("#price").value = "650"; $("#category").value = "игры"; send();
$("#title").value = "Мяч"; $("#price").value = ""; send();
$("#clear").click();
