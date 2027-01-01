const btn = (text) => [...document.querySelectorAll("button")].find((b) => b.textContent === text);
// ── HELPERS END ──
// ── STEP 1 ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
__expect(".count", "Чашек: 3");
// ── STEP 2 AFTER 1 ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
__expect(".count", "Чашек: 0");
// ── RELOAD ──
// ── STEP 3 AFTER 1 ──
btn("+3").click();
// ── WAIT ──
__expect(".count", "Чашек: 3");
// ── STEP 4 ──
btn("Меню").click();
// ── WAIT ──
__count(".menu li", 2);
// ── STEP 5 ──
btn("+ Латте").click();
// ── WAIT ──
btn("+ Раф").click();
// ── WAIT ──
__expect(".cart", "В корзине: 2");
// ── STEP 6 AFTER 5 ──
btn("Убрать").click();
// ── WAIT ──
// ── STEP 7 ──
btn("L").click();
// ── WAIT ──
__expect(".size", "Размер: L");
__count("button.active", 1);
// ── STEP 8 ──
btn("Стать VIP").click();
// ── WAIT ──
__expect(".user", "Гость (VIP)");
