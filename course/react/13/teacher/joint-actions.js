const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ── HELPERS END ──
__count("li", 3);
btn("Сезонное меню").click();
// ── WAIT ──
__expect(".error", "Ошибка: HTTP 404");
btn("Повторить").click();
// ── WAIT ──
__count("li", 3);
btn("Обновить").click();
// ── WAIT ──
__count("button[disabled]", 0);
__count("li", 3);
