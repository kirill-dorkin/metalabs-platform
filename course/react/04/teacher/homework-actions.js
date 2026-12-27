const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
// ── STEP 1 ──
__count("li", 6);
__see("li", "Uno — 450 сом");
// ── STEP 2 ──
btn("Звук").click();
// ── WAIT ──
__count("li", 2);
// ── STEP 3 ──
btn("Все").click();
// ── WAIT ──
btn("Только в наличии").click();
// ── WAIT ──
__count("li", 4);
// ── STEP 4 ──
btn("Дешевле").click();
// ── WAIT ──
__first("li", "Uno — 450 сом");
// ── STEP 5 ──
btn("Дороже").click();
// ── WAIT ──
__first("li", "Колонка — 3200 сом");
// ── STEP 6 AFTER 3 ──
__expect(".stats", "Найдено: 4, на сумму 7050 сом");
// ── STEP 8 ──
btn("Игры").click();
// ── WAIT ──
row("Uno").querySelector("button").click();
// ── WAIT ──
// ── STEP 7 AFTER 2 3 8 ──
__expect(".empty", "Ничего не найдено");
// ── STEP 9 AFTER 6 8 ──
btn("Сбросить фильтры").click();
// ── WAIT ──
__expect(".stats", "Найдено: 5, на сумму 10200 сом");
// ── STEP 10 AFTER 1 ──
__see("li", "Колонка");
__nowarn('unique "key" prop');
