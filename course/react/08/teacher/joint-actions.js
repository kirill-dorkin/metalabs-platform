const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
// ── STEP 2 ──
__count("main", 1);
// ── STEP 1 ──
__see("header", "Кинотека");
link("О проекте").click();
// ── WAIT ──
__expect("h1", "О проекте");
link("Фильмы").click();
// ── WAIT ──
// ── STEP 3 ──
__seen("Загрузка…");
// ── STEP 4 AFTER 2 ──
__count("li", 6);
// ── STEP 5 AFTER 4 ──
btn("Фантастика").click();
// ── WAIT ──
__count("li", 2);
__first("li", "Интерстеллар (2014)");
__ok("адрес /?genre=sci-fi", () => location.search === "?genre=sci-fi" || "адрес " + location.pathname + location.search);
// ── STEP 6 AFTER 4 5 ──
btn("Все").click();
// ── WAIT ──
type(document.querySelector("input"), "нач");
// ── WAIT ──
__count("li", 1);
__first("li", "Начало (2010)");
type(document.querySelector("input"), "");
// ── WAIT ──
// ── STEP 7 AFTER 4 ──
link("Зелёная миля").click();
// ── WAIT ──
__expect(".rating", "★ 9.1");
// ── STEP 8 AFTER 7 ──
__expect("title", "Зелёная миля");
// ── STEP 7 AFTER 4 ──
go("/movie/42");
// ── WAIT ──
__expect(".muted", "Фильм не найден");
// ── STEP 8 AFTER 7 ──
go("/nope");
// ── WAIT ──
__expect("h2", "Страница не найдена");
