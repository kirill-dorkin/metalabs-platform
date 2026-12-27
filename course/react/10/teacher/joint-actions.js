const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 2 3 ──
__count("main", 1);
// ── STEP 1 ──
__count("input:focus", 1);
// ── STEP 2 ──
__expect(".found", "Найдено: 2000");
// ── STEP 3 ──
__count("li", 10);
// ── STEP 5 AFTER 2 ──
type($("input"), "лам");
// ── WAIT ──
__expect(".found", "Найдено: 500");
// ── STEP 4 ──
btn("Тема").click();
// ── WAIT ──
__count("main.dark", 1);
// ── STEP 5 AFTER 2 4 ──
__nolog("Фильтруем");
// ── STEP 6 7 AFTER 3 4 5 ──
__count("li", 10);
__nolog("Рендер списка");
// ── STEP 7 AFTER 3 ──
btn("Лампа 1").click();
// ── WAIT ──
__expect(".picked", "Выбран: Лампа 1");
// ── STEP 8 AFTER 5 ──
btn("Очистить").focus();
btn("Очистить").click();
// ── WAIT ──
__expect(".found", "Найдено: 2000");
__count("input:focus", 1);
