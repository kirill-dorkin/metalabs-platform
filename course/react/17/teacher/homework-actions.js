const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const row = (t) => [...document.querySelectorAll(".habits li")].find((li) => li.textContent.startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const search = () => document.querySelector('input[placeholder="Поиск"]');
// ── HELPERS END ──
// ── WAIT 300 ──
__expect(".today", "Сегодня: 1");
__expect("title", "Мои привычки · Привычки");
type(search(), "чт");
// ── WAIT 400 ──
__count(".habits li", 1);
type(search(), "");
// ── WAIT 400 ──
btn("По прогрессу").click();
// ── WAIT ──
__expect(".habits li a", "Зарядка");
__expect(".habits li:nth-child(2) a", "Вода 2 литра");
row("Чтение").querySelector("button").click();
// ── WAIT 50 ──
__expect(".today", "Сегодня: 2");
// ── WAIT 700 ──
link("Статистика").click();
// ── WAIT ──
__expect("title", "Статистика · Привычки");
__expect(".stat span", "Вода 2 литра — 43%");
btn("Новая неделя").click();
// ── WAIT ──
btn("Да").click();
// ── WAIT 400 ──
__expect(".checks", "Отметок за неделю: 0");
__expect(".today", "Сегодня: 0");
btn("🌙").click();
// ── WAIT ──
__count("body.dark", 1);
// ── RELOAD ──
// ── WAIT 300 ──
__count("body.dark", 1);
__expect(".today", "Сегодня: 0");
