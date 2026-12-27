const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll(".menu li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
// ── STEP 1 ──
btn("О нас").click();
// ── WAIT ──
__expect(".info", "Работаем с 8:00");
// ── STEP 2 ──
btn("+1 чашка").click();
// ── WAIT ──
btn("+1 чашка").click();
// ── WAIT ──
// ── RELOAD ──
__expect(".cups", "Выпито чашек: 2");
// ── STEP 3 ──
__count(".menu li", 3);
// ── STEP 4 AFTER 3 ──
__expect(".promo", "Второй латте — за полцены");
// ── STEP 5 AFTER 3 ──
row("Раф").querySelector("button").click();
// ── WAIT ──
__expect(".modal h2", "Раф");
__count("body > .overlay", 1);
__count("main .overlay", 0);
// ── STEP 6 AFTER 5 ──
document.body.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
// ── WAIT ──
__count(".overlay", 0);
// ── STEP 8 AFTER 7 ──
__expect(".rating", "★★★★★");
btn("Сломать рейтинг").click();
// ── WAIT ──
// ── STEP 7 ──
__expect(".fallback", "Отзывы временно недоступны");
