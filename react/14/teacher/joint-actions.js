const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".menu li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
btn("О нас").click();
// ── WAIT ──
__expect(".info", "Работаем с 8:00");
btn("+1 чашка").click();
// ── WAIT ──
btn("+1 чашка").click();
// ── WAIT ──
// ── RELOAD ──
__expect(".cups", "Выпито чашек: 2");
__count(".menu li", 3);
__expect(".promo", "Второй латте — за полцены");
row("Раф").querySelector("button").click();
// ── WAIT ──
__expect(".modal h2", "Раф");
__count("body > .overlay", 1);
__count("main .overlay", 0);
window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" }));
// ── WAIT ──
__count(".overlay", 0);
__expect(".rating", "★★★★★");
btn("Сломать рейтинг").click();
// ── WAIT ──
__expect(".fallback", "Отзывы временно недоступны");
__count(".menu li", 3);
