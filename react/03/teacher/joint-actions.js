const btn = (text) => [...document.querySelectorAll("button")].find((b) => b.textContent === text);
// ── HELPERS END ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
__expect(".count", "Чашек: 3");
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
__expect(".count", "Чашек: 0");
btn("Меню").click();
// ── WAIT ──
__count(".menu li", 2);
btn("L").click();
// ── WAIT ──
__expect(".size", "Размер: L");
btn("+ Латте").click();
// ── WAIT ──
btn("+ Раф").click();
// ── WAIT ──
__expect(".cart", "В корзине: 2");
btn("Убрать").click();
// ── WAIT ──
btn("+3").click();
// ── WAIT ──
__expect(".count", "Чашек: 3");
btn("Стать VIP").click();
// ── WAIT ──
__expect(".user", "Гость (VIP)");
