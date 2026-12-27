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
btn("S").click();
// ── WAIT ──
__expect(".size", "Размер: S");
__count("button.active", 1, "S");
// ── STEP 4 ──
btn("♡").click();
// ── WAIT ──
btn("♥").click();
// ── WAIT ──
// ── RELOAD ──
// ── STEP 5 AFTER 3 ──
btn("S").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
// ── STEP 6 AFTER 3 5 ──
btn("L").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
// ── STEP 7 AFTER 5 6 ──
__expect(".total", "Итого: 4800 сом");
// ── STEP 8 AFTER 5 6 7 ──
btn("Удалить первую").click();
// ── WAIT ──
__expect(".total", "Итого: 1200 сом");
// ── STEP 9 AFTER 5 6 8 ──
btn("Применить SALE10").click();
// ── WAIT ──
__expect(".final", "К оплате: 1080 сом");
// ── RELOAD ──
// ── STEP 10 AFTER 1 ──
btn("+5").click();
// ── WAIT ──
__expect(".qty", "Количество: 6");
