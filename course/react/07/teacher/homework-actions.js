const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
__count("li", 4);
btn("Сначала дешёвые").click();
// ── WAIT ──
__expect("li", "Uno — 450 сом");
link("Наушники").click();
// ── WAIT ──
__expect(".price", "2500 сом");
btn("В корзину").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
go("/product/99");
// ── WAIT ──
__expect(".muted", "Товар не найден");
link("В каталог").click();
// ── WAIT ──
link("Лампа").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
__expect("nav a:last-child", "Корзина (3)");
link("Корзина").click();
// ── WAIT ──
__count("li", 2);
__expect(".total", "Итого: 5900 сом");
row("Лампа").querySelector("button").click();
// ── WAIT ──
__expect(".total", "Итого: 5000 сом");
btn("Оформить").click();
// ── WAIT ──
__expect("h1", "Каталог");
__expect("nav a:last-child", "Корзина (0)");
go("/cart");
// ── WAIT ──
__expect(".empty", "Корзина пуста");
go("/zzz");
// ── WAIT ──
__expect("h2", "Страница не найдена");
