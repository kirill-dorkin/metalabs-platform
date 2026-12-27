const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".products li")].find((li) => li.textContent.startsWith(t));
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const inputs = () => document.querySelectorAll("form input");
// ── HELPERS END ──
// ── STEP 1 ──
// ── WAIT 300 ──
__count(".products li", 3);
__expect(".stats", "Товаров: 3 · на сумму 3850 сом");
// ── STEP 2 ──
type(inputs()[0], "Колонка");
// ── WAIT ──
type(inputs()[1], "3200");
// ── WAIT ──
__value("form input", "Колонка");
// ── STEP 3 AFTER 1 2 ──
btn("Добавить").click();
// ── WAIT 50 ──
// ── STEP 9 AFTER 3 ──
__expect(".badge", "сохраняем: 1");
// ── WAIT 700 ──
// ── STEP 3 AFTER 1 2 ──
__expect(".stats", "Товаров: 4 · на сумму 7050 сом");
__value("form input", "");
// ── STEP 4 AFTER 2 ──
type(inputs()[0], "Ч");
// ── WAIT ──
type(inputs()[1], "100");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__expect(".error", "Название слишком короткое");
// ── STEP 5 AFTER 1 ──
press("Лампа", "−10%");
// ── WAIT 50 ──
// ── STEP 8 AFTER 5 ──
__count("li.saving", 1);
// ── WAIT 600 ──
// ── STEP 5 AFTER 1 ──
__see(".products li", "Лампа — 810 сом");
// ── STEP 6 AFTER 1 ──
press("Uno", "✕");
// ── WAIT 50 ──
__count(".products li", 0, "Uno");
// ── WAIT 700 ──
// ── STEP 7 AFTER 1 6 ──
press("Наушники", "✕");
// ── WAIT 50 ──
__count(".products li", 0, "Наушники");
// ── WAIT 700 ──
__see(".products li", "Наушники");
// ── STEP 10 AFTER 1 3 5 6 ──
// ── RELOAD ──
// ── WAIT 400 ──
__expect(".stats", "Товаров: 3 · на сумму 6510 сом");
