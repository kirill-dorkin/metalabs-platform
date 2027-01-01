const item = (list, t) => [...document.querySelectorAll(list + " li")].find((li) => li.textContent.startsWith(t));
const add = (t) => item(".catalog", t).querySelector("button").click();
const cartBtn = (t, label) => [...item(".cart", t).querySelectorAll("button")].find((b) => b.textContent === label).click();
// ── HELPERS END ──
// ── STEP 1 ──
__expect("h1", "Магазин");
// ── STEP 2 ──
__expect(".empty", "Корзина пуста");
// ── STEP 3 ──
__expect(".badge", "🛒 0");
// ── STEP 4 ──
add("Наушники");
// ── WAIT ──
// ── STEP 4 AFTER 3 ──
__expect(".badge", "🛒 1");
// ── STEP 5 AFTER 2 4 ──
__count(".empty", 0);
__see(".cart li", "Наушники × 1");
__count(".cart li", 1);
// ── STEP 6 AFTER 3 4 5 ──
add("Наушники");
// ── WAIT ──
add("Лампа");
// ── WAIT ──
add("Лампа");
// ── WAIT ──
__see(".cart li", "Наушники × 2");
__see(".cart li", "Лампа × 2");
__count(".cart li", 2);
__expect(".badge", "🛒 4");
// ── STEP 7 AFTER 4 6 ──
__expect(".total", "Итого: 6800 сом");
// ── STEP 8 AFTER 4 5 6 ──
cartBtn("Лампа", "✕");
// ── WAIT ──
__see(".cart li", "Наушники × 2");
__count(".cart li", 1);
// ── STEP 9 AFTER 3 4 5 6 7 8 ──
// ── RELOAD ──
__expect(".badge", "🛒 2");
__expect(".total", "Итого: 5000 сом");
