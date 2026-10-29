const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
btn("Тема").click();
// ── WAIT ──
__count("main.dark", 1);
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
btn("+").click();
// ── WAIT ──
__expect(".notify", "Уведомлений в день: 2");
type(document.querySelector("input"), "Айпери");
// ── WAIT 50 ──
__expect(".preview", "Привет, гость");
// ── WAIT 400 ──
__expect(".preview", "Привет, Айпери");
__expect(".avatar", "А");
// ── RELOAD ──
__expect(".preview", "Привет, Айпери");
btn("Удалить аккаунт").click();
// ── WAIT ──
__count("body > .overlay", 1);
btn("Нет").click();
// ── WAIT ──
__count(".overlay", 0);
btn("Удалить аккаунт").click();
// ── WAIT ──
btn("Да").click();
// ── WAIT ──
btn("Удалить аккаунт").click();
// ── WAIT ──
window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
// ── WAIT ──
__count(".overlay", 0);
type(document.querySelector("input"), "Очень-длинное-имя");
// ── WAIT 400 ──
__expect(".fallback", "Аватар не загрузился");
type(document.querySelector("input"), "Айпери");
// ── WAIT 400 ──
btn("Попробовать снова").click();
// ── WAIT ──
__expect(".avatar", "А");
