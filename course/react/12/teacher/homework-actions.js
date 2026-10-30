const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const item = (list, t) => [...document.querySelectorAll(list + " li")].find((li) => li.textContent.startsWith(t));
const press = (list, t, label) => [...item(list, t).querySelectorAll("button")].find((b) => b.textContent === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
press(".catalog", "Наушники", "В корзину");
// ── WAIT ──
press(".catalog", "Наушники", "В корзину");
// ── WAIT ──
press(".catalog", "Uno", "В корзину");
// ── WAIT ──
__expect(".user", "Гость");
__expect(".badge", "🛒 3");
type(document.querySelector("input"), "Айпери");
// ── WAIT ──
btn("Войти").click();
// ── WAIT ──
__expect(".user", "Айпери");
__expect(".total", "Итого: 5450 сом");
press(".cart", "Наушники", "−");
// ── WAIT ──
__expect(".total", "Итого: 2950 сом");
press(".catalog", "Uno", "−10%");
// ── WAIT ──
__expect(".total", "Итого: 2905 сом");
press(".catalog", "Лампа", "В корзину");
// ── WAIT ──
press(".cart", "Лампа", "−");
// ── WAIT ──
__count(".cart li", 2);
btn("Оформить").click();
// ── WAIT ──
__expect(".empty", "Корзина пуста");
press(".catalog", "Лампа", "В корзину");
// ── WAIT ──
btn("Выйти").click();
// ── WAIT ──
__expect(".user", "Гость");
__expect(".badge", "🛒 0");
press(".catalog", "Колонка", "В корзину");
// ── WAIT ──
// ── RELOAD ──
__expect(".badge", "🛒 1");
__expect(".cart li span", "Колонка × 1 = 3200");
