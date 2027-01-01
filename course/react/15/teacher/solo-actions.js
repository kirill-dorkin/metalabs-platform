const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 2 AFTER 1 ──
__count(".users button", 3);
// ── STEP 1 ──
__ok("в src/api.ts есть fetchUsers и fetchUser", () => { const m = __mod("src/api.ts"); return (typeof m.fetchUsers === "function" && typeof m.fetchUser === "function") || "экспортируются: " + Object.keys(m).join(", "); });
// ── STEP 4 AFTER 2 5 ──
__nolog("Запрос: user null");
// ── STEP 5 AFTER 2 ──
__see(".details", "Выберите пользователя");
__count(".details", 0, "Загрузка…");
// ── STEP 3 AFTER 2 ──
type($("input"), "ай");
// ── WAIT ──
__count(".users button", 2);
__nolog("Запрос: users");
type($("input"), "");
// ── WAIT ──
// ── STEP 5 AFTER 2 ──
btn("Айпери").click();
// ── WAIT ──
__see(".details", "aiperi@mail.kg · Бишкек");
// ── STEP 4 AFTER 2 5 ──
__see(".details", "aiperi@mail.kg");
// ── STEP 6 AFTER 2 5 ──
btn("Айбек").click();
// ── WAIT ──
__see(".details", "HTTP 404");
// ── STEP 7 AFTER 5 ──
btn("Нурлан").click();
// ── WAIT ──
__see(".details", "nurlan@mail.kg · Ош");
btn("Айпери").click();
// ── WAIT ──
__see(".details", "aiperi@mail.kg · Бишкек");
__nolog("Запрос: user 1");
// ── STEP 8 AFTER 5 6 7 ──
__expect(".cache", "В кэше: 5");
