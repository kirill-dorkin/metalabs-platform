const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.includes(t));
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent.trim() === label).click();
// ── HELPERS END ──
// ── STEP 1 ──
__see("li", "Купить хлеб");
__see("li", "Сделать ДЗ");
__see("li", "Позвонить бабушке");
// ── STEP 2 AFTER 1 ──
__count("li.done", 1, "Купить хлеб");
// ── STEP 3 AFTER 2 ──
press("Сделать ДЗ", "✓");
// ── WAIT ──
__count("li.done", 2);
// ── STEP 4 AFTER 2 ──
press("Купить хлеб", "✕");
// ── WAIT ──
__count("li", 0, "Купить хлеб");
__see("li", "Сделать ДЗ");
// ── STEP 5 AFTER 3 4 ──
btn("Активные").click();
// ── WAIT ──
__count("li", 1, "✓");
__see("li", "Позвонить бабушке");
// ── STEP 6 AFTER 3 5 ──
press("Позвонить бабушке", "✓");
// ── WAIT ──
__expect(".empty", "Список пуст");
// ── STEP 7 AFTER 5 ──
btn("Все").click();
// ── WAIT ──
btn("+ Задача").click();
// ── WAIT ──
__see("li", "Новая задача");
// ── STEP 8 AFTER 3 4 7 ──
__expect(".left", "Осталось: 1");
