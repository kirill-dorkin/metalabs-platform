const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.includes(t));
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent.trim() === label).click();
// ── HELPERS END ──
// ── STEP 1 ──
__count("li", 6);
__see("li", "Uno — 450 сом");
__nowarn('unique "key" prop');
// ── STEP 2 AFTER 1 ──
__count("li", 2, "нет в наличии");
__see(row("Чайник"), "нет в наличии");
__see(row("Шахматы"), "нет в наличии");
// ── STEP 3 AFTER 1 ──
btn("До 1000").click();
// ── WAIT ──
__count("li", 3);
__see("li", "Лампа — 1000 сом");
btn("Любая цена").click();
// ── WAIT ──
__count("li", 6);
// ── STEP 4 AFTER 1 ──
btn("Дешевле").click();
// ── WAIT ──
__first("li", "Uno — 450 сом");
__first("li:last-child", "Колонка — 3200 сом");
// ── STEP 5 AFTER 1 4 ──
btn("Дороже").click();
// ── WAIT ──
__first("li", "Колонка — 3200 сом");
btn("Дешевле").click();
// ── WAIT ──
__first("li", "Uno — 450 сом");
// ── RELOAD ──
// ── STEP 6 AFTER 1 3 ──
btn("Только в наличии").click();
// ── WAIT ──
__count("li", 4);
btn("До 1000").click();
// ── WAIT ──
__count("li", 2);
btn("Только в наличии").click();
// ── WAIT ──
__count("li", 3);
// ── STEP 7 AFTER 1 3 ──
btn("До 400").click();
// ── WAIT ──
__expect(".empty", "Подходящих товаров нет. В каталоге: 6");
__count("li", 0);
btn("Любая цена").click();
// ── WAIT ──
__count("li", 6);
__count(".empty", 0);
// ── RELOAD ──
// ── STEP 8 AFTER 1 ──
press("Лампа", "✕");
// ── WAIT ──
__count("li", 5);
__count("li", 0, "Лампа");
// ── STEP 8 AFTER 1 3 7 ──
btn("До 400").click();
// ── WAIT ──
__expect(".empty", "Подходящих товаров нет. В каталоге: 5");
// ── RELOAD ──
// ── STEP 9 AFTER 1 ──
press("Наушники", "Скидка");
// ── WAIT ──
press("Наушники", "Скидка");
// ── WAIT ──
__see("li", "Наушники — 2300 сом");
__see("li", "Колонка — 3200 сом");
__count("li", 6);
// ── RELOAD ──
// ── STEP 10 AFTER 1 3 6 7 ──
btn("Только в наличии").click();
// ── WAIT ──
__expect(".stats", "Найдено: 4, средняя цена 1788 сом");
btn("До 400").click();
// ── WAIT ──
__count(".stats", 0);
