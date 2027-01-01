const card = (t) => [...document.querySelectorAll("article")].find((a) => a.querySelector("h3").textContent.trim().startsWith(t));
// ── HELPERS END ──
// ── STEP 1 ──
__expect("header h1", "Кофейня «Утро»");
// ── STEP 2 ──
__count("article", 3);
__first("article h3", "Латте");
__see("article", "230 сом");
// ── STEP 4 AFTER 2 ──
__count("article", 1, "Хит");
__see(card("Раф"), "Хит");
// ── STEP 5 AFTER 2 ──
__count('article[class*="card"]', 3);
__count('article [class*="price"]', 3);
// ── STEP 7 ──
__expect("section h2", "Кофе");
__count("section article", 3);
// ── STEP 8 ──
__expect("footer", "© 2026 Кофейня");
// ── STEP 6 AFTER 2 ──
card("Раф").querySelector("button").click();
