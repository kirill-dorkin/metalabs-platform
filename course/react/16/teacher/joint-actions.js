const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".items li")].find((li) => li.textContent.startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── WAIT 300 ──
__count(".items li", 2);
type(document.querySelector("input"), "Сыр");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 50 ──
__expect(".saving", "Сохраняем…");
__count("button[disabled]", 1);
// ── WAIT 600 ──
__count(".items li", 3);
type(document.querySelector("input"), "");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__expect(".error", "Пустое название");
row("Хлеб").querySelectorAll("button")[0].click();
// ── WAIT 400 ──
__count("li.bought", 1);
row("Молоко").querySelectorAll("button")[1].click();
// ── WAIT 50 ──
__count(".items li", 2);
// ── WAIT 600 ──
type(document.querySelector("input"), "Масло");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 600 ──
__count(".items li", 3);
// ── RELOAD ──
// ── WAIT 300 ──
__count(".items li", 3);
__count("li.bought", 1);
