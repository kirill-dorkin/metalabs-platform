const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const row = (t) => [...document.querySelectorAll("li")].find((li) => li.textContent.includes(t));
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent.trim() === label).click();
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 1 ──
__ok("в src/hooks.ts есть useAppSelector и useAppDispatch", () => { const m = __mod("src/hooks.ts"); return (typeof m.useAppSelector === "function" && typeof m.useAppDispatch === "function") || "экспортируются: " + Object.keys(m).join(", "); });
// ── STEP 2 ──
type($("input"), "Купить хлеб");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
__value("input", "");
type($("input"), "Сделать ДЗ");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT ──
// ── STEP 3 AFTER 2 ──
__count("li", 2);
press("Купить хлеб", "✓");
// ── WAIT ──
__count("li.done", 1);
// ── STEP 5 AFTER 3 ──
btn("Активные").click();
// ── WAIT ──
__count("li", 1);
__see("li", "Сделать ДЗ");
__expect("button.active", "Активные");
// ── STEP 6 AFTER 3 ──
__expect(".left", "Осталось: 1");
// ── STEP 7 AFTER 3 5 ──
btn("Все").click();
// ── WAIT ──
btn("Удалить выполненные").click();
// ── WAIT ──
__count("li", 1);
// ── STEP 8 AFTER 3 5 ──
// ── RELOAD ──
__see("li", "Сделать ДЗ");
__expect("button.active", "Все");
// ── STEP 4 AFTER 3 ──
__see("li", "Сделать ДЗ");
// действие внутри проверки: строки «→ todos/removed» нет в «Проверке» ТЗ, verify.mjs её не ждёт
__ok("после «✕» строки «Сделать ДЗ» нет", () => { if (!row("Сделать ДЗ")) return true; press("Сделать ДЗ", "✕"); return "строка осталась"; });
