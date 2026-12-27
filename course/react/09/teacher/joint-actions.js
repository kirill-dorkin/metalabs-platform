const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 3 ──
__count("body.light", 1);
// ── STEP 1 ──
__see("button", "Тёмная");
// ── STEP 6 ──
__expect(".user", "Гость");
// ── STEP 5 AFTER 3 ──
__count(".card.light", 1);
btn("Тёмная").click();
// ── WAIT ──
__count(".card.dark", 1);
// ── STEP 6 ──
type(document.querySelector("input"), "Айпери");
// ── WAIT ──
btn("Войти").click();
// ── WAIT ──
__expect(".user", "Айпери");
// ── STEP 7 AFTER 6 ──
__expect(".hello", "Айпери, ваш латте −10%");
// ── STEP 6 ──
btn("Выйти").click();
// ── WAIT ──
__expect(".user", "Гость");
// ── STEP 7 AFTER 6 ──
__count(".hello", 0);
// ── STEP 8 AFTER 3 5 ──
btn("Светлая").click();
// ── WAIT ──
btn("Тёмная").click();
// ── WAIT ──
// ── RELOAD ──
__count("body.dark", 1);
__see("button", "Светлая");
