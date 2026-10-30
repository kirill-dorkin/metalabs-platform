const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const item = (list, t) => [...document.querySelectorAll(list + " li")].find((li) => li.textContent.startsWith(t));
const add = (t) => item(".catalog", t).querySelector("button").click();
const cartBtn = (t, label) => [...item(".cart", t).querySelectorAll("button")].find((b) => b.textContent === label).click();
// ── HELPERS END ──
__expect(".badge", "🛒 0");
__expect(".empty", "Корзина пуста");
add("Наушники");
// ── WAIT ──
__expect(".badge", "🛒 1");
add("Наушники");
// ── WAIT ──
add("Лампа");
// ── WAIT ──
__expect(".badge", "🛒 3");
__expect(".total", "Итого: 5900 сом");
cartBtn("Лампа", "−");
// ── WAIT ──
__count(".cart li", 1);
add("Колонка");
// ── WAIT ──
cartBtn("Колонка", "✕");
// ── WAIT ──
cartBtn("Наушники", "+");
// ── WAIT ──
__expect(".cart li span", "Наушники × 3");
__expect(".total", "Итого: 7500 сом");
// ── RELOAD ──
__expect(".badge", "🛒 3");
__expect(".total", "Итого: 7500 сом");
btn("Оформить").click();
// ── WAIT ──
__expect(".empty", "Корзина пуста");
__expect(".badge", "🛒 0");
