const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
// ── STEP 1 ──
__see("header", "Магазин");
__see("nav a", "Корзина (0)");
// ── STEP 2 ──
__count("li", 4);
// ── STEP 3 AFTER 2 ──
btn("Сначала дешёвые").click();
// ── WAIT ──
__first("li", "Uno — 450 сом");
__ok("адрес /?sort=price", () => location.search === "?sort=price" || "адрес " + location.pathname + location.search);
// ── STEP 4 AFTER 2 ──
link("Наушники").click();
// ── WAIT ──
__expect("h2", "Наушники");
__expect(".price", "2500 сом");
// ── STEP 5 ──
go("/product/99");
// ── WAIT ──
__expect(".muted", "Товар не найден");
link("В каталог").click();
// ── WAIT ──
__expect("h1", "Каталог");
// ── RELOAD ──
// ── STEP 7 ──
go("/cart");
// ── WAIT ──
__expect(".empty", "Корзина пуста");
go("/");
// ── WAIT ──
// ── STEP 6 AFTER 2 4 ──
link("Наушники").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
go("/");
// ── WAIT ──
link("Лампа").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
__see("nav a", "Корзина (3)");
// ── STEP 7 AFTER 6 ──
link("Корзина").click();
// ── WAIT ──
__count("li", 2);
__expect(".total", "Итого: 5900 сом");
// ── STEP 8 AFTER 6 7 ──
row("Лампа").querySelector("button").click();
// ── WAIT ──
__expect(".total", "Итого: 5000 сом");
// ── STEP 9 AFTER 6 7 8 ──
btn("Оформить").click();
// ── WAIT ──
__expect("h1", "Каталог");
__see("nav a", "Корзина (0)");
// ── RELOAD ──
// ── STEP 10 ──
go("/zzz");
// ── WAIT ──
__expect("h2", "Страница не найдена");
