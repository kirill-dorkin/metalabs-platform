const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 2 AFTER 1 ──
__see(".preview", "Без названия");
// ── STEP 1 ──
type($("input"), "Лампа");
// ── WAIT ──
__value("input", "Лампа");
// ── STEP 2 AFTER 1 ──
__see(".preview", "Лампа");
// ── STEP 3 AFTER 1 2 ──
__see(".preview", "Лампа · 0 сом");
type($('input[type="number"]'), "900");
// ── WAIT ──
__value('input[type="number"]', "900");
__see(".preview", "Лампа · 900 сом");
// ── STEP 4 AFTER 1 2 3 ──
__see(".preview", "под заказ");
$('input[type="checkbox"]').click();
// ── WAIT ──
__see(".preview", "Лампа · 900 сом · в наличии");
// ── STEP 5 AFTER 1 2 ──
type($("textarea"), "Тёплый свет");
// ── WAIT ──
__expect(".counter", "11 / 200");
__see(".preview", "Лампа");
// ── RELOAD ──
// ── STEP 6 AFTER 1 3 ──
__count(".error", 0);
btn("Добавить").click();
// ── WAIT ──
__see(".error", "Минимум 2 буквы");
__see(".error", "Цена больше 0");
type($("input"), " Л ");
// ── WAIT ──
type($('input[type="number"]'), "0");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__see(".error", "Минимум 2 буквы");
__see(".error", "Цена больше 0");
__count("li", 0);
__ok("страница при отправке не перезагружается", () => { let reload = false; const look = (e) => { reload = !e.defaultPrevented; }; document.addEventListener("submit", look); btn("Добавить").click(); document.removeEventListener("submit", look); return !reload || "форма отправилась, и страница перезагрузилась"; });
type($("input"), "Лампа");
// ── WAIT ──
type($('input[type="number"]'), "900");
// ── WAIT ──
__count(".error", 0);
// ── STEP 7 AFTER 1 3 6 ──
btn("Добавить").click();
// ── WAIT ──
__count("li", 1);
__see("li", "Лампа: 900 сом");
__value("input", "");
__count(".error", 0);
type($("input"), "Мышь");
// ── WAIT ──
type($('input[type="number"]'), "450");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__count("li", 2);
// ── STEP 8 AFTER 7 ──
__expect(".total", "Товаров: 2, на сумму 1350 сом");
