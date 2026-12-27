const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === t);
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// как будто ввели адрес в строке браузера
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
// ── STEP 2 ──
__see("nav a", "Меню");
// ── STEP 1 ──
__expect("h1", "Кофейня");
// ── STEP 3 AFTER 2 ──
link("Меню").click();
// ── WAIT ──
__expect("nav a.active", "Меню");
__count("li a", 3);
// ── STEP 4 AFTER 2 3 ──
link("Раф").click();
// ── WAIT ──
__expect("h2", "Раф");
__expect(".price", "280 сом");
// ── STEP 5 AFTER 2 4 ──
go("/menu/99");
// ── WAIT ──
__expect(".muted", "Нет такого напитка");
// ── STEP 6 AFTER 2 ──
go("/abc");
// ── WAIT ──
__expect("h2", "Страница не найдена");
link("На главную").click();
// ── WAIT ──
__expect("nav a.active", "Главная");
// ── STEP 7 AFTER 2 3 4 ──
link("Меню").click();
// ── WAIT ──
link("Латте").click();
// ── WAIT ──
btn("← К меню").click();
// ── WAIT ──
__expect("h1", "Меню");
// ── STEP 8 AFTER 2 3 4 ──
go("/menu/2");
// ── WAIT ──
btn("Заказать").click();
// ── WAIT ──
__expect("h2", "Спасибо за заказ!");
