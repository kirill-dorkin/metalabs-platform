const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
// ввод в управляемое поле: настоящий setter + событие (как при наборе)
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
__expect(".error", "Введите имя");
btn("Заказать").click();
// ── WAIT ──
__count("li", 0);
type($("input"), "Айпери");
// ── WAIT ──
__expect(".hello", "Привет, Айпери!");
type($("textarea"), "Без пенки");
// ── WAIT ──
__expect(".counter", "9 / 100");
type($('input[type="number"]'), "0");
// ── WAIT ──
__expect(".error", "Минимум 1 чашка");
type($('input[type="number"]'), "2");
type($("select"), "Раф");
// ── WAIT ──
__count(".error", 0);
btn("Заказать").click();
// ── WAIT ──
__count("li", 1);
__expect(".hello", "Привет, гость!");
__expect(".counter", "0 / 100");
type($("input"), "Нурлан");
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
