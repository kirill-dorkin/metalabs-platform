const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
// ── HELPERS END ──
// ── STEP 2 ──
__see(".cats button", "Игры");
__ok("src/hooks/useCatalog.ts отдаёт хук useCategories", () => typeof __mod("src/hooks/useCatalog.ts").useCategories === "function" || "есть: " + Object.keys(__mod("src/hooks/useCatalog.ts")).join(", "));
// ── STEP 1 ──
__see("h1", "Каталог");
__ok("src/api.ts отдаёт функцию fetchCategories", () => typeof __mod("src/api.ts").fetchCategories === "function" || "есть: " + Object.keys(__mod("src/api.ts")).join(", "));
// ── STEP 3 AFTER 2 ──
__nolog("Запрос: products null");
// ── STEP 4 AFTER 3 ──
__count(".status", 0);
// ── STEP 3 AFTER 2 ──
btn("Звук").click();
// ── WAIT ──
__count(".products li", 2);
btn("Дом").click();
// ── WAIT ──
__first(".products li", "Лампа: 900 сом");
__count(".cats button.active", 1, "Дом");
// ── STEP 3 AFTER 2 ──
btn("Звук").click();
// ── WAIT ──
__first(".products li", "Колонка: 3200 сом");
__nolog("Запрос: products audio");
// ── STEP 4 AFTER 3 ──
__seen("Загрузка…");
__seen("dim", "прежний список с классом dim");
__count(".dim", 0);
__count(".status", 0);
// ── STEP 5 AFTER 3 ──
btn("Игры").click();
// ── WAIT ──
__see(".error", "Ошибка: HTTP 404");
__count(".products li", 0);
btn("Повторить").click();
// ── WAIT ──
__see(".error", "Ошибка: HTTP 404");
// ── STEP 6 AFTER 3 ──
btn("Звук").click();
// ── WAIT ──
__first(".products li", "Колонка");
btn("Сначала дешёвые").click();
// ── WAIT ──
__first(".products li", "Наушники");
__nolog("Запрос: products audio");
btn("Сначала дешёвые").click();
// ── WAIT ──
__first(".products li", "Колонка");
// ── STEP 7 AFTER 3 ──
__count(".details", 0);
btn("Дом").click();
// ── WAIT ──
btn("Лампа").click();
// ── WAIT ──
__see(".details", "Тёплый свет");
__see(".details", "USB-C");
btn("Чайник").click();
// ── WAIT ──
__see(".details .error", "Нет данных: HTTP 404");
// ── STEP 7 AFTER 3 ──
btn("Лампа").click();
// ── WAIT ──
__see(".details", "USB-C");
__nolog("Запрос: details 2");
// ── STEP 8 AFTER 3 ──
// ── RELOAD ──
// ── WAIT ──
__count(".cats button.active", 1, "Дом");
__first(".products li", "Лампа");
