const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
const field = (label) => [...document.querySelectorAll("label")].find((l) => l.textContent.trim().startsWith(label)).querySelector("input, select");
// ── HELPERS END ──
__count("li", 6);
btn("Фантастика").click();
// ── WAIT ──
btn("По рейтингу").click();
// ── WAIT ──
__expect("li", "Начало (2010)");
btn("Все").click();
// ── WAIT ──
__count("li", 6);
__expect("li", "Зелёная миля (1999)");
link("Зелёная миля").click();
// ── WAIT ──
__expect(".rating", "★ 9.1");
btn("☆ В избранное").click();
// ── WAIT ──
__expect("nav a:nth-child(2)", "Избранное (1)");
// ── RELOAD ──
__expect("nav a:nth-child(2)", "Избранное (1)");
link("Избранное").click();
// ── WAIT ──
__count("li", 1);
link("Зелёная миля").click();
// ── WAIT ──
btn("★ В избранном").click();
// ── WAIT ──
link("Избранное").click();
// ── WAIT ──
__expect(".empty", "Пока пусто");
link("+ Фильм").click();
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__count(".error", 3);
type(field("Название"), "Дюна");
type(field("Год"), "2021");
type(field("Жанр"), "sci-fi");
type(field("Рейтинг"), "8.1");
// ── WAIT ──
__count(".error", 0);
btn("Добавить").click();
// ── WAIT ──
__expect("h2", "Дюна");
__expect(".rating", "★ 8.1");
link("О проекте").click();
// ── WAIT ──
__expect(".stats", "Фильмов: 7 · в избранном: 0");
go("/zzz");
// ── WAIT ──
__expect("h2", "Страница не найдена");
