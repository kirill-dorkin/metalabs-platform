const $ = (s) => document.querySelector(s);
const add = (text) => { $("#title").value = text; $("#form").dispatchEvent(new Event("submit", { cancelable: true })); };
const item = (text) => [...document.querySelectorAll("#list li")].find((li) => li.textContent.includes(text));
// ── HELPERS END ──
add("Купить хлеб");
add("Сделать ДЗ");
item("Купить хлеб").querySelector(".title").click();
// ── RELOAD ──
item("Сделать ДЗ").querySelector(".del").click();
$("#clear").click();
// ── RELOAD ──
