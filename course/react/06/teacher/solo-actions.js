const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
const last = (s) => [...document.querySelectorAll(s)].pop();
// ── HELPERS END ──
// ── STEP 5 ──
__count(".errors li", 3);
__see(".errors li", "Email без @");
__see(".errors li", "Нужно согласие");
// ── STEP 6 AFTER 5 ──
__expect(".left", "Осталось исправить: 3");
__count("button[disabled]", 1, "Зарегистрироваться");
// ── STEP 3 AFTER 2 ──
__count('input[type="password"]', 2);
// ── STEP 1 ──
type($('input[type="email"]'), "aibek@mail.kg");
// ── WAIT ──
__value('input[type="email"]', "aibek@mail.kg");
// ── STEP 7 AFTER 2 ──
type($('input[type="password"]'), "abc");
// ── WAIT ──
__expect(".strength", "Надёжность: слабый");
type($('input[type="password"]'), "abc12345");
// ── WAIT ──
__expect(".strength", "Надёжность: сильный");
// ── STEP 5 AFTER 2 3 ──
__see(".errors li", "Пароли не совпадают");
// ── STEP 2 ──
btn("Показать").click();
// ── WAIT ──
__value('input[type="text"]', "abc12345");
btn("Скрыть").click();
// ── WAIT ──
__count('input[type="text"]', 0);
// ── STEP 4 ──
$('input[type="checkbox"]').click();
// ── WAIT ──
__count('input[type="checkbox"]:checked', 1);
$('input[type="checkbox"]').click();
// ── WAIT ──
__count('input[type="checkbox"]:checked', 0);
$('input[type="checkbox"]').click();
// ── WAIT ──
// ── STEP 3 AFTER 2 ──
type(last('input[type="password"]'), "abc12345");
// ── WAIT ──
__ok("в поле повтора остаётся введённый пароль", () => last('input[type="password"]').value === "abc12345" || "в поле: " + last('input[type="password"]').value);
// ── STEP 6 AFTER 1 2 3 4 5 ──
__expect(".left", "Осталось исправить: 0");
// ── STEP 8 AFTER 1 2 3 4 ──
btn("Зарегистрироваться").click();
// ── WAIT ──
__expect(".success", "Готово, aibek@mail.kg!");
