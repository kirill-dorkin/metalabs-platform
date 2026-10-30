const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const row = (t) => [...document.querySelectorAll(".habits li")].find((li) => li.textContent.startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
// ── WAIT 300 ──
__count(".habits li", 3);
__count("li.done", 1);
const inp = document.querySelectorAll("form input");
type(inp[0], "Медитация");
type(inp[1], "3");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 700 ──
__count(".habits li", 4);
row("Вода").querySelector("button").click();
// ── WAIT 50 ──
__expect(".habits li .progress", "4/7");
// ── WAIT 700 ──
__count("button[disabled]", 2);
link("Чтение").click();
// ── WAIT ──
__expect("h2", "Чтение 20 минут");
__expect(".left", "Осталось: 6");
link("Статистика").click();
// ── WAIT ──
__expect(".checks", "Отметок за неделю: 10");
__expect(".goals", "Выполнено целей: 1 из 4");
go("/zzz");
// ── WAIT ──
__expect("h2", "Страница не найдена");
