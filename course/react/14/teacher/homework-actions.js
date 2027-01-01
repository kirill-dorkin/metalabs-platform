const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
const row = (t) => [...document.querySelectorAll(".catalog li")].find((li) => li.textContent.includes(t));
const star = (t) => [...row(t).querySelectorAll("button")].find((b) => /[☆★]/.test(b.textContent));
const open = (t) => [...row(t).querySelectorAll("button")].find((b) => b.textContent.includes(t)).click();
// ── HELPERS END ──
// ── STEP 1 ──
__expect("h1", "Каталог");
__expect(".favs", "★ 0");
// ── STEP 2 ──
__seen("Загрузка…");
__count(".status", 0);
__count(".catalog li", 4);
__first(".catalog .title", "Наушники: 2500 сом");
__count(".catalog .title", 1, "Uno: 450 сом");
// ── STEP 3 AFTER 2 ──
__expect(".favs", "★ 0");
star("Наушники").click();
// ── WAIT ──
star("Лампа").click();
// ── WAIT ──
__expect(".favs", "★ 2");
star("Лампа").click();
// ── WAIT ──
// ── RELOAD ──
__expect(".favs", "★ 1");
__count(".catalog li", 1, "★");
__ok("звезда у Наушников", () => /★/.test(row("Наушники").textContent));
// ── STEP 4 AFTER 2 ──
__count(".overlay", 0);
open("Наушники");
// ── WAIT ──
__count("body > .overlay", 1);
__expect(".modal h2", "Наушники");
__see(".modal p", "2500 сом");
document.querySelector(".modal p").click();
// ── WAIT ──
__count("body > .overlay", 1);
document.querySelector(".overlay").click();
// ── WAIT ──
__count(".overlay", 0);
open("Лампа");
// ── WAIT ──
__expect(".modal h2", "Лампа");
btn("Закрыть").click();
// ── WAIT ──
__count(".overlay", 0);
// ── STEP 5 AFTER 4 ──
open("Наушники");
// ── WAIT ──
__count(".specs li", 2);
__first(".specs li", "30 часов без зарядки");
btn("Закрыть").click();
// ── WAIT ──
open("Лампа");
// ── WAIT ──
__count(".specs li", 2);
__first(".specs li", "Тёплый свет");
btn("Закрыть").click();
// ── WAIT ──
// ── STEP 6 AFTER 5 ──
open("Колонка");
// ── WAIT ──
__expect(".fallback", "Не удалось показать: Колонка");
__expect(".modal h2", "Колонка");
__count(".catalog li", 4);
btn("Закрыть").click();
// ── WAIT ──
open("Наушники");
// ── WAIT ──
__count(".fallback", 0);
__count(".specs li", 2);
btn("Закрыть").click();
// ── WAIT ──
// ── STEP 7 AFTER 5 ──
open("Uno");
// ── WAIT ──
__expect(".error", "Ошибка: HTTP 404");
__count(".fallback", 0);
btn("Закрыть").click();
// ── WAIT ──
