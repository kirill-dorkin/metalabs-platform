const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const star = (i) => document.querySelectorAll("li .star")[i];
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const slash = (el) => el.dispatchEvent(new KeyboardEvent("keydown", { key: "/", bubbles: true, cancelable: true }));
// ── HELPERS END ──
// ── STEP 1 2 ──
__count("main", 1);
// ── STEP 1 ──
__count("input:focus", 1);
// ── STEP 2 AFTER 1 ──
__expect(".found", "Найдено: 5000");
// ── WAIT 350 ──
// ── STEP 3 AFTER 2 ──
__nolog("Ищем: ");
type($("input"), "Г");
// ── WAIT 60 ──
__nolog("Отобрано: 5000");
type($("input"), "Го");
// ── WAIT 60 ──
type($("input"), "Гор");
// ── WAIT 450 ──
__nolog("Ищем: Г");
__nolog("Ищем: Го");
// ── STEP 2 AFTER 1 ──
__value("input", "Гор");
__expect(".found", "Найдено: 2000");
// ── STEP 4 AFTER 2 3 ──
__count("li", 20);
__first("li", "Горы 2: Петров");
type($("input"), "zzz");
// ── WAIT 450 ──
__expect(".empty", "Ничего не найдено");
__count("li", 0);
// ── STEP 5 AFTER 3 4 ──
type($("input"), "ким");
// ── WAIT 450 ──
__count("li", 20);
__count(".empty", 0);
btn("Показать ещё").click();
// ── WAIT ──
__count("li", 40);
type($("input"), "космос 49");
// ── WAIT 450 ──
__count("li", 20);
btn("Показать ещё").click();
// ── WAIT ──
__count("li", 28);
__count("button", 0, "Показать ещё");
type($("input"), "легенды");
// ── WAIT 450 ──
__count("li", 20);
__count("button", 0, "Показать ещё");
// ── STEP 6 AFTER 4 ──
__first("li .star", "☆");
__count(".star", 0, "★");
// ── STEP 7 AFTER 6 ──
__count(".fav", 0);
// ── STEP 6 7 AFTER 4 6 ──
star(0).click();
// ── WAIT ──
star(1).click();
// ── WAIT ──
// ── STEP 6 AFTER 4 ──
__count("li .star", 2, "★");
// ── STEP 7 AFTER 6 ──
__expect(".fav", "★ 2");
// ── STEP 6 7 AFTER 4 6 ──
star(1).click();
// ── WAIT ──
// ── STEP 6 AFTER 4 ──
__count("li .star", 1, "★");
// ── STEP 7 AFTER 3 6 ──
__expect(".fav", "★ 1");
type($("input"), "ким");
// ── WAIT 450 ──
__nolog("Панель: 1");
__expect(".fav", "★ 1");
// ── STEP 8 AFTER 3 7 ──
type($("input"), "гор");
// ── WAIT 450 ──
__nolog("Панель: 1");
btn("Очистить").click();
// ── WAIT ──
__count(".fav", 0);
__count(".star", 0, "★");
__count("li .star", 20, "☆");
// ── STEP 9 AFTER 1 ──
$("input").blur();
// ── WAIT ──
slash(document.body);
// ── WAIT ──
__count("input:focus", 1);
__ok("курсор в поле: «/» печатается", () => slash($("input")));
$("input").blur();
// ── WAIT ──
__ok("курсор не в поле: сам знак «/» в поле не попадает", () => !slash(document.body));
