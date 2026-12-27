const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".items li")].find((li) => li.textContent.startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent.trim() === label).click();
// ── HELPERS END ──
// ── STEP 1 ──
// ── WAIT 300 ──
__count(".items li", 2);
// ── STEP 2 ──
type(document.querySelector("input"), "Сыр");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 50 ──
// ── STEP 3 AFTER 2 ──
__expect(".saving", "Сохраняем…");
__count("form button[disabled]", 1);
// ── WAIT 600 ──
// ── STEP 2 ──
__see(".items li", "Сыр");
// ── STEP 4 ──
type(document.querySelector("input"), "");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__expect(".error", "Пустое название");
// ── STEP 5 AFTER 1 ──
press("Хлеб", "✓");
// ── WAIT 400 ──
__count("li.bought", 1, "Хлеб");
// ── STEP 6 AFTER 1 ──
press("Молоко", "✕");
// ── WAIT 50 ──
__count(".items li", 0, "Молоко");
// ── WAIT 600 ──
// ── STEP 7 AFTER 2 ──
type(document.querySelector("input"), "Масло");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 600 ──
__see(".items li", "Масло");
__value("input", "");
// ── STEP 8 AFTER 2 5 6 7 ──
// ── RELOAD ──
// ── WAIT 300 ──
__count(".items li", 3);
__count("li.bought", 1, "Хлеб");
