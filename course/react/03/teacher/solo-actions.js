const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
// ── STEP 1 ──
__expect(".hp", "Здоровье: 100");
// ── STEP 2 AFTER 1 ──
btn("Урон −30").click();
// ── WAIT ──
btn("Урон −30").click();
// ── WAIT ──
btn("Урон −30").click();
// ── WAIT ──
btn("Урон −30").click();
// ── WAIT ──
__expect(".hp", "Здоровье: 0");
// ── STEP 3 AFTER 1 2 ──
btn("Лечить +50").click();
// ── WAIT ──
btn("Лечить +50").click();
// ── WAIT ──
btn("Лечить +50").click();
// ── WAIT ──
__expect(".hp", "Здоровье: 100");
// ── STEP 4 ──
btn("Щит").click();
// ── WAIT ──
__expect(".shield", "Щит включён");
// ── STEP 5 ──
btn("Взять зелье").click();
// ── WAIT ──
__expect(".items", "Предметов: 2");
// ── STEP 6 AFTER 5 ──
btn("Выбросить меч").click();
// ── WAIT ──
__expect(".items", "Предметов: 1");
// ── STEP 7 ──
btn("+2 уровня").click();
// ── WAIT ──
__expect(".level", "Уровень: 3");
// ── STEP 8 ──
btn("Вступить в клан").click();
// ── WAIT ──
__expect(".nick", "Новичок [KG]");
