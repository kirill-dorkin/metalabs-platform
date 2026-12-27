const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const row = (t) => [...document.querySelectorAll(".habits li")].find((li) => li.textContent.startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const search = () => document.querySelector('input[placeholder="Поиск"]');
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent.trim() === label).click();
// ── HELPERS END ──
// ── STEP 2 ──
// ── WAIT 300 ──
__expect(".today", "Сегодня: 1");
// ── STEP 1 ──
__expect("title", "Мои привычки · Привычки");
// ── STEP 3 ──
type(search(), "чт");
// ── WAIT 400 ──
__count(".habits li", 1);
type(search(), "");
// ── WAIT 400 ──
// ── STEP 4 ──
btn("По прогрессу").click();
// ── WAIT ──
__first(".habits li", "Зарядка");
__see(".habits li:nth-child(2)", "Вода 2 литра");
__ok("в адресе есть sort=progress", () => location.search.includes("sort=progress") || "адрес " + location.pathname + location.search);
// ── STEP 5 AFTER 2 ──
press("Чтение", "✓");
// ── WAIT 50 ──
__expect(".today", "Сегодня: 2");
// ── WAIT 700 ──
// ── STEP 6 ──
link("Статистика").click();
// ── WAIT ──
__see(".stat", "Вода 2 литра — 43%");
// ── STEP 1 ──
__expect("title", "Статистика · Привычки");
// ── STEP 7 AFTER 2 ──
btn("Новая неделя").click();
// ── WAIT ──
btn("Да").click();
// ── WAIT 400 ──
__expect(".checks", "Отметок за неделю: 0");
__expect(".today", "Сегодня: 0");
// ── STEP 8 ──
btn("🌙").click();
// ── WAIT ──
__count("body.dark", 1);
// ── STEP 9 AFTER 2 7 8 ──
// ── RELOAD ──
// ── WAIT 300 ──
__count("body.dark", 1);
__expect(".today", "Сегодня: 0");
