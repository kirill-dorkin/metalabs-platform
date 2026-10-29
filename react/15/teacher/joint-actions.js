const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
__count(".menu li", 3);
btn("Чай").click();
// ── WAIT ──
__count(".menu li", 2);
btn("Кофе").click();
__count(".status", 0);
// ── WAIT ──
__expect(".menu li", "Латте — 250 сом");
btn("Обновить").click();
// ── WAIT ──
__count(".badge", 0);
btn("Десерты").click();
// ── WAIT ──
__expect(".error", "Ошибка: HTTP 404");
btn("Кофе").click();
// ── WAIT ──
document.querySelector('input[type="checkbox"]').click();
// ── WAIT ──
__count(".menu li", 2);
