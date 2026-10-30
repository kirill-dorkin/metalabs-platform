const btn = (text) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === text);
// ── HELPERS END ──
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
btn("S").click();
// ── WAIT ──
__expect(".size", "Размер: S");
btn("♡").click();
// ── WAIT ──
btn("♥").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
btn("L").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
__expect(".total", "Итого: 4800 сом");
btn("Удалить первую").click();
// ── WAIT ──
__expect(".total", "Итого: 1200 сом");
btn("Применить SALE10").click();
// ── WAIT ──
__expect(".final", "К оплате: 1080 сом");
btn("+5").click();
// ── WAIT ──
__expect(".qty", "Количество: 6");
