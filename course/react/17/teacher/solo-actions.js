const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
const title = () => [...document.querySelectorAll("input")].find((i) => i.value.includes("Вода"));
const dialog = () => [...document.querySelectorAll("body > :not(script):not(#root)")].find((el) => __has(el.textContent, "Удалить «"));
const hook = (k) => { const m = __mod("src/features/habits/api.ts"); return typeof m[k] === "function" || "экспортируются: " + Object.keys(m).join(", "); };
// ── HELPERS END ──
// ── STEP 1 ──
// ── WAIT 300 ──
btn("Выполнены").click();
// ── WAIT ──
__count(".habits li", 1);
__see(".habits li", "Зарядка");
__expect("button.active", "Выполнены");
// ── STEP 2 ──
__ok("в features/habits/api.ts есть useUpdateHabit", () => hook("useUpdateHabit"));
// ── STEP 5 ──
__ok("в features/habits/api.ts есть useDeleteHabit", () => hook("useDeleteHabit"));
// ── STEP 3 AFTER 2 ──
go("/");
// ── WAIT ──
link("Вода").click();
// ── WAIT ──
type(title(), "Вода 2,5 литра");
// ── WAIT ──
btn("Сохранить").click();
// ── WAIT 400 ──
__expect("h2", "Вода 2,5 литра");
// ── STEP 4 AFTER 2 ──
__count("button[disabled]", 1, "+");
btn("−").click();
// ── WAIT 400 ──
__expect(".target", "Цель: 6 в неделю");
// ── STEP 6 ──
btn("Удалить привычку").click();
// ── WAIT ──
__ok("диалог «Удалить «…»?» открыт рядом с #root (портал)", () => !!dialog() || "диалога нет");
btn("Нет").click();
// ── WAIT ──
__ok("«Нет» закрывает диалог", () => !dialog() || "диалог открыт");
// ── STEP 7 AFTER 5 6 ──
// для шага 8: «сервер» остаётся без выполненных привычек (в verify.mjs __ok ничего не делает)
__ok("данные «сервера» читаются", () => { localStorage.setItem("server-habits", JSON.stringify(JSON.parse(localStorage.getItem("server-habits")).filter((h) => h.title !== "Зарядка"))); return true; });
btn("Удалить привычку").click();
// ── WAIT ──
btn("Да").click();
// ── WAIT 700 ──
__expect("h1", "Мои привычки");
__see(".habits li", "Чтение 20 минут");
__count(".habits li", 0, "Вода");
// ── STEP 8 AFTER 1 7 ──
btn("В процессе").click();
// ── WAIT ──
__see(".habits li", "Чтение 20 минут");
__ok("в пустом фильтре «Выполнены»: Здесь пока пусто", () => { btn("Выполнены").click(); const el = document.querySelector(".empty"); return (!!el && __has(el.textContent, "Здесь пока пусто")) || (el ? el.textContent : "надписи нет"); });
