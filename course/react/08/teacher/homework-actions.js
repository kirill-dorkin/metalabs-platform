const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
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
__see("header a", "О проекте");
__see("header a.active", "Фильмы");
// ── STEP 2 AFTER 1 ──
__count("li", 6);
btn("Фантастика").click();
// ── WAIT ──
__count("li", 2);
__ok("жанр в адресе: /?genre=sci-fi", () => location.search === "?genre=sci-fi" || "адрес " + location.pathname + location.search);
type(document.querySelector('input[placeholder="Поиск"]'), "НАЧ");
// ── WAIT ──
__count("li", 1);
__first("li", "Начало (2010)");
type(document.querySelector('input[placeholder="Поиск"]'), "миля");
// ── WAIT ──
__count("li", 0);
type(document.querySelector('input[placeholder="Поиск"]'), "");
// ── WAIT ──
btn("Все").click();
// ── WAIT ──
__count("li", 6);
// ── STEP 3 AFTER 2 ──
link("Зелёная миля").click();
// ── WAIT ──
__see("main", "★ 9.1");
__see("main", "Надзиратель и необычный заключённый");
__expect("title", "Зелёная миля");
go("/movie/42");
// ── WAIT ──
__see("main", "Фильм не найден");
__see("header", "Кинотека");
go("/zzz");
// ── WAIT ──
__see("main", "Страница не найдена");
__see("header", "Кинотека");
go("/");
// ── WAIT ──
// ── STEP 4 AFTER 3 ──
link("Зелёная миля").click();
// ── WAIT ──
btn("☆ В избранное").click();
// ── WAIT ──
__see("button", "★ В избранном");
link("Фильмы").click();
// ── WAIT ──
link("Начало").click();
// ── WAIT ──
btn("☆ В избранное").click();
// ── WAIT ──
btn("★ В избранном").click();
// ── WAIT ──
__see("button", "☆ В избранное");
// ── STEP 5 AFTER 4 ──
__see("header a", "Избранное (1)");
// ── RELOAD ──
__see("header a", "Избранное (1)");
link("Зелёная миля").click();
// ── WAIT ──
__see("button", "★ В избранном");
// ── STEP 6 AFTER 4 5 ──
link("Избранное").click();
// ── WAIT ──
__count("li", 1);
__first("li", "Зелёная миля (1999)");
__count("main", 0, "Пока пусто");
link("Зелёная миля").click();
// ── WAIT ──
btn("★ В избранном").click();
// ── WAIT ──
link("Избранное (0)").click();
// ── WAIT ──
__see("main", "Пока пусто");
__count("li", 0);
// ── STEP 7 AFTER 1 ──
link("+ Фильм").click();
// ── WAIT ──
__count("main", 0, "Минимум 2 символа");
btn("Добавить").click();
// ── WAIT ──
__see("main", "Минимум 2 символа");
__see("main", "Год 1900–2030");
__see("main", "Рейтинг 1–10");
type(field("Название"), "Я");
// ── WAIT ──
type(field("Год"), "20021");
// ── WAIT ──
type(field("Рейтинг"), "11");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__see("main", "Минимум 2 символа");
type(field("Название"), "Дюна");
// ── WAIT ──
type(field("Год"), "2021");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__count("main", 0, "Минимум 2 символа");
__count("main", 0, "Год 1900–2030");
__see("main", "Рейтинг 1–10");
// ── STEP 8 AFTER 2 3 7 ──
type(field("Жанр"), "sci-fi");
// ── WAIT ──
type(field("Рейтинг"), "8.1");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__see("main", "Дюна");
__see("main", "★ 8.1");
__see("main", "Добавлен вручную");
link("+ Фильм").click();
// ── WAIT ──
type(field("Название"), "Человек-оркестр");
// ── WAIT ──
type(field("Год"), "1900");
// ── WAIT ──
type(field("Жанр"), "comedy");
// ── WAIT ──
type(field("Рейтинг"), "10");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__see("main", "★ 10");
link("Фильмы").click();
// ── WAIT ──
__count("li", 8);
btn("Комедия").click();
// ── WAIT ──
__count("li", 3);
__see("li", "Человек-оркестр (1900)");
