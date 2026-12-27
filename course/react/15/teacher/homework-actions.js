const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
const hover = (el) => el.dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body }));
// ── HELPERS END ──
// ── STEP 3 ──
__see(".cats button", "Игры");
// ── STEP 1 ──
__ok("src/api.ts отдаёт fetchCategories, fetchProducts и fetchDetails", () => { const m = __mod("src/api.ts"); return ["fetchCategories", "fetchProducts", "fetchDetails"].every((k) => typeof m[k] === "function") || "есть: " + Object.keys(m).join(", "); });
// ── STEP 2 ──
__ok("src/hooks/useCatalog.ts отдаёт useCategories, useProducts и useDetails", () => { const m = __mod("src/hooks/useCatalog.ts"); return ["useCategories", "useProducts", "useDetails"].every((k) => typeof m[k] === "function") || "есть: " + Object.keys(m).join(", "); });
// ── STEP 4 AFTER 3 ──
btn("Звук").click();
// ── WAIT ──
__count(".products li", 2);
btn("Дом").click();
// ── WAIT ──
__first(".products li", "Лампа — 900 сом");
// ── STEP 6 AFTER 4 ──
btn("Звук").click();
// ── WAIT ──
__first(".products li", "Колонка");
btn("Сначала дешёвые").click();
// ── WAIT ──
__first(".products li", "Наушники");
__nolog("Запрос: products audio");
// ── STEP 7 AFTER 4 ──
btn("Дом").click();
// ── WAIT ──
hover(btn("Лампа"));
// ── WAIT ──
// ── STEP 7 ──
btn("Лампа").click();
// ── WAIT ──
__see(".details", "Тёплый свет");
__see(".details", "USB-C");
__nolog("Запрос: details 2");
// ── STEP 8 AFTER 4 7 ──
btn("Чайник").click();
// ── WAIT ──
__see(".details .error", "Нет данных: HTTP 404");
// ── STEP 9 ──
__seen("⏳");
__count(".badge", 0);
// ── STEP 10 AFTER 3 ──
btn("Игры").click();
// ── WAIT ──
__see(".error", "Ошибка: HTTP 404");
btn("Повторить").click();
// ── WAIT ──
__see(".error", "Ошибка: HTTP 404");
