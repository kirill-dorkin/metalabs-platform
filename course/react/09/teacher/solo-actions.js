const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 2 ──
__ok("useLang и LangProvider есть в src/LangContext.tsx", () => { const m = __mod("src/LangContext.tsx"); return (typeof m.useLang === "function" && typeof m.LangProvider === "function") || "экспортируются: " + Object.keys(m).join(", "); });
// ── STEP 3 AFTER 2 ──
__expect("h1", "Магазин");
// ── STEP 4 AFTER 2 ──
type($("select"), "en");
// ── WAIT ──
__expect("h1", "Shop");
// ── STEP 5 AFTER 4 ──
__count("li button", 2, "Add to cart");
__see("li", "Чайник");
// ── STEP 6 AFTER 4 5 ──
type($("select"), "ky");
// ── WAIT ──
btn("Себетке").click();
// ── WAIT ──
btn("Себетке").click();
// ── WAIT ──
__expect(".count", "Себетте: 2");
// ── STEP 8 AFTER 4 ──
__count('html[lang="ky"]', 1);
// ── STEP 7 AFTER 4 ──
// ── RELOAD ──
__expect("h1", "Дүкөн");
// ── STEP 8 AFTER 4 ──
type($("select"), "ru");
// ── WAIT ──
__expect("h1", "Магазин");
__count('html[lang="ru"]', 1);
