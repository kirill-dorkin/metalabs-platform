const card = (t) => [...document.querySelectorAll("article")].find((a) => a.querySelector("h3").textContent.trim().startsWith(t));
// ── HELPERS END ──
// ── STEP 2 ──
__expect("header h1", "Магазин");
// ── STEP 3 ──
__count("article", 3);
__see("article h3", "Чайник");
// ── STEP 4 AFTER 3 ──
__see(".price", "2500 сом");
__see(".price s", "3000");
__count(".price s", 2);
// ── STEP 5 AFTER 3 ──
__see(".rating", "★ 4.7");
// ── STEP 6 AFTER 3 ──
__count(".badge", 1);
__see(card("Чайник"), "Нет в наличии");
// ── STEP 7 AFTER 3 ──
__count('article[class*="card"]', 3);
// ── STEP 9 ──
__expect("section h2", "Электроника");
// ── STEP 10 ──
__expect("footer", "© 2026 Магазин");
// ── STEP 8 AFTER 3 ──
__count("article button:disabled", 1);
card("Наушники").querySelector("button").click();
card("Колонка").querySelector("button").click();
