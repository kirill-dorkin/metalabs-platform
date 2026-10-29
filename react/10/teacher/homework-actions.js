const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
__count("input:focus", 1);
__expect(".found", "Найдено: 5000");
type($("input"), "л");
// ── WAIT 50 ──
type($("input"), "ла");
// ── WAIT 50 ──
type($("input"), "лам");
// ── WAIT 450 ──
__expect(".found", "Найдено: 1250");
__count("li", 20);
btn("Показать ещё").click();
// ── WAIT ──
__count("li", 40);
document.querySelectorAll("li button")[0].click();
// ── WAIT ──
document.querySelectorAll("li button")[1].click();
// ── WAIT ──
__expect(".fav", "★ 2");
$("input").blur();
// ── WAIT ──
__count("input:focus", 0);
window.dispatchEvent(new KeyboardEvent("keydown", { key: "/", bubbles: true }));
// ── WAIT ──
__count("input:focus", 1);
$("input").dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
// ── WAIT ──
__expect(".found", "Найдено: 5000");
type($("input"), "zzz");
// ── WAIT 450 ──
__expect(".empty", "Ничего не найдено");
