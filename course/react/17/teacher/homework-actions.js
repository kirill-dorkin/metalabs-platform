const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const row = (t) => [...document.querySelectorAll(".habits li")].find((li) => li.textContent.startsWith(t));
const press = (t, label) => [...row(t).querySelectorAll("button")].find((b) => b.textContent.trim() === label).click();
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
const field = (p) => document.querySelector('input[placeholder="' + p + '"]');
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
const param = (k) => new URLSearchParams(location.search).get(k);
const address = () => "адрес " + location.pathname + location.search;
// полоска на n%: ширина в style или готовый <progress>
const bar = (n) => [...document.querySelectorAll("main *")].some((el) => Math.round(parseFloat(el.style.width)) === n || (el.tagName === "PROGRESS" && Math.round((el.getAttribute("value") / (el.getAttribute("max") || 1)) * 100) === n));
// ── HELPERS END ──
// ── STEP 1 ──
// ── WAIT 300 ──
__expect("title", "Мои привычки · Привычки");
link("Статистика").click();
// ── WAIT ──
__expect("title", "Статистика · Привычки");
go("/habits/1");
// ── WAIT ──
__expect("title", "Вода 2 литра · Привычки");
go("/zzz");
// ── WAIT ──
__expect("title", "Не найдено · Привычки");
go("/");
// ── WAIT ──
__expect("title", "Мои привычки · Привычки");
// ── STEP 2 ──
__see("header", "Сегодня: 1");
type(field("Новая привычка"), "Йога");
// ── WAIT ──
type(document.querySelector('input[type="number"]'), "2");
// ── WAIT ──
btn("Добавить").click();
// ── WAIT 700 ──
__see("header", "Сегодня: 1");
press("Йога", "✓");
// ── WAIT 700 ──
__see("header", "Сегодня: 2");
// ── STEP 3 ──
type(field("Поиск"), "ЧТ");
// ── WAIT 50 ──
__count(".habits li", 4);
// ── WAIT 500 ──
__count(".habits li", 1);
__first(".habits li", "Чтение 20 минут");
btn("Выполнены").click();
// ── WAIT ──
__count(".habits li", 0);
__see("main", "Здесь пока пусто");
type(field("Поиск"), "");
// ── WAIT 500 ──
__count(".habits li", 1);
btn("Все").click();
// ── WAIT ──
__count(".habits li", 4);
// ── STEP 4 ──
btn("Выполнены").click();
// ── WAIT ──
btn("По прогрессу").click();
// ── WAIT ──
__count(".habits li", 1);
__ok("в адресе и фильтр, и порядок: ?show=done&sort=progress", () => (param("show") === "done" && param("sort") === "progress") || address());
__count("button.active", 1, "По прогрессу");
btn("Все").click();
// ── WAIT ──
__ok("после «Все» порядок остался в адресе: sort=progress", () => param("sort") === "progress" || address());
__first(".habits li", "Зарядка");
__see(".habits li:nth-child(2)", "Йога");
__see(".habits li:nth-child(3)", "Вода 2 литра");
btn("По прогрессу").click();
// ── WAIT ──
__first(".habits li", "Вода 2 литра");
__see(".habits li:nth-child(4)", "Йога");
__count("button.active", 0, "По прогрессу");
// ── STEP 5 ──
link("Зарядка").click();
// ── WAIT ──
btn("−").click();
// ── WAIT 400 ──
link("Статистика").click();
// ── WAIT ──
__see("main", "Отметок за неделю: 10");
__see("main", "Вода 2 литра: 43%");
__see("main", "Зарядка: 100%");
__see("main", "Чтение 20 минут: 14%");
__see("main", "Йога: 50%");
__ok("у «Вода 2 литра» полоска на 43% ширины", () => bar(43) || "такой полоски нет");
__ok("полоска «Зарядка» не длиннее 100%", () => (bar(100) && !bar(125)) || "полоска длиннее 100% или её нет");
// ── STEP 6 ──
btn("Новая неделя").click();
// ── WAIT ──
__see("body", "Обнулить все отметки?");
btn("Нет").click();
// ── WAIT ──
__count("body", 0, "Обнулить все отметки?");
__see("main", "Отметок за неделю: 10");
btn("Новая неделя").click();
// ── WAIT ──
btn("Да").click();
// ── WAIT 500 ──
__nolog("Сервер: GET /habits");
__count("body", 0, "Обнулить все отметки?");
__see("main", "Отметок за неделю: 0");
__see("header", "Сегодня: 0");
link("Привычки").click();
// ── WAIT ──
__see(".habits li", "0/7");
// ── STEP 7 ──
localStorage.setItem("server-habits", "сломано");
// ── RELOAD ──
// ── WAIT 400 ──
__see("main", "Не удалось загрузить привычки");
__count("main", 0, "Загрузка…");
__count("main", 0, "Здесь пока пусто");
link("Статистика").click();
// ── WAIT 400 ──
__see("main", "Не удалось загрузить привычки");
__count("main", 0, "Загрузка…");
go("/habits/1");
// ── WAIT 400 ──
__see("main", "Не удалось загрузить привычки");
__count("main", 0, "Привычка не найдена");
__see("header", "Статистика");
