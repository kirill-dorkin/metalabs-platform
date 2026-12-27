const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
// поле формы: по подписи (label), по placeholder или name; иначе по порядку из ТЗ
const FIELDS = ["Название", "Год", "Жанр", "Рейтинг"];
const field = (label) => {
  const all = [...document.querySelectorAll("form input, form select")];
  const said = (el) => [...(el.labels || [])].map((l) => l.textContent).join(" ") + " " + (el.placeholder || "");
  return all.find((el) => said(el).toLowerCase().includes(label.toLowerCase())) || all[FIELDS.indexOf(label)];
};
// ── HELPERS END ──
// ── STEP 1 ──
__see("header", "Кинотека");
// ── STEP 2 AFTER 1 ──
__count("li", 6);
type(document.querySelector('input[placeholder="Поиск"]'), "нач");
// ── WAIT ──
__count("li", 1);
type(document.querySelector('input[placeholder="Поиск"]'), "");
// ── WAIT ──
// ── STEP 3 AFTER 2 ──
btn("Фантастика").click();
// ── WAIT ──
btn("По рейтингу").click();
// ── WAIT ──
__first("li", "Начало (2010)");
btn("Все").click();
// ── WAIT ──
__count("li", 6);
__first("li", "Зелёная миля (1999)");
// ── STEP 4 AFTER 2 ──
go("/movie/42");
// ── WAIT ──
__see("main", "Фильм не найден");
go("/");
// ── WAIT ──
link("Зелёная миля").click();
// ── WAIT ──
__expect(".rating", "★ 9.1");
__expect("title", "Зелёная миля");
// ── STEP 5 AFTER 4 ──
btn("☆ В избранное").click();
// ── WAIT ──
__see("button", "★ В избранном");
// ── STEP 6 AFTER 5 ──
__see("nav a", "Избранное (1)");
// ── RELOAD ──
__see("nav a", "Избранное (1)");
// ── STEP 7 AFTER 5 6 ──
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
// ── STEP 8 ──
link("+ Фильм").click();
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__count(".error", 3);
// ── STEP 9 AFTER 8 ──
type(field("Название"), "Дюна");
// ── WAIT ──
type(field("Год"), "2021");
// ── WAIT ──
type(field("Жанр"), "sci-fi");
// ── WAIT ──
type(field("Рейтинг"), "8.1");
// ── WAIT ──
__count(".error", 0);
btn("Добавить").click();
// ── WAIT ──
__expect("h2", "Дюна");
__expect(".rating", "★ 8.1");
// ── STEP 10 AFTER 7 9 ──
link("О проекте").click();
// ── WAIT ──
__expect(".stats", "Фильмов: 7 · в избранном: 0");
go("/zzz");
// ── WAIT ──
__expect("h2", "Страница не найдена");
