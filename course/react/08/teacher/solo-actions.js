const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.includes(t));
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
__count("ul li", 4);
row("Интерстеллар").querySelector("button").click();
// ── WAIT ──
row("Начало").querySelector("button").click();
// ── WAIT ──
__expect(".count", "В избранном: 2");
// ── RELOAD ──
__expect(".count", "В избранном: 2");
__expect("ul li button", "★");
$('input[type="checkbox"]').click();
// ── WAIT ──
__count("ul li", 2);
type($("select"), "2");
type($("textarea"), "Смеш");
// ── WAIT ──
__expect(".error", "Минимум 5 символов");
type($("textarea"), "Смешно и тепло");
// ── WAIT ──
btn("Отправить").click();
// ── WAIT ──
__expect(".reviews li", "1+1 — 5★: Смешно и тепло");
// ── RELOAD ──
__count(".reviews li", 1);
btn("Очистить всё").click();
// ── WAIT ──
// ── RELOAD ──
__expect(".count", "В избранном: 0");
__count(".reviews li", 0);
