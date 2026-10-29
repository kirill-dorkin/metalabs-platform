const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const item = (list, t) => [...document.querySelectorAll(list + " li")].find((li) => li.textContent.startsWith(t));
const press = (list, t, label) => [...item(list, t).querySelectorAll("button")].find((b) => b.textContent === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
__expect(".badge", "🛒 0");
press(".menu", "Латте", "+");
// ── WAIT ──
press(".menu", "Латте", "+");
// ── WAIT ──
press(".menu", "Раф", "+");
// ── WAIT ──
__expect(".badge", "🛒 3");
press(".cart", "Раф", "✕");
// ── WAIT ──
__expect(".total", "Итого: 500 сом");
type(document.querySelector("input"), "KOFE10");
// ── WAIT ──
btn("Применить").click();
// ── WAIT ──
__expect(".total", "Итого: 450 сом");
press(".cart", "Латте", "−");
// ── WAIT ──
__expect(".cart li span", "Латте × 1");
__expect(".total", "Итого: 225 сом");
btn("Очистить").click();
// ── WAIT ──
__expect(".empty", "Корзина пуста");
__expect(".badge", "🛒 0");
