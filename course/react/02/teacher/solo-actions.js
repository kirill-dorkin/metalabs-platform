const card = (t) => [...document.querySelectorAll("article")].find((a) => a.querySelector("h3").textContent.trim().startsWith(t));
// ── HELPERS END ──
// ── STEP 1 ──
__expect("h1", "Команда проекта");
// ── STEP 2 ──
__count("article", 3);
__see("article h3", "Чынара");
__see("article p", "Backend");
// ── STEP 4 AFTER 2 ──
__count("article", 1, "Лидер");
__see(card("Айдай"), "Лидер");
// ── STEP 3 AFTER 4 ──
__expect(".tag", "Лидер");
// ── STEP 5 AFTER 2 ──
__count(".avatar", 3);
__style(card("Чынара").querySelector(".avatar"), "backgroundColor", "#ff7a85");
__style(card("Эмир").querySelector(".avatar"), "backgroundColor", "#61dafb");
// ── STEP 6 ──
__expect("section h2", "Наша команда");
// ── STEP 8 ──
__expect(".count", "Участников: 3");
// ── STEP 7 AFTER 2 ──
card("Эмир").querySelector("button").click();
