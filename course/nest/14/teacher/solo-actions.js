const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".books li")].find((li) => li.textContent.includes(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── WAIT 300 ──
__count(".books li", 3);
type(document.querySelector("input[name=title]"), "Плаха");
type(document.querySelector("input[name=author]"), "А");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 300 ──
__expect("p.error", "author: от 2 до 60 символов");
type(document.querySelector("input[name=author]"), "Чингиз Айтматов");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__count(".books li", 4);
__expect(".count", "Книг: 4");
type(document.querySelector("input.search"), "Айтматов");
// ── WAIT ──
btn("Найти").click();
// ── WAIT 400 ──
__count(".books li", 3);
row("Плаха").querySelector("button").click();
// ── WAIT 400 ──
__count(".books li", 2);
__expect(".count", "Книг: 2");
