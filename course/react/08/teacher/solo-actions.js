const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.includes(t));
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 1 ──
__count("ul li", 4);
__count("ul li button", 4, "☆");
__see("ul li", "Интерстеллар (2014)");
// ── STEP 2 AFTER 1 ──
row("Интерстеллар").querySelector("button").click();
// ── WAIT ──
row("Начало").querySelector("button").click();
// ── WAIT ──
__expect(".count", "В избранном: 2");
__count("ul li button", 2, "★");
// ── STEP 3 AFTER 2 ──
__ok("в localStorage, ключ favorites, два номера", () => { const s = localStorage.getItem("favorites"); return JSON.parse(s ?? "[]").length === 2 || "сохранено: " + s; });
// ── STEP 5 AFTER 2 ──
$('input[type="checkbox"]').click();
// ── WAIT ──
__count("ul li", 2);
// ── STEP 4 AFTER 3 ──
// ── RELOAD ──
__expect(".count", "В избранном: 2");
__count("ul li button", 2, "★");
// ── STEP 6 ──
type($("select"), "2");
type($('input[type="number"]'), "5");
type($("textarea"), "Смеш");
// ── WAIT ──
__expect(".error", "Минимум 5 символов");
__count("button[disabled]", 1, "Отправить");
type($("textarea"), "Смешно и тепло");
// ── WAIT ──
btn("Отправить").click();
// ── WAIT ──
__see(".reviews li", "1+1 — 5★: Смешно и тепло");
__value("textarea", "");
// ── STEP 7 AFTER 6 ──
// ── RELOAD ──
__count(".reviews li", 1);
// ── STEP 8 AFTER 2 6 ──
btn("Очистить всё").click();
// ── WAIT ──
__expect(".count", "В избранном: 0");
__count(".reviews li", 0);
// ── RELOAD ──
__expect(".count", "В избранном: 0");
__count(".reviews li", 0);
