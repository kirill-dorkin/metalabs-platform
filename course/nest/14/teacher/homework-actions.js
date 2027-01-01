const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".products li")].find((li) => li.textContent.includes(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── WAIT 300 ──
__expect(".total", "Товаров: 7");
__count(".products li", 5);
__first(".products li", "MacBook Air");
__see(".products li", "000 сом");
__expect(".page", "Стр. 1 из 2");
__count("button[disabled]", 1);
btn("Вперёд").click();
// ── WAIT 300 ──
__count(".products li", 2);
__expect(".page", "Стр. 2 из 2");
__count("button[disabled]", 1);
type(document.querySelector("input.search"), " book ");
// ── WAIT ──
btn("Найти").click();
// ── WAIT 300 ──
__count(".products li", 2);
__expect(".page", "Стр. 1 из 1");
type(document.querySelector("input[name=name]"), "Bookshelf");
type(document.querySelector("input[name=price]"), "5000");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__expect(".total", "Товаров: 3");
__see(".products li", "Bookshelf");
__value("input[name=name]", "");
__value("input[name=price]", "");
type(document.querySelector("input[name=price]"), "-5");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 300 ──
__count(".errors li", 2);
__expect(".errors li", "name: от 2 до 60 символов");
__value("input[name=price]", "-5");
type(document.querySelector("input[name=name]"), "Чехол");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 300 ──
__count(".errors li", 1);
__expect(".errors li", "price: не меньше 1");
__value("input[name=name]", "Чехол");
type(document.querySelector("input.search"), "");
// ── WAIT ──
btn("Найти").click();
// ── WAIT 300 ──
btn("Вперёд").click();
// ── WAIT 300 ──
__count(".products li", 3);
row("Bookshelf").querySelector("button").click();
// ── WAIT 400 ──
row("Acer").querySelector("button").click();
// ── WAIT 400 ──
row("Xiaomi").querySelector("button").click();
// ── WAIT 600 ──
__expect(".page", "Стр. 1 из 1");
__count(".products li", 5);
