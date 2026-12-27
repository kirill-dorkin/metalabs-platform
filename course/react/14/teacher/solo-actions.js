const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
const key = (k) => document.body.dispatchEvent(new KeyboardEvent("keydown", { key: k, code: k, keyCode: k === "Escape" ? 27 : 0, bubbles: true }));
// ── HELPERS END ──
// ── STEP 1 ──
btn("Тема").click();
// ── WAIT ──
__count("main.dark", 1);
btn("Тема").click();
// ── WAIT ──
__count("main.dark", 0);
// ── STEP 2 ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
__expect(".notify", "Уведомлений в день: 2");
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
btn("−").click();
// ── WAIT ──
__expect(".notify", "Уведомлений в день: 0");
// ── STEP 3 ──
type($("input"), "Айпери");
// ── WAIT 50 ──
__expect(".preview", "Привет, гость");
// ── WAIT 400 ──
__expect(".preview", "Привет, Айпери");
// ── STEP 7 AFTER 3 ──
__see(".avatar", "А");
// ── STEP 4 AFTER 3 ──
// ── RELOAD ──
__expect(".preview", "Привет, Айпери");
__value("input", "Айпери");
// ── STEP 5 ──
btn("Удалить аккаунт").click();
// ── WAIT ──
__count("body > .overlay", 1);
__see(".modal", "Точно удалить?");
btn("Нет").click();
// ── WAIT ──
__count(".overlay", 0);
btn("Удалить аккаунт").click();
// ── WAIT ──
btn("Да").click();
// ── WAIT ──
__count(".overlay", 0);
// ── STEP 6 AFTER 5 ──
btn("Удалить аккаунт").click();
// ── WAIT ──
__count(".overlay", 1);
key("Escape");
// ── WAIT ──
__count(".overlay", 0);
// ── STEP 7 AFTER 3 ──
type($("input"), "Очень-длинное-имя");
// ── WAIT 400 ──
__see(".fallback", "Аватар не загрузился");
// ── STEP 8 AFTER 7 ──
type($("input"), "Айпери");
// ── WAIT 400 ──
btn("Попробовать снова").click();
// ── WAIT ──
__see(".avatar", "А");
