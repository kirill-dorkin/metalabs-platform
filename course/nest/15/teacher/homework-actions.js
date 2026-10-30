const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const fill = (email, password) => { type(document.querySelector("input[name=email]"), email); type(document.querySelector("input[name=password]"), password); };
const go = (path) => { history.pushState({}, "", path); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
// ── WAIT 200 ──
go("/admin");
// ── WAIT 200 ──
__expect("h1", "Вход");
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 800 ──
__expect("p.forbidden", "Нет доступа");
__expect(".user", "Айпери · user");
link("Заметки").click();
// ── WAIT 400 ──
__count(".notes li", 2);
localStorage.setItem("access", "broken.access.token");
// ── RELOAD ──
// ── WAIT 900 ──
__expect(".user", "Айпери · user");
__count(".notes li", 2);
btn("Выйти").click();
// ── WAIT 400 ──
__expect("h1", "Вход");
fill("admin@metalabs.kg", "admin12345");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 800 ──
__expect(".count", "Заметок нет");
link("Админка").click();
// ── WAIT 400 ──
__count(".users li", 2);
localStorage.setItem("access", "broken.access.token");
localStorage.setItem("refresh", "stolen-or-old-refresh");
// ── RELOAD ──
// ── WAIT 900 ──
__expect("h1", "Вход");
__expect(".notice", "Сессия истекла — войдите снова");
