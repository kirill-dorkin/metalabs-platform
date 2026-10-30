const card = (t) => [...document.querySelectorAll("article")].find((a) => a.querySelector("h3").textContent === t);
// ── HELPERS END ──
__expect("header h1", "Магазин");
__count("article", 3);
__expect(".price", "2500 сом 3000");
__expect(".rating", "★ 4.7");
__count(".badge", 1);
__expect(".badge", "Нет в наличии");
__count("button:disabled", 1);
__expect("section h2", "Электроника");
__expect("footer", "© 2026 Магазин");
card("Наушники").querySelector("button").click();
card("Колонка").querySelector("button").click();
