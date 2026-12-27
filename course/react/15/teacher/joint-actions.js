const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
// ── STEP 2 ──
__expect("h1", "Меню");
// ── STEP 1 ──
__ok("src/api.ts отдаёт функцию fetchMenu", () => typeof __mod("src/api.ts").fetchMenu === "function" || "функции нет");
// ── STEP 3 AFTER 2 ──
__seen("Загрузка…");
__count(".menu li", 3);
// ── STEP 4 AFTER 3 ──
btn("Чай").click();
// ── WAIT ──
__count(".menu li", 2);
// ── STEP 5 AFTER 3 4 ──
btn("Кофе").click();
// ── WAIT ──
__nolog("Запрос: coffee");
__first(".menu li", "Латте — 250 сом");
// ── STEP 6 AFTER 2 ──
btn("Обновить").click();
// ── WAIT ──
__seen("обновляется…");
// ── STEP 7 ──
btn("Десерты").click();
// ── WAIT ──
__expect(".error", "Ошибка: HTTP 404");
// ── STEP 8 AFTER 3 4 5 ──
btn("Кофе").click();
// ── WAIT ──
document.querySelector('input[type="checkbox"]').click();
// ── WAIT ──
__count(".menu li", 2);
__see(".menu li", "Капучино");
__nolog("Запрос: coffee");
