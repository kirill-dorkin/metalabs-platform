const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const form = () => document.querySelectorAll("form input");
// ── HELPERS END ──
// ── STEP 1 ──
// ── WAIT 600 ──
__seen('class="skeleton"', "серые полоски skeleton, пока список грузится");
__count(".skeleton", 0);
// ── STEP 2 ──
__count('button[aria-label^="Отметить"]', 3);
__count('button[aria-label="Сменить тему"]', 1);
// ── STEP 3 ──
type(form()[0], "Йога");
// ── WAIT ──
type(form()[1], "3");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 700 ──
__see(".toast", "Привычка добавлена");
__see(".habits li", "Йога");
// ── STEP 4 AFTER 3 ──
type(form()[0], "Й");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__see(".toast.error", "Название слишком короткое");
// ── STEP 6 ──
link("Статистика").click();
// ── WAIT ──
btn("Новая неделя").click();
// ── WAIT ──
__count(".overlay", 1);
document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
// ── WAIT ──
__count(".overlay", 0);
// ── STEP 7 ──
btn("Демо-данные").click();
// ── WAIT 400 ──
__expect(".goals", "Выполнено целей: 1 из 3");
// ── STEP 7 AFTER 3 ──
__see(".toast", "Демо-данные загружены");
