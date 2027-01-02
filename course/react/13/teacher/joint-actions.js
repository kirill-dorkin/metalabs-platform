const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
// ── STEP 3 ──
__expect("h1", "Меню");
// ── STEP 1 ──
__ok("fetchMenu создан через createAsyncThunk с именем menu/fetch", () => { const t = __mod("src/menuSlice.ts").fetchMenu; return (t && t.typePrefix === "menu/fetch") || "имя: " + (t && t.typePrefix); });
// ── STEP 2 AFTER 1 ──
__ok("pending → loading, fulfilled → ok, rejected → error", () => { const { default: r, fetchMenu: f } = __mod("src/menuSlice.ts"); const s = [f.pending("1", "menu.json"), f.fulfilled([], "1", "menu.json"), f.rejected(new Error("x"), "1", "menu.json")].map((a) => r(undefined, a).status).join(", "); return s === "loading, ok, error" || s; });
// ── STEP 4 AFTER 3 ──
__seen("Загрузка…");
__count("li", 3);
// ── STEP 5 ──
btn("Сезонное меню").click();
// ── WAIT ──
__expect(".error", "Ошибка: HTTP 404");
// ── STEP 6 AFTER 5 ──
btn("Повторить").click();
// ── WAIT ──
__count("li", 3);
// ── STEP 7 ──
btn("Обновить").click();
// ── WAIT 1 ──
// ── STEP 8 AFTER 5 7 ──
__ok("пока идёт загрузка, «Обновить» и «Сезонное меню» неактивны", () => { const all = [...document.querySelectorAll("button")], on = all.filter((b) => !b.disabled && /Обновить|Сезонное меню/.test(b.textContent)); return on.length ? "нажимается: " + on.map((b) => b.textContent.trim()).join(", ") : all.filter((b) => b.disabled).length > 1 || "выключенных кнопок на странице нет"; });
// ── WAIT ──
// ── STEP 7 ──
__count("li", 3);
// ── STEP 8 AFTER 5 7 ──
__count("button[disabled]", 0);
