const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
btn("Старт").click();
btn("Старт").click();
// ── WAIT 2150 ──
__expect(".timer", "2 с");
btn("Стоп").click();
// ── WAIT ──
btn("Старт").click();
// ── WAIT 1100 ──
btn("Круг").click();
// ── WAIT ──
__count(".laps li", 1);
btn("Сброс").click();
// ── WAIT ──
__expect(".timer", "0 с");
__count(".laps li", 0);
btn("Старт").click();
// ── WAIT ──
btn("Скрыть").click();
// ── WAIT ──
__count(".timer", 0);
btn("Изменить имя").click();
// ── WAIT ──
__count("input:focus", 1);
