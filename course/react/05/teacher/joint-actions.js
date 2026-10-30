const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
__count("li", 3);
__expect("li", "Латте — 250 сом");
__expect("title", "Меню · 3");
btn("Чай").click();
// ── WAIT ──
__count("li", 2);
__expect("li", "Зелёный чай — 150 сом");
btn("Десерты").click();
// ── WAIT ──
__expect(".error", "Не удалось загрузить меню");
__count("li", 0);
btn("Чай").click();
// ── WAIT ──
__expect("title", "Меню · 2");
