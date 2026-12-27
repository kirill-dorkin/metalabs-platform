const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const item = (list, t) => [...document.querySelectorAll(list + " li")].find((li) => li.textContent.startsWith(t));
const press = (list, t, label) => [...item(list, t).querySelectorAll("button")].find((b) => b.textContent === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 1 ──
__ok("src/hooks.ts отдаёт useAppSelector и useAppDispatch", () => { const h = __mod("src/hooks.ts"); return (typeof h.useAppSelector === "function" && typeof h.useAppDispatch === "function") || "есть: " + Object.keys(h).join(", "); });
// ── STEP 2 ──
press(".catalog", "Наушники", "В корзину");
// ── WAIT ──
press(".catalog", "Наушники", "В корзину");
// ── WAIT ──
press(".catalog", "Uno", "В корзину");
// ── WAIT ──
// ── STEP 3 AFTER 2 ──
__expect(".user", "Гость");
__expect(".badge", "🛒 3");
// ── STEP 4 ──
type(document.querySelector("input"), "Айпери");
// ── WAIT ──
btn("Войти").click();
// ── WAIT ──
__expect(".user", "Айпери");
// ── STEP 5 AFTER 2 ──
__expect(".total", "Итого: 5450 сом");
__ok("selectLines создан через createSelector", () => typeof __mod("src/cartSlice.ts").selectLines.resultFunc === "function" || "обычная функция");
// ── STEP 6 AFTER 5 ──
press(".cart", "Наушники", "−");
// ── WAIT ──
__expect(".total", "Итого: 2950 сом");
// ── STEP 7 AFTER 5 6 ──
press(".catalog", "Uno", "−10%");
// ── WAIT ──
__expect(".total", "Итого: 2905 сом");
press(".catalog", "Лампа", "В корзину");
// ── WAIT ──
press(".cart", "Лампа", "−");
// ── WAIT ──
__count(".cart li", 0, "Лампа");
// ── STEP 8 AFTER 5 6 7 ──
btn("Оформить").click();
// ── WAIT ──
__expect(".empty", "Корзина пуста");
// ── STEP 9 AFTER 2 3 4 8 ──
press(".catalog", "Лампа", "В корзину");
// ── WAIT ──
btn("Выйти").click();
// ── WAIT ──
__expect(".user", "Гость");
__expect(".badge", "🛒 0");
// ── STEP 10 AFTER 2 3 8 9 ──
press(".catalog", "Колонка", "В корзину");
// ── WAIT ──
// ── RELOAD ──
__expect(".badge", "🛒 1");
