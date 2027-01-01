const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
// ── STEP 1 ──
__count("li", 5);
__see("li", "Латте — 250 сом");
// ── STEP 2 AFTER 1 ──
__see("li span", "Латте — 250 сом");
// ── STEP 3 ──
btn("Кофе").click();
// ── WAIT ──
__count("li", 3);
__count("button.active", 1, "Кофе");
// ── STEP 4 AFTER 3 ──
__expect(".shown", "Показано: 3");
// ── STEP 8 AFTER 3 ──
__expect(".sum", "Сумма: 760 сом");
// ── STEP 5 ──
btn("Все").click();
// ── WAIT ──
btn("Сначала дешёвые").click();
// ── WAIT ──
__first("li", "Зелёный чай — 150 сом");
// ── RELOAD ──
// ── STEP 7 ──
row("Раф").querySelector("button").click();
// ── WAIT ──
row("Чизкейк").querySelector("button").click();
// ── WAIT ──
// ── STEP 6 AFTER 3 7 ──
btn("Десерты").click();
// ── WAIT ──
__expect(".empty", "Ничего не найдено");
// ── STEP 8 AFTER 3 7 ──
btn("Кофе").click();
// ── WAIT ──
__expect(".sum", "Сумма: 480 сом");
