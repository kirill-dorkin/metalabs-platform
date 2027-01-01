const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
// ── STEP 2 ──
__count("main", 1);
// ── STEP 1 ──
__expect("h1", "Меню");
__seen("Загрузка…");
// ── STEP 3 AFTER 2 ──
__count("li", 3);
__first("li", "Латте — 250 сом");
// ── STEP 7 ──
__expect("title", "Меню · 3");
// ── STEP 5 ──
btn("Чай").click();
// ── WAIT ──
__count("li", 2);
__first("li", "Зелёный чай — 150 сом");
// ── STEP 4 6 AFTER 5 ──
btn("Десерты").click();
// ── WAIT ──
__expect(".error", "Не удалось загрузить меню");
__count("li", 0);
// ── STEP 7 AFTER 5 ──
btn("Чай").click();
// ── WAIT ──
__expect("title", "Меню · 2");
// ── STEP 8 AFTER 5 ──
__slow("/coffee.json", 200);
btn("Кофе").click();
// второй клик после отрисовки, но до ответа: в verify.mjs ответ приходит сразу
Promise.resolve().then(() => btn("Чай").click());
// ── WAIT 350 ──
__first("li", "Зелёный чай — 150 сом");
__nolog("Получено: 3");
