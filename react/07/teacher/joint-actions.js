const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === t);
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// как будто ввели адрес в строке браузера
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
__expect("h1", "Кофейня");
link("Меню").click();
// ── WAIT ──
__expect("nav a.active", "Меню");
__count("li a", 3);
link("Раф").click();
// ── WAIT ──
__expect("h2", "Раф");
__expect(".price", "280 сом");
go("/menu/99");
// ── WAIT ──
__expect(".muted", "Нет такого напитка");
go("/abc");
// ── WAIT ──
__expect("h2", "Страница не найдена");
link("На главную").click();
// ── WAIT ──
__expect("nav a.active", "Главная");
link("Меню").click();
// ── WAIT ──
link("Латте").click();
// ── WAIT ──
btn("← К меню").click();
// ── WAIT ──
__expect("h1", "Меню");
link("Раф").click();
// ── WAIT ──
btn("Заказать").click();
// ── WAIT ──
__expect("h2", "Спасибо за заказ!");
