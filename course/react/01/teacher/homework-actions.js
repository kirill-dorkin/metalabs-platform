// ── STEP 1 ──
__expect("h1", "Витрина");
// ── STEP 2 ──
__expect(".title", "Наушники");
__expect(".price", "2500 сом");
// ── STEP 3 ──
__expect(".stock", "В наличии");
// ── STEP 4 ──
__count("p", 1, "Подарков: 2");
__count("p", 0, "Отзывов");
__ok("лишнего нуля на странице нет", () => ![...document.querySelectorAll("main, main *")].some((el) => [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim() === "0")) || "на странице лишний 0");
// ── STEP 5 ──
__expect(".rating", "Хит продаж");
// ── STEP 6 ──
__count("main > p", 1, "Доставка по Бишкеку");
__count("main > p", 1, "Привезём завтра");
// ── STEP 7 ──
__expect(".left", "Осталось: 5 шт.");
// ── STEP 8 ──
__expect("button", "В корзину");
__style("button", "backgroundColor", "#61dafb");
__style("button", "color", "#0b1a33");
// ── STEP 9 ──
__expect(".sale", "Скидка 17%");
