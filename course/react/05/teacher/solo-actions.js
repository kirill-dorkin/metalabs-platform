const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 1 ──
__seen("Загрузка", "Загрузка…");
// ── STEP 2 AFTER 1 ──
__count("li", 4);
__see("li", "Айпери · Бишкек");
// ── STEP 3 AFTER 2 ──
type($("input"), "ай");
// ── WAIT ──
__count("li", 2);
// ── STEP 4 AFTER 3 ──
__expect("title", "Найдено: 2");
// ── STEP 5 ──
// ── WAIT 2000 ──
__expect(".timer", "На странице: 2 с");
// ── STEP 6 AFTER 5 ──
btn("Скрыть таймер").click();
// ── WAIT ──
__count(".timer", 0);
// ── STEP 7 AFTER 1 ──
btn("Обновить").click();
// ── WAIT ──
// ── STEP 8 AFTER 3 ──
type($("input"), "zzz");
// ── WAIT ──
__expect(".empty", "Никого не нашли");
