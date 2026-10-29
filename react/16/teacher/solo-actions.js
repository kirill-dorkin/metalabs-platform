const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".notes li")].find((li) => li.textContent.includes(t));
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── WAIT 300 ──
__count(".notes li", 1);
type(document.querySelector("input"), "Позвонить маме");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 600 ──
__count(".notes li", 2);
type(document.querySelector("input"), "Очень длинная заметка, больше тридцати символов");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__expect(".error", "Слишком длинно: максимум 30");
press("Позвонить маме", "📌");
// ── WAIT 50 ──
__expect(".notes li span", "Позвонить маме");
// ── WAIT 600 ──
press("Купить подарок", "✎");
// ── WAIT ──
type(document.querySelector("input.edit"), "Купить торт");
// ── WAIT ──
btn("Сохранить").click();
// ── WAIT 400 ──
__count(".notes li", 2);
press("Купить торт", "✕");
// ── WAIT 50 ──
__count("li.saving", 1);
// ── WAIT 600 ──
__count(".notes li", 1);
__expect(".count", "Заметок: 1");
