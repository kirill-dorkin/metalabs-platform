const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
// ввод в управляемый input: настоящий setter + событие input
const type = (el, v) => { Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
__count("li", 4);
type(document.querySelector("input"), "ай");
// ── WAIT ──
__count("li", 2);
__expect("title", "Найдено: 2");
// ── WAIT 2000 ──
__expect(".timer", "На странице: 2 с");
btn("Скрыть таймер").click();
// ── WAIT ──
__count(".timer", 0);
btn("Обновить").click();
// ── WAIT ──
type(document.querySelector("input"), "zzz");
// ── WAIT ──
__expect(".empty", "Никого не нашли");
