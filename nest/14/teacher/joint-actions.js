const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".tasks li")].find((li) => li.textContent.includes(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── WAIT 300 ──
__count(".tasks li", 2);
__expect(".count", "Готово: 0 из 2");
type(document.querySelector("input[type=text]"), "Купить домен");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__count(".tasks li", 3);
type(document.querySelector("input[type=text]"), "ab");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 300 ──
__expect("p.error", "title: от 3 до 80 символов");
row("Сверстать главную").querySelector("input").click();
// ── WAIT 400 ──
__count("li.done", 1);
row("Подключить API").querySelector("button").click();
// ── WAIT 400 ──
__count(".tasks li", 2);
__expect(".count", "Готово: 1 из 2");
