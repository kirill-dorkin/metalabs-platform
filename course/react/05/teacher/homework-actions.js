const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim().startsWith(t));
// ── HELPERS END ──
// ── STEP 2 ──
__count("main", 1);
// ── STEP 1 ──
__expect("h1", "Каталог");
__seen("Загрузка…");
// ── STEP 2 ──
__count(".status", 0);
// ── STEP 3 AFTER 2 ──
__count("li", 6);
__first("li", "Наушники — 2500 сом");
__see("li", "Шахматы — 1800 сом");
__nowarn('unique "key" prop');
// ── STEP 8 AFTER 2 ──
__expect("title", "Каталог · 6");
// ── STEP 5 6 7 AFTER 3 ──
__count(".details", 0);
__nolog("Детали: null");
// ── STEP 5 4 AFTER 3 ──
btn("Наушники").click();
// ── WAIT ──
// ── STEP 5 AFTER 3 ──
__see(".details", "Беспроводные, 30 часов без зарядки");
// ── STEP 2 ──
__nolog("Загружено товаров: 6");
// ── STEP 4 AFTER 3 ──
__count(".selected", 1, "Наушники");
// ── STEP 6 AFTER 5 ──
btn("Колонка").click();
// ── WAIT ──
__see(".details", "Описание недоступно");
__count("li", 6);
// ── STEP 4 AFTER 3 ──
__count(".selected", 1);
__count(".selected", 1, "Колонка");
// ── STEP 6 AFTER 5 ──
btn("Uno").click();
// ── WAIT ──
__see(".details", "Карточная игра для компании");
__ok("сообщение «Описание недоступно» ушло", () => !document.querySelector("#root").textContent.includes("Описание недоступно") || "сообщение осталось на странице");
// ── STEP 7 AFTER 5 ──
__slow("/details/2.json", 200);
btn("Чайник").click();
// ── WAIT 1 ──
btn("Лампа").click();
// ── WAIT 350 ──
__see(".details", "Настольная, тёплый свет");
// то же с ошибкой 404: проверка ignore нужна и в catch
__slow("/details/3.json", 200);
btn("Колонка").click();
// ── WAIT 1 ──
btn("Лампа").click();
// ── WAIT 350 ──
__see(".details", "Настольная, тёплый свет");
// ── STEP 8 AFTER 3 ──
btn("До 1800 сом").click();
// ── WAIT ──
__count("li", 4);
__count("li", 2, "1800 сом");
__expect("title", "Каталог · 4");
__nolog("Загружено товаров: 6");
btn("До 1800 сом").click();
// ── WAIT ──
__count("li", 6);
__expect("title", "Каталог · 6");
