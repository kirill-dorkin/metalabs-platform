const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
// ── STEP 1 ──
__expect(".logo", "Блог");
link("О блоге").click();
// ── WAIT ──
__expect("h1", "О блоге");
link("Статьи").click();
// ── WAIT ──
// ── STEP 2 AFTER 1 ──
__expect("h1", "Статьи");
__count("li a", 3);
// ── STEP 3 AFTER 2 ──
link("Что такое JSX").click();
// ── WAIT ──
__expect("h2", "Что такое JSX");
// ── STEP 4 AFTER 3 ──
go("/posts/abc");
// ── WAIT ──
__expect(".muted", "Статья не найдена");
// ── STEP 5 AFTER 1 ──
go("/xyz");
// ── WAIT ──
__expect("h2", "404");
link("К статьям").click();
// ── WAIT ──
__expect("h1", "Статьи");
// ── STEP 6 AFTER 2 ──
btn("react").click();
// ── WAIT ──
__count("li a", 2);
__expect("button.active", "react");
__ok("в адресе ?tag=react", () => location.search === "?tag=react" || "адрес: " + location.pathname + location.search);
// ── STEP 7 AFTER 3 ──
go("/");
// ── WAIT ──
link("Что такое JSX").click();
// ── WAIT ──
link("Дальше").click();
// ── WAIT ──
__expect("h2", "Зачем нужны типы");
// ── STEP 8 AFTER 6 7 ──
link("#ts").click();
// ── WAIT ──
__count("li a", 1);
__expect("button.active", "ts");
