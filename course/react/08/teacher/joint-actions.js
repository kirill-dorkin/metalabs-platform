const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
__count("li", 6);
btn("Фантастика").click();
// ── WAIT ──
__count("li", 2);
__expect("li", "Интерстеллар (2014)");
btn("Все").click();
// ── WAIT ──
type(document.querySelector("input"), "нач");
// ── WAIT ──
__count("li", 1);
__expect("li", "Начало (2010)");
type(document.querySelector("input"), "");
// ── WAIT ──
link("Зелёная миля").click();
// ── WAIT ──
__expect(".rating", "★ 9.1");
__expect("title", "Зелёная миля");
go("/movie/42");
// ── WAIT ──
__expect(".muted", "Фильм не найден");
go("/nope");
// ── WAIT ──
__expect("h2", "Страница не найдена");
