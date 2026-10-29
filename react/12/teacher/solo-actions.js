const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.includes(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
type(document.querySelector("input"), "Купить хлеб");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
type(document.querySelector("input"), "Сделать ДЗ");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__count("li", 2);
row("Купить хлеб").querySelector("button").click();
// ── WAIT ──
__count("li.done", 1);
btn("Активные").click();
// ── WAIT ──
__count("li", 1);
__expect("li span", "Сделать ДЗ");
__expect(".left", "Осталось: 1");
btn("Все").click();
// ── WAIT ──
btn("Удалить выполненные").click();
// ── WAIT ──
__count("li", 1);
// ── RELOAD ──
__count("li", 1);
__expect("li span", "Сделать ДЗ");
__expect("button.active", "Все");
