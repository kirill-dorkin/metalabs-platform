const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 2 ──
__count("main", 1);
// ── STEP 1 ──
__expect("h1", "Каталог");
__seen("Загрузка…");
// ── STEP 3 AFTER 2 ──
__count("li", 6);
__see("li", "Наушники — 2500 сом");
// ── STEP 9 AFTER 2 ──
__expect("title", "Каталог · 6");
// ── STEP 4 AFTER 3 ──
type(document.querySelector("input"), "ка");
// ── WAIT ──
__count("li", 1);
__first("li", "Колонка — 3200 сом");
type(document.querySelector("input"), "");
// ── WAIT ──
// ── STEP 5 AFTER 3 ──
btn("Сначала дешёвые").click();
// ── WAIT ──
__first("li", "Uno — 450 сом");
// ── STEP 6 7 AFTER 3 ──
btn("Наушники").click();
// ── WAIT ──
// ── STEP 7 AFTER 3 ──
__expect(".details", "Беспроводные, 30 часов без зарядки");
// ── STEP 6 AFTER 3 ──
__count(".selected", 1, "Наушники");
// ── STEP 8 AFTER 7 ──
btn("Колонка").click();
// ── WAIT ──
__expect(".details", "Описание недоступно");
// ── STEP 10 AFTER 7 ──
__slow("/details/2.json", 200);
btn("Чайник").click();
// ── WAIT 1 ──
btn("Лампа").click();
// ── WAIT 350 ──
__expect(".details", "Настольная, тёплый свет");
