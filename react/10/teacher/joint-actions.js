const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
__count("input:focus", 1);
__expect(".found", "Найдено: 2000");
type($("input"), "лам");
// ── WAIT ──
__expect(".found", "Найдено: 500");
btn("Тема").click();
// ── WAIT ──
__count("main.dark", 1);
btn("Лампа 1").click();
// ── WAIT ──
__expect(".picked", "Выбран: Лампа 1");
btn("Очистить").focus();
btn("Очистить").click();
// ── WAIT ──
__expect(".found", "Найдено: 2000");
__count("input:focus", 1);
