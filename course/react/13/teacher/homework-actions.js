const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
// ── STEP 1 ──
__see(".cats button", "Игры");
// ── STEP 3 ──
__ok("fetchProducts создан через createAsyncThunk с именем catalog/fetchProducts", () => { const t = __mod("src/catalogSlice.ts").fetchProducts; return (t && t.typePrefix === "catalog/fetchProducts") || "имя: " + (t && t.typePrefix); });
// ── STEP 2 4 AFTER 1 ──
btn("Звук").click();
// ── WAIT ──
// ── STEP 2 AFTER 1 ──
__count(".cats button.active", 1, "Звук");
// ── STEP 4 AFTER 1 3 ──
__count(".products li", 2);
btn("Дом").click();
// ── WAIT ──
__first(".products li", "Лампа — 900 сом");
// ── STEP 5 AFTER 4 ──
btn("Звук").click();
// ── WAIT ──
__nolog("→ catalog/fetchProducts/pending");
__first(".products li", "Наушники — 2500 сом");
// ── STEP 6 AFTER 4 ──
btn("Игры").click();
// ── WAIT ──
__expect(".error", "Не удалось загрузить: games");
__seen("Загрузка…");
// ── STEP 7 AFTER 6 ──
__see("button", "Повторить");
// ── STEP 8 AFTER 4 ──
__expect(".cache", "В кэше: 4 товаров");
// ── STEP 9 ──
__seen("⏳");
// ── STEP 10 AFTER 4 5 8 ──
btn("Звук").click();
// ── WAIT ──
btn("Сбросить кэш").click();
// ── WAIT ──
__expect(".cache", "В кэше: 2 товаров");
// ── STEP 9 ──
__count(".badge", 0);
