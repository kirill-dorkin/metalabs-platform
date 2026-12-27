const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const $ = (s) => document.querySelector(s);
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event(el.tagName === "SELECT" ? "change" : "input", { bubbles: true })); };
// ── HELPERS END ──
// ── STEP 2 AFTER 1 ──
__count(".users button", 3);
// ── STEP 1 ──
__ok("fetchUsers создан через createAsyncThunk с именем users/fetchAll", () => { const n = __mod("src/usersSlice.ts").fetchUsers?.typePrefix; return n === "users/fetchAll" || "имя: " + n; });
// ── STEP 8 AFTER 2 ──
__expect(".count", "Загружено: 3");
__seen("Загрузка", "Загрузка…");
// ── STEP 3 AFTER 2 ──
type($("input"), "ай");
// ── WAIT ──
__count(".users button", 2);
__nolog("→ users/fetchAll/pending");
type($("input"), "");
// ── WAIT ──
// ── STEP 4 ──
__ok("fetchUser создан через createAsyncThunk с именем users/fetchOne", () => { const n = __mod("src/usersSlice.ts").fetchUser?.typePrefix; return n === "users/fetchOne" || "имя: " + n; });
// ── STEP 5 AFTER 2 4 ──
btn("Айпери").click();
// ── WAIT ──
__see(".details", "aiperi@mail.kg · Бишкек");
// ── STEP 6 AFTER 2 4 ──
btn("Айбек").click();
// ── WAIT ──
__see(".details", "Пользователь 3 не найден");
// ── STEP 7 AFTER 2 4 ──
btn("Нурлан").click();
// ── WAIT ──
__see(".details", "nurlan@mail.kg · Ош");
// ── STEP 7 AFTER 2 4 ──
btn("Нурлан").click();
// ── WAIT ──
__nolog("→ users/fetchOne/pending");
