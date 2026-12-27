// ── STEP 1 ──
__expect("h1", "Кофейня «Утро»");
// ── STEP 2 ──
__expect(".price", "Латте — 250 сом");
// ── STEP 3 ──
__expect(".double", "Два латте — 500 сом");
// ── STEP 4 ──
__expect(".fresh", "Свежая обжарка");
__style(".fresh", "color", "green");
__style(".fresh", "fontWeight", "700");
// ── STEP 5 ──
__expect(".open", "Открыто");
// ── STEP 6 ──
__expect(".discount", "Скидок нет");
// ── STEP 7 ──
__count(".badge", 2, "Хит");
// ── STEP 8 ──
__expect("footer", "© 2026 Кофейня");
