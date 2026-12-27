const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const row = (t) => [...document.querySelectorAll(".habits li")].find((li) => li.textContent.startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent.trim() === label).click();
const inputs = () => document.querySelectorAll("form input");
// ── HELPERS END ──
// ── STEP 3 ──
// ── WAIT 300 ──
__count(".habits li", 3);
__count("li.done", 1);
// ── STEP 1 ──
__see("header", "Привычки");
__see("nav a", "Статистика");
// ── STEP 2 ──
__ok("src/features/habits/api.ts отдаёт habitKeys и useHabits", () => { const m = __mod("src/features/habits/api.ts"); return (!!m.habitKeys && typeof m.useHabits === "function") || "есть: " + Object.keys(m).join(", "); });
// ── STEP 4 AFTER 3 ──
type(inputs()[0], "Медитация");
// ── WAIT ──
type(inputs()[1], "3");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 700 ──
__see(".habits li", "Медитация");
// ── STEP 5 AFTER 3 ──
press("Вода", "✓");
// ── WAIT 50 ──
__see(row("Вода"), "4/7");
// ── WAIT 700 ──
__count(".habits li button[disabled]", 1, "✓", row("Вода"));
// ── STEP 6 AFTER 3 ──
link("Чтение").click();
// ── WAIT ──
__expect("h2", "Чтение 20 минут");
__expect(".left", "Осталось: 6");
// ── STEP 7 AFTER 1 4 5 ──
link("Статистика").click();
// ── WAIT ──
__expect(".checks", "Отметок за неделю: 10");
__expect(".goals", "Выполнено целей: 1 из 4");
// ── STEP 8 ──
go("/zzz");
// ── WAIT ──
__expect("h2", "Страница не найдена");
