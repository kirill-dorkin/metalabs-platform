const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const inputs = () => document.querySelectorAll("form input");
// ── HELPERS END ──
// ── STEP 1 2 ──
// ── WAIT 300 ──
// ── STEP 1 ──
__seen("Загрузка…");
__count("p, div", 0, "Загрузка…");
__see("h1", "Админка");
__count("li", 3);
__first("li", "Наушники: 2500 сом");
__see("li", "Uno: 450 сом");
// ── STEP 2 ──
__see("p, div", "Товаров: 3, на сумму 3850 сом");
// ── STEP 3 AFTER 1 2 ──
type(inputs()[0], "Колонка");
// ── WAIT ──
type(inputs()[1], "3200");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 700 ──
__see("li", "Колонка: 3200 сом");
__see("p, div", "Товаров: 4, на сумму 7050 сом");
__value("form input", "");
__value(inputs()[1], "");
// ── STEP 4 AFTER 1 3 ──
type(inputs()[0], "Ч");
// ── WAIT ──
type(inputs()[1], "100");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 50 ──
__count("form button:disabled", 1);
// ── WAIT 400 ──
__see("p, div, span", "Название слишком короткое");
__value("form input", "Ч");
type(inputs()[0], "Чехол");
// ── WAIT ──
type(inputs()[1], "0");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__see("p, div, span", "Цена должна быть больше 0");
__value("form input", "Чехол");
__count("li", 4);
// ── STEP 5 AFTER 1 2 3 ──
press("Лампа", "−10%");
// ── WAIT 600 ──
__see("li", "Лампа: 810 сом");
__nolog("Сервер: GET /products");
press("Uno", "−10%");
// ── WAIT 600 ──
__see("li", "Uno: 405 сом");
press("Uno", "−10%");
// ── WAIT 600 ──
__see("li", "Uno: 365 сом");
__see("p, div", "Товаров: 4, на сумму 6875 сом");
// ── STEP 6 AFTER 1 2 3 5 ──
press("Uno", "✕");
// ── WAIT 50 ──
__count("li", 0, "Uno");
// ── WAIT 700 ──
__count("li", 3);
__see("p, div", "Товаров: 3, на сумму 6510 сом");
// ── STEP 7 AFTER 1 6 ──
press("Наушники", "✕");
// ── WAIT 50 ──
__count("li", 0, "Наушники");
// ── WAIT 200 ──
// ── WAIT 90 ──
__count("li", 1, "Наушники");
// ── WAIT 700 ──
__first("li", "Наушники");
__see("p, div, span", "Нельзя удалить: по товару есть заказы");
// ── STEP 9 AFTER 1 2 3 5 6 7 ──
__count("p", 0, "Удалён товар: Наушники");
// ── STEP 8 AFTER 1 5 ──
press("Лампа", "−10%");
// ── WAIT 50 ──
__count("li.saving", 1, "Лампа");
__count("li.saving button:disabled", 2);
__count("li button:disabled", 2);
// ── WAIT 600 ──
__see("li", "Лампа: 729 сом");
__count("li.saving", 0);
__count("li button:disabled", 0);
// ── STEP 9 AFTER 1 2 3 5 6 7 8 ──
press("Колонка", "✕");
// ── WAIT 700 ──
__see("p, div, span", "Удалён товар: Колонка");
btn("Вернуть").click();
// ── WAIT 700 ──
__see("li", "Колонка: 3200 сом");
__count("button", 0, "Вернуть");
// ── RELOAD ──
// ── WAIT 400 ──
__count("li", 3);
__see("p, div", "Товаров: 3, на сумму 6429 сом");
