const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => { const all = [...document.querySelectorAll("button")]; return all.find((b) => b.textContent.trim() === t) || all.find((b) => b.textContent.includes(t)); };
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
// ── STEP 1 ──
__see("header", "Магазин");
__see("nav a.active", "Каталог");
__see("nav a", "Корзина");
// ── STEP 2 AFTER 1 ──
__expect("h1", "Каталог");
__count("li", 4);
__first("li", "Наушники: 2500 сом");
// ── STEP 3 AFTER 2 ──
btn("Сначала дешёвые").click();
// ── WAIT ──
__first("li", "Uno: 450 сом");
__ok("адрес /?sort=price", () => location.search === "?sort=price" || "адрес " + location.pathname + location.search);
btn("Сначала дешёвые").click();
// ── WAIT ──
__first("li", "Наушники: 2500 сом");
__ok("в адресе нет ?sort=price", () => location.search === "" || "адрес " + location.pathname + location.search);
// ── STEP 4 AFTER 2 ──
link("Наушники").click();
// ── WAIT ──
__expect("h2", "Наушники");
__expect(".price", "2500 сом");
__see("p", "Беспроводные, 30 часов без зарядки");
link("Каталог").click();
// ── WAIT ──
link("Лампа").click();
// ── WAIT ──
__expect("h2", "Лампа");
__expect(".price", "900 сом");
// ── STEP 5 AFTER 4 ──
go("/product/99");
// ── WAIT ──
__expect(".muted", "Товар не найден");
__see("header", "Магазин");
// ── RELOAD ──
// ── STEP 6 AFTER 1 ──
go("/zzz");
// ── WAIT ──
__expect("h2", "Страница не найдена");
__see("header", "Магазин");
link("Каталог").click();
// ── WAIT ──
__count("h2", 0);
// ── RELOAD ──
// ── STEP 7 AFTER 2 4 ──
__see("nav a", "Корзина (0)");
link("Наушники").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
__see("nav a", "Корзина (1)");
// надпись у выключенной кнопки может быть своя: «Уже в корзине»
__ok("кнопка «В корзину» выключена: товар уже там", () => { const b = btn("В корзину"); return b && !b.disabled ? "кнопка нажимается" : !!document.querySelector("button[disabled]") || "выключенной кнопки на странице нет"; });
link("Каталог").click();
// ── WAIT ──
link("Лампа").click();
// ── WAIT ──
btn("В корзину").click();
// ── WAIT ──
__see("nav a", "Корзина (2)");
// ── STEP 8 AFTER 7 ──
link("Корзина").click();
// ── WAIT ──
__count("li", 2);
__see("li", "Лампа: 900 сом");
__expect(".total", "Итого: 3400 сом");
btn("Оформить").click();
// ── WAIT ──
__expect("h1", "Каталог");
__see("nav a", "Корзина (0)");
link("Корзина").click();
// ── WAIT ──
__expect(".empty", "Корзина пуста");
__count(".total", 0);
