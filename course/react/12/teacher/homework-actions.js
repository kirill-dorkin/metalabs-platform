const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const item = (list, t) => [...document.querySelectorAll(list + " li")].find((li) => li.textContent.startsWith(t));
const press = (list, t, label) => [...item(list, t).querySelectorAll("button")].find((b) => b.textContent === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 1 ──
__expect("h1", "Магазин");
__ok("src/hooks.ts отдаёт useAppSelector и useAppDispatch", () => { const h = __mod("src/hooks.ts"); return (typeof h.useAppSelector === "function" && typeof h.useAppDispatch === "function") || "есть: " + Object.keys(h).join(", "); });
// ── STEP 2 ──
__expect(".user", "Гость");
__expect(".badge", "🛒 0 сом");
// ── STEP 7 ──
__expect(".empty", "Корзина пуста");
__count(".total", 0);
__count(".delivery", 0);
// ── STEP 8 ──
__count("button", 0, "Оформить");
// ── STEP 9 ──
__count("button", 0, "Скидка 10% на всё");
// ── STEP 3 AFTER 2 ──
btn("Войти").click();
// ── WAIT ──
__expect(".user", "Гость");
type(document.querySelector("input"), "Айпери");
// ── WAIT ──
btn("Войти").click();
// ── WAIT ──
__expect(".user", "Айпери");
// ── STEP 4 AFTER 2 3 ──
__count("button", 0, "Войти");
btn("Выйти").click();
// ── WAIT ──
__expect(".user", "Гость");
__value("input", "");
type(document.querySelector("input"), "Айпери");
// ── WAIT ──
btn("Войти").click();
// ── WAIT ──
__expect(".user", "Айпери");
// ── STEP 5 ──
__count(".catalog li", 4);
__see(".catalog li", "Лампа: 900 сом");
press(".catalog", "Наушники", "В корзину");
// ── WAIT ──
// ── STEP 7 AFTER 5 ──
__expect(".delivery", "Доставка: 300 сом");
__expect(".total", "К оплате: 2800 сом");
// ── STEP 5 ──
press(".catalog", "Наушники", "В корзину");
// ── WAIT ──
press(".catalog", "Uno", "В корзину");
// ── WAIT ──
// ── STEP 5 AFTER 2 ──
__expect(".badge", "🛒 5450 сом");
// ── STEP 6 AFTER 5 ──
__see(".cart li", "Наушники × 2 = 5000");
__see(".cart li", "Uno × 1 = 450");
__count(".cart li", 2);
__ok("selectLines создан через createSelector", () => typeof __mod("src/cartSlice.ts").selectLines.resultFunc === "function" || "обычная функция");
// ── STEP 7 AFTER 5 ──
__expect(".delivery", "Доставка: 0 сом");
__expect(".total", "К оплате: 5450 сом");
__count(".empty", 0);
// ── STEP 8 AFTER 2 5 7 ──
btn("Оформить").click();
// ── WAIT ──
__expect(".empty", "Корзина пуста");
__expect(".badge", "🛒 0 сом");
// ── STEP 9 AFTER 3 5 7 8 ──
press(".catalog", "Uno", "В корзину");
// ── WAIT ──
press(".catalog", "Uno", "В корзину");
// ── WAIT ──
btn("Скидка 10% на всё").click();
// ── WAIT ──
__see(".catalog li", "Uno: 405 сом");
__see(".catalog li", "Лампа: 810 сом");
__expect(".total", "К оплате: 1110 сом");
btn("Скидка 10% на всё").click();
// ── WAIT ──
__see(".catalog li", "Uno: 365 сом");
__expect(".total", "К оплате: 1030 сом");
