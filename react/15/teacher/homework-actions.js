const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
const hover = (el) => el.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body }));
// ── HELPERS END ──
__count(".cats button", 4);
btn("Звук").click();
// ── WAIT ──
__count(".products li", 2);
btn("Дом").click();
// ── WAIT ──
__expect(".products li", "Лампа — 900 сом");
btn("Сначала дешёвые").click();
// ── WAIT ──
__expect(".products li", "Лампа — 900 сом");
hover(btn("Лампа"));
// ── WAIT ──
btn("Лампа").click();
// ── WAIT ──
__count(".specs li", 2);
btn("Чайник").click();
// ── WAIT ──
__expect(".details .error", "Нет данных: HTTP 404");
btn("Игры").click();
// ── WAIT ──
__expect("p.error", "Ошибка: HTTP 404");
btn("Повторить").click();
// ── WAIT ──
__count(".badge", 0);
