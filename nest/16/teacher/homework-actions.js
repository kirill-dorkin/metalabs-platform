const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const fill = (email, password) => { type(document.querySelector("input[name=email]"), email); type(document.querySelector("input[name=password]"), password); };
const go = (path) => { history.pushState({}, "", path); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
// ── WAIT 400 ──
go("/favorites");
// ── WAIT 200 ──
__expect("h1", "Вход");
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 500 ──
__expect("h1", "Избранное");
__expect(".count", "Пока пусто");
link("Кинотека").click();
// ── WAIT 200 ──
link("Джамиля").click();
// ── WAIT 400 ──
btn("В избранное").click();
// ── WAIT 400 ──
btn("В избранное").click();
// ── WAIT 400 ──
__expect("p.error", "Уже в избранном");
__count("button", 3);
link("Избранное").click();
// ── WAIT 400 ──
__count(".favorites li", 1);
btn("Выйти").click();
// ── WAIT 300 ──
__expect("h1", "Вход");
fill("admin@kino.kg", "admin12345");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 500 ──
link("Сводка").click();
// ── WAIT 400 ──
__expect(".stats", "Фильмов: 5 · Отзывов: 0 · Пользователей: 2 · Лучший: —");
link("Кинотека").click();
// ── WAIT 200 ──
link("Джамиля").click();
// ── WAIT 400 ──
btn("Удалить фильм").click();
// ── WAIT 600 ──
__count(".movies li", 4);
go("/movies/5");
// ── WAIT 400 ──
__expect("h1", "Фильм не найден");
