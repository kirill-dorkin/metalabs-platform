const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".products li")].find((li) => li.textContent.startsWith(t));
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const inputs = () => document.querySelectorAll("form input");
// ── HELPERS END ──
// ── WAIT 300 ──
__count(".products li", 3);
__expect(".stats", "Товаров: 3 · на сумму 3850 сом");
type(inputs()[0], "Колонка");
type(inputs()[1], "3200");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 50 ──
__expect(".badge", "сохраняем: 1");
// ── WAIT 700 ──
__expect(".stats", "Товаров: 4 · на сумму 7050 сом");
type(inputs()[0], "Ч");
type(inputs()[1], "100");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__expect(".error", "Название слишком короткое");
press("Лампа", "−10%");
// ── WAIT 50 ──
__count("li.saving", 1);
// ── WAIT 600 ──
__expect(".products li:nth-child(2) span", "Лампа — 810 сом");
press("Uno", "✕");
// ── WAIT 700 ──
__count(".products li", 3);
press("Наушники", "✕");
// ── WAIT 50 ──
__count(".products li", 2);
// ── WAIT 700 ──
__count(".products li", 3);
// ── RELOAD ──
// ── WAIT 400 ──
__expect(".stats", "Товаров: 3 · на сумму 6510 сом");
