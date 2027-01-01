const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
// ввод в управляемое поле: настоящий setter + событие (как при наборе)
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 6 ──
__expect(".error", "Введите имя");
btn("Заказать").click();
// ── WAIT ──
__count("li", 0);
// ── STEP 1 ──
type($("input"), "Айпери");
// ── WAIT ──
__expect(".hello", "Привет, Айпери!");
// ── STEP 2 ──
type($("select"), "Раф");
// ── WAIT ──
__value("select", "Раф");
// ── STEP 2 AFTER 1 ──
__expect(".hello", "Привет, Айпери!");
// ── STEP 4 ──
$('input[type="checkbox"]').click();
// ── WAIT ──
__count('input[type="checkbox"]:checked', 1);
$('input[type="checkbox"]').click();
// ── WAIT ──
__count('input[type="checkbox"]:checked', 0);
// ── STEP 5 ──
type($("textarea"), "Без пенки");
// ── WAIT ──
__expect(".counter", "9 / 100");
// ── STEP 3 ──
type($('input[type="number"]'), "3");
// ── WAIT ──
__value('input[type="number"]', "3");
// ── STEP 6 AFTER 1 3 ──
type($('input[type="number"]'), "0");
// ── WAIT ──
__expect(".error", "Минимум 1 чашка");
__count("button:disabled", 1, "Заказать");
type($("input"), " ");
// ── WAIT ──
__count(".error", 2);
__see(".error", "Введите имя");
__see(".error", "Минимум 1 чашка");
// ── RELOAD ──
// ── STEP 7 AFTER 1 2 3 ──
type($("input"), "Айпери");
// ── WAIT ──
type($('input[type="number"]'), "2");
// ── WAIT ──
type($("select"), "Раф");
// ── WAIT ──
btn("Заказать").click();
// ── WAIT ──
__count("li", 1);
// ── STEP 8 AFTER 1 4 5 7 ──
__expect(".hello", "Привет, гость!");
__expect(".counter", "0 / 100");
__value("select", "Латте");
__value('input[type="number"]', "1");
type($("input"), "Нурлан");
// ── WAIT ──
$('input[type="checkbox"]').click();
// ── WAIT ──
btn("Заказать").click();
// ── WAIT ──
__count("li", 2);
type($("input"), "Тест");
// ── WAIT ──
btn("Очистить").click();
// ── WAIT ──
__expect(".hello", "Привет, гость!");
__count("li", 2);
