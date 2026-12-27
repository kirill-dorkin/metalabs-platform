const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const item = (list, t) => [...document.querySelectorAll(list + " li")].find((li) => li.textContent.startsWith(t));
const press = (list, t, label) => [...item(list, t).querySelectorAll("button")].find((b) => b.textContent === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 1 ──
__ok("src/hooks.ts отдаёт useAppSelector и useAppDispatch", () => { const h = __mod("src/hooks.ts"); return (typeof h.useAppSelector === "function" && typeof h.useAppDispatch === "function") || "есть: " + Object.keys(h).join(", "); });
// ── STEP 3 ──
__expect(".badge", "🛒 0");
// ── STEP 2 ──
press(".menu", "Латте", "+");
// ── WAIT ──
press(".menu", "Латте", "+");
// ── WAIT ──
press(".menu", "Раф", "+");
// ── WAIT ──
// ── STEP 3 AFTER 2 ──
__expect(".badge", "🛒 3");
// ── STEP 4 AFTER 2 ──
press(".cart", "Раф", "✕");
// ── WAIT ──
__expect(".total", "Итого: 500 сом");
// ── STEP 5 AFTER 4 ──
type(document.querySelector("input"), "KOFE10");
// ── WAIT ──
btn("Применить").click();
// ── WAIT ──
__expect(".total", "Итого: 450 сом");
// ── STEP 6 AFTER 4 5 ──
press(".cart", "Латте", "−");
// ── WAIT ──
__see(".cart li", "Латте × 1");
__expect(".total", "Итого: 225 сом");
// ── STEP 7 ──
__ok("selectTotal создан через createSelector", () => typeof __mod("src/cartSlice.ts").selectTotal.resultFunc === "function" || "обычная функция");
// ── STEP 8 AFTER 2 3 4 ──
btn("Очистить").click();
// ── WAIT ──
__expect(".empty", "Корзина пуста");
__expect(".badge", "🛒 0");
