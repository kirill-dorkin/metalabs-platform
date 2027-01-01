const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim() === t);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const fill = (email, password) => { type(document.querySelector("input[name=email]"), email); type(document.querySelector("input[name=password]"), password); };
const go = (path) => { history.pushState({}, "", path); dispatchEvent(new PopStateEvent("popstate")); };
const same = (what, got, want) => { if (got !== want) throw new Error(what + ": ждали " + want + ", вышло " + got); };
// «Обновить» шлёт два запроса сразу: ответы отдаём в порядке запросов, иначе строки GET /me и GET /notes меняются местами
if (!window.real) {
  window.real = window.fetch;
  window.last = Promise.resolve();
  window.fetch = (url, init) => {
    window.api = String(url).split("/api")[0] + "/api";
    const answer = window.real(url, init);
    return (window.last = window.last.catch(() => undefined).then(() => answer));
  };
}
// ── HELPERS END ──
// ── WAIT 500 ──
__expect("h1", "Вход");
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 2000 ──
__expect("h1", "Мои заметки");
__count("nav a", 1);
__count(".notes li", 2);
localStorage.clear();
// ── RELOAD ──
// ── WAIT 500 ──
go("/admin");
// ── WAIT 500 ──
fill("admin@metalabs.kg", "admin12345");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 2000 ──
__expect("h1", "Пользователи");
__count(".users li", 2);
__count("nav a", 2);
localStorage.clear();
// ── RELOAD ──
// ── WAIT 500 ──
go("/admin");
// ── WAIT 500 ──
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 2000 ──
__expect("p.forbidden", "Нет доступа");
__expect(".user", "Айпери · user");
link("Заметки").click();
// ── WAIT 2000 ──
__count(".notes li", 2);
localStorage.clear();
// ── RELOAD ──
// ── WAIT 500 ──
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 2000 ──
same("access в localStorage", !!localStorage.getItem("access"), true);
same("refresh в localStorage", !!localStorage.getItem("refresh"), true);
same("token в localStorage", localStorage.getItem("token"), null);
// ── RELOAD ──
// ── WAIT 2000 ──
__expect(".user", "Айпери · user");
__count(".notes li", 2);
localStorage.setItem("access", "broken");
btn("Обновить").click();
// ── WAIT 2000 ──
__expect(".user", "Айпери · user");
__count(".notes li", 2);
window.old = localStorage.getItem("refresh");
btn("Выйти").click();
// ── WAIT 2000 ──
__expect("h1", "Вход");
same("после выхода", localStorage.length, 0);
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 2000 ──
localStorage.setItem("refresh", window.old);
localStorage.setItem("access", "broken");
btn("Обновить").click();
// ── WAIT 2000 ──
__expect("h1", "Вход");
__expect(".notice", "Сессия истекла, войдите снова");
same("после конца сессии", localStorage.length, 0);
fill("aiperi@mail.kg", "secret123");
// ── WAIT ──
btn("Войти").click();
// ── WAIT 2000 ──
localStorage.setItem("access", "broken");
const del = (t) => [...document.querySelectorAll(".notes li")].find((li) => li.textContent.includes(t)).querySelector("button").click();
del("Купить хлеб");
// ── WAIT 2000 ──
__count(".notes li", 1);
__count(".error", 0);
// вторая вкладка: заметку удалили мимо этой страницы
fetch(window.api + "/notes/2", { method: "DELETE", headers: { Authorization: "Bearer " + localStorage.getItem("access") } });
// ── WAIT 2000 ──
__count(".notes li", 1);
document.querySelector(".notes li button").click();
// ── WAIT 2000 ──
__expect(".error", "Нет заметки 2");
__count(".notes li", 0);
__expect(".count", "Заметок нет");
// сервер остановлен: выйти всё равно можно
window.fetch = () => Promise.reject(new TypeError("Failed to fetch"));
btn("Выйти").click();
// ── WAIT 2000 ──
__expect("h1", "Вход");
same("выход без сервера", localStorage.length, 0);
