const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const fill = (email, password) => { type(document.querySelector("input[name=email]"), email); type(document.querySelector("input[name=password]"), password); };
const go = (path) => { history.pushState({}, "", path); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
// ── WAIT 400 ──
link("Войти").click();
// ── WAIT ──
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 500 ──
__expect("h1", "Кинотека");
btn("Выйти").click();
// ── WAIT ──
link("Избранное").click();
// ── WAIT ──
__expect("h1", "Вход");
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 500 ──
__expect("h1", "Избранное");
__see("main", "Пока пусто");
link("Кинотека").click();
// ── WAIT ──
link("Джамиля").click();
// ── WAIT 400 ──
__count("button", 0, "Удалить фильм");
btn("В избранное").click();
// ── WAIT 400 ──
__count("button", 1, "Убрать из избранного");
link("Избранное").click();
// ── WAIT ──
__count("main li", 1, "Джамиля");
link("Джамиля").click();
// ── WAIT 400 ──
btn("Убрать из избранного").click();
// ── WAIT 400 ──
btn("В избранное").click();
// ── WAIT 400 ──
link("Избранное").click();
// ── WAIT ──
__count("main li", 1, "Джамиля");
btn("Выйти").click();
// ── WAIT 300 ──
__expect("h1", "Вход");
fill("admin@kino.kg", "admin12345");
// ── WAIT ──
// чужой список не мелькнул, пока грузится свой
window.__flash = 0;
new MutationObserver(() => { if (document.querySelector("h1")?.textContent === "Избранное" && link("Джамиля")) window.__flash++; }).observe(document.body, { childList: true, subtree: true });
btn("Войти").click();
// ── WAIT 500 ──
if (window.__flash) console.log("!! на странице мелькнул чужой список");
__expect("h1", "Избранное");
__see("main", "Пока пусто");
link("Кинотека").click();
// ── WAIT ──
link("Джамиля").click();
// ── WAIT 400 ──
btn("В избранное").click();
// ── WAIT 400 ──
btn("Удалить фильм").click();
// ── WAIT 600 ──
__expect("h1", "Кинотека");
__count("main li", 4);
link("Избранное").click();
// ── WAIT ──
__see("main", "Пока пусто");
go("/movies/5");
// ── WAIT 400 ──
__expect("h1", "Фильм не найден");
// БОНУС
link("В каталог").click();
// ── WAIT ──
link("Белый пароход").click();
// ── WAIT 400 ──
type(document.querySelector('input[placeholder="Ваш отзыв"]'), "Шедевр");
// ── WAIT ──
btn("Отправить").click();
// ── WAIT 400 ──
link("Сводка").click();
// ── WAIT 400 ──
__see("main", "Фильмов: 4 · Отзывов: 1 · Пользователей: 2 · Лучший: Белый пароход (5)");
btn("Выйти").click();
// ── WAIT ──
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 400 ──
__see("main", "Нет доступа");
__count("a", 0, "Сводка");
