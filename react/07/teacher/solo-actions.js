const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const go = (url) => { history.pushState({}, "", url); dispatchEvent(new PopStateEvent("popstate")); };
// ── HELPERS END ──
__count("li", 3);
link("Что такое JSX").click();
// ── WAIT ──
__expect("h2", "Что такое JSX");
go("/posts/abc");
// ── WAIT ──
__expect(".muted", "Статья не найдена");
go("/xyz");
// ── WAIT ──
__expect("h2", "404");
link("К статьям").click();
// ── WAIT ──
btn("react").click();
// ── WAIT ──
__count("li", 2);
__expect("button.active", "react");
btn("Все").click();
// ── WAIT ──
link("Что такое JSX").click();
// ── WAIT ──
link("Дальше").click();
// ── WAIT ──
__expect("h2", "Зачем нужны типы");
link("#ts").click();
// ── WAIT ──
__count("li", 1);
__expect("button.active", "ts");
