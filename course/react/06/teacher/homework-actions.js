const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
// ── STEP 6 ──
__see(".preview", "Без названия — 0 сом · нет в наличии");
// ── STEP 8 AFTER 7 ──
__count(".error", 0);
btn("Добавить").click();
// ── WAIT ──
// ── STEP 7 ──
__see(".error", "Минимум 2 символа");
__see(".error", "Цена больше 0");
// ── STEP 1 ──
type($("input"), "Лампа");
// ── WAIT ──
__value("input", "Лампа");
// ── STEP 2 ──
type($('input[type="number"]'), "900");
// ── WAIT ──
__value('input[type="number"]', "900");
// ── STEP 3 ──
type($("select"), "home");
// ── WAIT ──
__value("select", "home");
// ── STEP 5 ──
type($("textarea"), "Тёплый свет");
// ── WAIT ──
__expect(".counter", "11 / 200");
// ── STEP 4 ──
$('input[type="checkbox"]').click();
// ── WAIT ──
__count('input[type="checkbox"]:checked', 1);
// ── STEP 7 AFTER 1 2 ──
__count(".error", 0);
// ── STEP 6 AFTER 1 2 4 ──
__see(".preview", "Лампа — 900 сом · в наличии");
// ── STEP 9 AFTER 1 2 ──
btn("Добавить").click();
// ── WAIT ──
__count("li", 1);
__value("input", "");
type($("input"), "Uno");
// ── WAIT ──
type($('input[type="number"]'), "450");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
// ── STEP 10 AFTER 9 ──
__expect(".total", "Товаров: 2 · на сумму 1350 сом");
row("Лампа").querySelector("button").click();
// ── WAIT ──
__expect(".total", "Товаров: 1 · на сумму 450 сом");
