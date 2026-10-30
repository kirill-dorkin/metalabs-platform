const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const fill = (email, password) => { type(document.querySelector("input[name=email]"), email); type(document.querySelector("input[name=password]"), password); };
// ── HELPERS END ──
// ── WAIT 400 ──
link("Белый пароход").click();
// ── WAIT 400 ──
__expect(".rating", "Отзывов пока нет");
__expect(".hint", "Войдите, чтобы написать отзыв");
link("Войти").click();
// ── WAIT 200 ──
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 500 ──
link("Белый пароход").click();
// ── WAIT 400 ──
type(document.querySelector(".movie input[type=text]"), "Шедевр Айтматова");
// ── WAIT ──
btn("Отправить").click();
// ── WAIT 500 ──
__expect(".rating", "★ 5.0 · 1 отз.");
__expect(".reviews li span", "★★★★★ Шедевр Айтматова — Айпери");
type(document.querySelector(".movie input[type=text]"), "Ещё раз");
// ── WAIT ──
btn("Отправить").click();
// ── WAIT 400 ──
__expect("p.error", "Вы уже написали отзыв");
btn("Удалить").click();
// ── WAIT 500 ──
__expect(".rating", "Отзывов пока нет");
