const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("change", { bubbles: true })); };
// ── HELPERS END ──
__expect("h1", "Магазин");
type(document.querySelector("select"), "en");
// ── WAIT ──
__expect("h1", "Shop");
__expect("li button", "Add to cart");
type(document.querySelector("select"), "ky");
// ── WAIT ──
btn("Себетке").click();
// ── WAIT ──
btn("Себетке").click();
// ── WAIT ──
__expect(".count", "Себетте: 2");
// ── RELOAD ──
__expect("h1", "Дүкөн");
__count('html[lang="ky"]', 1);
type(document.querySelector("select"), "ru");
// ── WAIT ──
__expect("h1", "Магазин");
