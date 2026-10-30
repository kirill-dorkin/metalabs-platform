const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
__count("li", 6);
__expect("title", "Каталог · 6");
type(document.querySelector("input"), "ка");
// ── WAIT ──
__count("li", 1);
__expect("li", "Колонка — 3200 сом");
type(document.querySelector("input"), "");
// ── WAIT ──
btn("Сначала дешёвые").click();
// ── WAIT ──
__expect("li", "Uno — 450 сом");
btn("Наушники").click();
// ── WAIT ──
__expect(".details", "Беспроводные, 30 часов без зарядки");
__count("li.selected", 1);
btn("Колонка").click();
// ── WAIT ──
__expect(".details", "Описание недоступно");
btn("Чайник").click();
// ── WAIT 1 ──
btn("Лампа").click();
// ── WAIT ──
__expect(".details", "Настольная, тёплый свет");
