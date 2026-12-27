const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 1 ──
__count("input:focus", 1);
// ── STEP 3 ──
__expect(".found", "Найдено: 5000");
// ── STEP 2 ──
type($("input"), "л");
// ── WAIT 50 ──
type($("input"), "ла");
// ── WAIT 50 ──
type($("input"), "лам");
// ── WAIT 450 ──
__nolog("Ищем: л");
__nolog("Ищем: ла");
// ── STEP 3 AFTER 2 ──
__expect(".found", "Найдено: 1250");
// ── STEP 4 ──
__count("li", 20);
btn("Показать ещё").click();
// ── WAIT ──
__count("li", 40);
// ── STEP 5 ──
__see("li span", "Лампа");
__see("li .star", "☆");
// ── STEP 6 7 AFTER 5 ──
document.querySelectorAll("li .star")[0].click();
// ── WAIT ──
document.querySelectorAll("li .star")[1].click();
// ── WAIT ──
// ── STEP 6 AFTER 5 ──
__expect(".fav", "★ 2");
// ── STEP 8 AFTER 1 ──
$("input").blur();
// ── WAIT ──
document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "/", bubbles: true }));
// ── WAIT ──
__count("input:focus", 1);
// ── STEP 9 AFTER 2 3 ──
$("input").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
// ── WAIT ──
__expect(".found", "Найдено: 5000");
__value("input", "");
// ── STEP 10 AFTER 2 ──
type($("input"), "zzz");
// ── WAIT 450 ──
__expect(".empty", "Ничего не найдено");
