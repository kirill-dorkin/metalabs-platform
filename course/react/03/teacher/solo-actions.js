const btn = (text) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === text);
// ── HELPERS END ──
__expect(".hp", "Здоровье: 100");
btn("Урон −30").click();
// ── WAIT ──
btn("Урон −30").click();
// ── WAIT ──
btn("Урон −30").click();
// ── WAIT ──
btn("Урон −30").click();
// ── WAIT ──
__expect(".hp", "Здоровье: 0");
btn("Лечить +50").click();
// ── WAIT ──
btn("Лечить +50").click();
// ── WAIT ──
btn("Лечить +50").click();
// ── WAIT ──
__expect(".hp", "Здоровье: 100");
btn("Щит").click();
// ── WAIT ──
__expect(".shield", "Щит включён");
btn("Взять зелье").click();
// ── WAIT ──
btn("Выбросить меч").click();
// ── WAIT ──
btn("+2 уровня").click();
// ── WAIT ──
__expect(".level", "Уровень: 3");
btn("Вступить в клан").click();
// ── WAIT ──
__expect(".nick", "Новичок [KG]");
