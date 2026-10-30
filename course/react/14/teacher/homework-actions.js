const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
const row = (t) => [...document.querySelectorAll(".catalog li")].find((li) => li.textContent.startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const key = (k) => window.dispatchEvent(new KeyboardEvent("keydown", { key: k }));
// ── HELPERS END ──
__count(".catalog li", 4);
type(document.querySelector("input"), "ла");
// ── WAIT 400 ──
__count(".catalog li", 1);
type(document.querySelector("input"), "");
// ── WAIT 400 ──
row("Наушники").querySelector(".star").click();
// ── WAIT ──
row("Лампа").querySelector(".star").click();
// ── WAIT ──
// ── RELOAD ──
__expect(".favs", "★ 2");
key("/");
// ── WAIT ──
__count("input:focus", 1);
btn("Наушники").click();
// ── WAIT ──
__count("body > .overlay", 1);
__count(".specs li", 2);
key("Escape");
// ── WAIT ──
__count(".overlay", 0);
btn("Колонка").click();
// ── WAIT ──
__expect(".fallback", "Не удалось показать товар");
btn("Закрыть").click();
// ── WAIT ──
btn("Uno").click();
// ── WAIT ──
__expect(".error", "Ошибка: HTTP 404");
btn("Повторить").click();
// ── WAIT ──
__expect(".error", "Ошибка: HTTP 404");
__expect(".recent", "Недавно: Uno, Колонка, Наушники");
