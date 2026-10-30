const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
__count("li", 5);
btn("Кофе").click();
// ── WAIT ──
__count("li", 3);
__expect(".shown", "Показано: 3");
btn("Все").click();
// ── WAIT ──
btn("Сначала дешёвые").click();
// ── WAIT ──
__expect("li span", "Зелёный чай — 150 сом");
btn("Сначала дешёвые").click();
// ── WAIT ──
row("Раф").querySelector("button").click();
// ── WAIT ──
row("Чизкейк").querySelector("button").click();
// ── WAIT ──
btn("Десерты").click();
// ── WAIT ──
__expect(".empty", "Ничего не найдено");
btn("Кофе").click();
// ── WAIT ──
__expect(".sum", "Сумма: 480 сом");
