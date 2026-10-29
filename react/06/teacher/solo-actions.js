const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
__count(".errors li", 3);
__expect(".left", "Осталось исправить: 3");
type($('input[type="email"]'), "aibek@mail.kg");
type($('input[type="password"]'), "abc");
// ── WAIT ──
__expect(".strength", "Надёжность: слабый");
btn("Показать").click();
// ── WAIT ──
__count('input[type="text"]', 1);
type($('input[type="text"]'), "abc12345");
// ── WAIT ──
__expect(".strength", "Надёжность: сильный");
__expect(".errors li", "Пароли не совпадают");
type($('input[type="password"]'), "abc12345");
$('input[type="checkbox"]').click();
// ── WAIT ──
__count(".errors li", 0);
__expect(".left", "Осталось исправить: 0");
btn("Зарегистрироваться").click();
// ── WAIT ──
__expect(".success", "Готово, aibek@mail.kg!");
