const btn = (text) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === text);
// ── HELPERS END ──
// ── STEP 1 ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
__expect(".qty", "Количество: 10");
// ── STEP 2 ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
__expect(".qty", "Количество: 1");
// ── STEP 3 ──
btn("Сменить цвет").click();
// ── WAIT ──
__expect(".color", "Цвет: белая");
// ── RELOAD ──
// ── STEP 4 AFTER 3 ──
btn("Сменить цвет").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
// ── STEP 5 AFTER 4 ──
__expect(".cart", "Позиций: 1");
// ── STEP 6 AFTER 4 5 ──
btn("Набор").click();
// ── WAIT ──
__expect(".cart", "Позиций: 3");
// ── STEP 7 AFTER 4 5 6 ──
btn("Убрать синие").click();
// ── WAIT ──
__expect(".cart", "Позиций: 2");
// ── STEP 8 ──
btn("Подарок").click();
// ── WAIT ──
__expect(".order", "Подарок едет в Бишкек");
btn("Везти в Ош").click();
// ── WAIT ──
__expect(".order", "Подарок едет в Ош");
// ── STEP 9 AFTER 4 6 7 8 ──
__expect(".total", "Итого: 4950 сом");
