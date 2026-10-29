const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
__expect(".user", "Гость");
__count(".card.light", 1);
btn("Тёмная").click();
// ── WAIT ──
__count(".card.dark", 1);
__count("body.dark", 1);
type(document.querySelector("input"), "Айпери");
// ── WAIT ──
btn("Войти").click();
// ── WAIT ──
__expect(".user", "Айпери");
__expect(".hello", "Айпери, ваш латте −10%");
btn("Выйти").click();
// ── WAIT ──
__expect(".user", "Гость");
__count(".hello", 0);
btn("Светлая").click();
// ── WAIT ──
btn("Тёмная").click();
// ── WAIT ──
// ── RELOAD ──
__count("body.dark", 1);
__expect("button", "Светлая");
