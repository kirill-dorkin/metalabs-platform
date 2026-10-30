const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
__count("li", 6);
btn("Звук").click();
// ── WAIT ──
__count("li", 2);
btn("Все").click();
// ── WAIT ──
btn("Только в наличии").click();
// ── WAIT ──
__count("li", 4);
btn("Дешевле").click();
// ── WAIT ──
__expect("li span", "Uno — 450 сом");
btn("Дороже").click();
// ── WAIT ──
__expect("li span", "Колонка — 3200 сом");
__expect(".stats", "Найдено: 4, на сумму 7050 сом");
btn("Игры").click();
// ── WAIT ──
row("Uno").querySelector("button").click();
// ── WAIT ──
__expect(".empty", "Ничего не найдено");
btn("Сбросить фильтры").click();
// ── WAIT ──
__expect(".stats", "Найдено: 5, на сумму 10200 сом");
