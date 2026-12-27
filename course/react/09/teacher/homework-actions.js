const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const item = (list, t) => [...document.querySelectorAll(list + " li")].find((li) => li.textContent.startsWith(t));
const add = (t) => item(".catalog", t).querySelector("button").click();
const cartBtn = (t, label) => [...item(".cart", t).querySelectorAll("button")].find((b) => b.textContent === label).click();
// ── HELPERS END ──
// ── STEP 4 ──
__expect(".badge", "🛒 0");
// ── STEP 6 ──
__expect(".empty", "Корзина пуста");
// ── STEP 3 ──
add("Наушники");
// ── WAIT ──
// ── STEP 4 AFTER 3 ──
__expect(".badge", "🛒 1");
// ── STEP 5 AFTER 3 ──
add("Наушники");
// ── WAIT ──
add("Лампа");
// ── WAIT ──
__see("header", "🛒 3");
// ── STEP 6 AFTER 3 5 ──
__see(".cart li", "Наушники × 2");
__expect(".total", "Итого: 5900 сом");
// ── STEP 7 AFTER 5 6 ──
cartBtn("Лампа", "−");
// ── WAIT ──
__count(".cart li", 1);
// ── STEP 8 AFTER 6 7 ──
add("Колонка");
// ── WAIT ──
cartBtn("Колонка", "✕");
// ── WAIT ──
cartBtn("Наушники", "+");
// ── WAIT ──
__see(".cart li", "Наушники × 3");
__expect(".total", "Итого: 7500 сом");
// ── STEP 9 AFTER 4 6 8 ──
// ── RELOAD ──
__expect(".badge", "🛒 3");
__expect(".total", "Итого: 7500 сом");
// ── STEP 10 AFTER 4 6 8 9 ──
btn("Оформить").click();
// ── WAIT ──
__expect(".empty", "Корзина пуста");
__expect(".badge", "🛒 0");
