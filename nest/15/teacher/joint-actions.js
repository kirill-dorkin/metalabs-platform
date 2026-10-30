const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const fill = (email, password) => { type(document.querySelector("input[name=email]"), email); type(document.querySelector("input[name=password]"), password); };
// ── HELPERS END ──
// ── WAIT 200 ──
__expect("h1", "Вход");
fill("aiperi@mail.kg", "wrong-pass");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 400 ──
__expect("p.error", "Неверный email или пароль");
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 700 ──
__expect("h1", "Мои заметки");
__expect(".user", "Айпери");
__count(".notes li", 2);
type(document.querySelector("input[type=text]"), "Позвонить маме");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__count(".notes li", 3);
// ── RELOAD ──
// ── WAIT 500 ──
__expect(".user", "Айпери");
__count(".notes li", 3);
btn("Выйти").click();
// ── WAIT 200 ──
__expect("h1", "Вход");
localStorage.setItem("token", "broken.token.here");
// ── RELOAD ──
// ── WAIT 500 ──
__expect("h1", "Вход");
__expect(".notice", "Сессия истекла — войдите снова");
