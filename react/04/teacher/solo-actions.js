const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.startsWith(t));
// ── HELPERS END ──
__count("li", 3);
row("Сделать ДЗ").querySelectorAll("button")[0].click();
// ── WAIT ──
__count("li.done", 2);
row("Купить хлеб").querySelectorAll("button")[1].click();
// ── WAIT ──
btn("Активные").click();
// ── WAIT ──
__count("li", 1);
__expect("li span", "Позвонить бабушке");
row("Позвонить бабушке").querySelectorAll("button")[0].click();
// ── WAIT ──
__expect(".empty", "Список пуст");
btn("Все").click();
// ── WAIT ──
btn("+ Задача").click();
// ── WAIT ──
__expect(".left", "Осталось: 1");
