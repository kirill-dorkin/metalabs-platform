const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const form = () => document.querySelectorAll("form input");
// ── HELPERS END ──
__count(".skeleton", 0);
__count('button[aria-label^="Отметить"]', 3);
__count('button[aria-label="Сменить тему"]', 1);
type(form()[0], "Йога");
type(form()[1], "3");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 700 ──
__expect(".toast", "Привычка добавлена");
__count(".habits li", 4);
type(form()[0], "Й");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__expect(".toast.error", "Название слишком короткое");
link("Статистика").click();
// ── WAIT ──
btn("Новая неделя").click();
// ── WAIT ──
__count(".overlay", 1);
window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
// ── WAIT ──
__count(".overlay", 0);
__expect(".checks", "Отметок за неделю: 9");
btn("Демо-данные").click();
// ── WAIT 400 ──
__expect(".goals", "Выполнено целей: 1 из 3");
__expect(".toast", "Демо-данные загружены");
