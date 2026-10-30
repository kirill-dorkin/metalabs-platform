const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
__count(".error", 0);
__expect(".preview", "Без названия — 0 сом · нет в наличии");
btn("Добавить").click();
// ── WAIT ──
__count(".error", 2);
type($("input"), "Лампа");
type($('input[type="number"]'), "900");
type($("select"), "home");
type($("textarea"), "Тёплый свет");
// ── WAIT ──
$('input[type="checkbox"]').click();
// ── WAIT ──
__count(".error", 0);
__expect(".counter", "11 / 200");
__expect(".preview", "Лампа — 900 сом · в наличии");
btn("Добавить").click();
// ── WAIT ──
__count("li", 1);
__expect(".preview", "Без названия — 0 сом · нет в наличии");
type($("input"), "Uno");
type($('input[type="number"]'), "450");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__expect(".total", "Товаров: 2 · на сумму 1350 сом");
row("Лампа").querySelector("button").click();
// ── WAIT ──
__expect(".total", "Товаров: 1 · на сумму 450 сом");
