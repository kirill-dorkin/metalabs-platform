const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const starts = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t)); // «Скрыть» или «Скрыть секундомер»
// ── HELPERS END ──
// ── STEP 1 ──
__expect("h2", "Секундомер");
__expect(".timer", "0 с");
// ── STEP 2 AFTER 1 ──
btn("Старт").click();
// ── WAIT 2150 ──
__expect(".timer", "2 с");
// ── STEP 3 AFTER 2 ──
btn("Стоп").click();
// ── WAIT 1200 ──
__expect(".timer", "2 с");
// ── STEP 4 AFTER 2 3 ──
btn("Старт").click();
btn("Старт").click();
// ── WAIT 1100 ──
__expect(".timer", "3 с");
// ── STEP 5 AFTER 2 3 4 ──
btn("Круг").click();
// ── WAIT ──
__count(".laps li", 1);
// ── STEP 6 AFTER 2 5 ──
btn("Сброс").click();
// ── WAIT ──
__expect(".timer", "0 с");
__count(".laps li", 0);
// ── STEP 7 AFTER 2 ──
btn("Старт").click();
// ── WAIT ──
starts("Скрыть").click();
// ── WAIT ──
__count(".timer", 0);
// ── STEP 8 ──
btn("Изменить имя").click();
// ── WAIT ──
__count("input:focus", 1);
