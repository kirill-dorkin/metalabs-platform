const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".notes li")].find((li) => li.textContent.includes(t));
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent.trim() === label).click();
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 1 ──
// ── WAIT 300 ──
__count(".notes li", 1);
__see(".notes li", "Купить подарок");
// ── STEP 8 AFTER 1 ──
__expect(".count", "Заметок: 1");
// ── STEP 2 AFTER 1 ──
type($("input"), "Позвонить маме");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 600 ──
__count(".notes li", 2);
__value("input", "");
// ── STEP 3 AFTER 2 ──
type($("input"), "Очень длинная заметка, больше тридцати символов");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__see(".error", "Слишком длинно: максимум 30");
// ── STEP 4 AFTER 2 ──
press("Позвонить маме", "📌");
// ── WAIT 50 ──
__first(".notes li", "Позвонить маме");
__count("li.pinned", 1);
// ── WAIT 600 ──
__first(".notes li", "Позвонить маме");
// ── STEP 5 AFTER 1 ──
press("Купить подарок", "✎");
// ── WAIT ──
type($(".notes input"), "Купить торт");
// ── WAIT ──
btn("Сохранить").click();
// ── WAIT 400 ──
__see(".notes li", "Купить торт");
// ── STEP 6 AFTER 1 2 ──
press("Купить", "✕");
// ── WAIT 50 ──
// ── STEP 7 AFTER 6 ──
__count("li.saving", 1);
__count(".notes button[disabled]", 1, "✕");
// ── STEP 6 AFTER 1 2 ──
// ── WAIT 600 ──
__count(".notes li", 1);
// ── STEP 8 AFTER 1 6 ──
__expect(".count", "Заметок: 1");
