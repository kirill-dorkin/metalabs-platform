const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const fill = (name, email, password) => { type(document.querySelector("input[name=name]"), name); type(document.querySelector("input[name=email]"), email); type(document.querySelector("input[name=password]"), password); };
// ── HELPERS END ──
// ── WAIT 500 ──
__expect("h1", "Вход");
link("Регистрация").click();
// ── WAIT 500 ──
__expect("h1", "Регистрация");
fill("Айпери", "aiperi@mail.kg", "123");
// ── WAIT ──
btn("Создать аккаунт").click();
// ── WAIT 2000 ──
__expect("p.error", "password: минимум 8 символов");
__count("a", 0, "Войти с этим email");
fill("Айпери", "aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Создать аккаунт").click();
// ── WAIT 2000 ──
__expect("h1", "Мой дневник");
__expect(".user", "Айпери");
__expect(".count", "Записей пока нет");
btn("Выйти").click();
// ── WAIT 500 ──
link("Регистрация").click();
// ── WAIT 500 ──
fill("Айпери", "aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Создать аккаунт").click();
// ── WAIT 2000 ──
__expect("p.error", "Email уже занят");
link("Войти с этим email").click();
// ── WAIT 500 ──
__expect("h1", "Вход");
__value("input[name=email]", "aiperi@mail.kg");
