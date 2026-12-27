const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
const row = (t) => [...document.querySelectorAll(".catalog li")].find((li) => li.textContent.startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const key = (k) => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true }));
const star = (t) => [...row(t).querySelectorAll("button")].find((b) => /[☆★]/.test(b.textContent));
// ── HELPERS END ──
// ── STEP 2 ──
__count(".catalog li", 4);
// ── STEP 3 AFTER 2 ──
type(document.querySelector("input"), "ла");
// ── WAIT 400 ──
__count(".catalog li", 1);
type(document.querySelector("input"), "");
// ── WAIT 400 ──
// ── STEP 4 AFTER 2 ──
star("Наушники").click();
// ── WAIT ──
star("Лампа").click();
// ── WAIT ──
// ── RELOAD ──
__expect(".favs", "★ 2");
// ── STEP 5 ──
key("/");
// ── WAIT ──
__count("input:focus", 1);
// ── STEP 6 AFTER 2 ──
btn("Наушники").click();
// ── WAIT ──
__count("body > .overlay", 1);
__count(".specs li", 2);
// ── STEP 7 AFTER 6 ──
__count("body > .overlay", 1);
key("Escape");
// ── WAIT ──
__count(".overlay", 0);
// ── STEP 8 AFTER 6 ──
btn("Колонка").click();
// ── WAIT ──
__expect(".fallback", "Не удалось показать товар");
// ── STEP 9 AFTER 6 ──
btn("Закрыть").click();
// ── WAIT ──
btn("Uno").click();
// ── WAIT ──
__expect(".error", "Ошибка: HTTP 404");
btn("Повторить").click();
// ── WAIT ──
__expect(".error", "Ошибка: HTTP 404");
// ── STEP 10 AFTER 6 ──
__expect(".recent", "Недавно: Uno, Колонка, Наушники");
