const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
__count(".cats button", 4);
btn("Звук").click();
// ── WAIT ──
__count(".products li", 2);
btn("Дом").click();
// ── WAIT ──
__expect(".products li", "Лампа — 900 сом");
btn("Звук").click();
__count(".status", 0);
// ── WAIT ──
__expect(".products li", "Наушники — 2500 сом");
btn("Игры").click();
// ── WAIT ──
__expect(".error", "Не удалось загрузить: games");
__expect(".cache", "В кэше: 4 товаров");
btn("Звук").click();
// ── WAIT ──
btn("Сбросить кэш").click();
// ── WAIT ──
__expect(".cache", "В кэше: 2 товаров");
__count(".badge", 0);
