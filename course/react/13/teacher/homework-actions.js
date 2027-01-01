const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
// ── STEP 2 ──
__see(".cats button", "Звук");
__see(".cats button", "Дом");
__see(".cats button", "Игры");
__ok("fetchCategories создан через createAsyncThunk с именем catalog/fetchCategories", () => { const t = __mod("src/catalogSlice.ts").fetchCategories; return (t && t.typePrefix === "catalog/fetchCategories") || "имя: " + (t && t.typePrefix); });
// ── STEP 1 ──
__expect("h1", "Каталог");
__expect(".muted", "Выберите категорию");
// ── STEP 3 4 AFTER 2 ──
btn("Звук").click();
// ── WAIT ──
// ── STEP 3 AFTER 2 ──
__count(".cats button.active", 1);
__count(".cats button.active", 1, "Звук");
__count(".muted", 0, "Выберите категорию");
// ── STEP 4 AFTER 2 3 ──
__ok("fetchProducts создан через createAsyncThunk с именем catalog/fetchProducts", () => { const t = __mod("src/catalogSlice.ts").fetchProducts; return (t && t.typePrefix === "catalog/fetchProducts") || "имя: " + (t && t.typePrefix); });
__count(".products li", 2);
__see(".products li", "Колонка: 3200 сом");
btn("Дом").click();
// ── WAIT ──
__count(".products li", 2);
__first(".products li", "Лампа: 900 сом");
// ── STEP 5 AFTER 4 ──
btn("Звук").click();
// ── WAIT ──
__nolog("→ catalog/fetchProducts/pending");
__first(".products li", "Наушники: 2500 сом");
// ── STEP 6 AFTER 4 ──
btn("Игры").click();
// ── WAIT ──
__expect(".error", "Не удалось загрузить: games");
__count(".products li", 0);
__seen("Загрузка…");
// ── STEP 7 AFTER 6 ──
__count("button", 1, "Повторить");
btn("Повторить").click();
// ── WAIT ──
__expect(".error", "Не удалось загрузить: games");
// ── STEP 8 AFTER 4 5 ──
btn("Дом").click();
// ── WAIT ──
// ── STEP 6 AFTER 4 ──
__count(".error", 0);
__first(".products li", "Лампа: 900 сом");
// ── STEP 7 AFTER 6 ──
__count("button", 0, "Повторить");
// ── STEP 8 AFTER 4 5 ──
btn("Сбросить кэш").click();
// ── WAIT ──
__count(".cats button", 1, "Звук");
__count(".cats button.active", 1, "Дом");
__first(".products li", "Лампа: 900 сом");
btn("Звук").click();
// ── WAIT ──
__first(".products li", "Наушники: 2500 сом");
