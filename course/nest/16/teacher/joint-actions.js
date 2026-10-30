const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const fill = (email, password) => { type(document.querySelector("input[name=email]"), email); type(document.querySelector("input[name=password]"), password); };
// ── HELPERS END ──
// ── WAIT 400 ──
__count(".movies li", 5);
__count("form.add", 0);
link("Войти").click();
// ── WAIT 200 ──
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 600 ──
__expect(".user", "Айпери");
__count(".movies li", 5);
__count("form.add", 0);
btn("Выйти").click();
// ── WAIT 200 ──
__count(".user", 0);
__count(".movies li", 5);
link("Войти").click();
// ── WAIT 200 ──
fill("admin@kino.kg", "admin12345");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 600 ──
__count("form.add", 1);
type(document.querySelector("input[name=title]"), "Курманжан датка");
type(document.querySelector("input[name=year]"), "1800");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 400 ──
__expect("p.error", "year: от 1900 до 2030");
type(document.querySelector("input[name=year]"), "2014");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 500 ──
__count(".movies li", 6);
