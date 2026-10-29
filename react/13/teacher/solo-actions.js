const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
__count(".users li", 3);
__expect(".count", "Загружено: 3");
type(document.querySelector("input"), "ай");
// ── WAIT ──
__count(".users li", 2);
type(document.querySelector("input"), "");
// ── WAIT ──
btn("Айпери").click();
// ── WAIT ──
__expect(".details", "aiperi@mail.kg · Бишкек");
btn("Айбек").click();
// ── WAIT ──
__expect(".details", "Пользователь 3 не найден");
btn("Нурлан").click();
// ── WAIT ──
btn("Нурлан").click();
// ── WAIT ──
__expect(".details", "nurlan@mail.kg · Ош");
