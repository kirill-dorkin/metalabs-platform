const card = (t) => [...document.querySelectorAll("article")].find((a) => a.querySelector("h3").textContent.trim().startsWith(t));
// ── HELPERS END ──
// ── STEP 1 ──
__expect("h1", "Команда проекта");
__expect("section h2", "Наша команда");
// ── STEP 2 ──
__count("article", 3);
__see(card("Айдай"), "Frontend");
__see(card("Эмир"), "Backend");
__see(card("Чынара"), "Дизайн");
// ── STEP 3 AFTER 2 ──
__see(card("Айдай"), "Собирает страницы");
__see(card("Эмир"), "Пишет сервер");
__see(card("Чынара"), "Рисует макеты");
// ── STEP 4 AFTER 2 ──
__count(".tag", 2);
__see(card("Айдай").querySelector(".tag"), "Лидер");
__see(card("Чынара").querySelector(".tag"), "В отпуске");
// ── STEP 5 AFTER 2 ──
__count(".avatar", 3);
__style(card("Айдай").querySelector(".avatar"), "width", "80px");
__style(card("Айдай").querySelector(".avatar"), "height", "80px");
__style(card("Эмир").querySelector(".avatar"), "width", "48px");
__style(card("Чынара").querySelector(".avatar"), "height", "48px");
// ── STEP 6 AFTER 2 ──
__count('article[class*="card"]', 3);
__count('article h3[class*="name"]', 3);
// ── STEP 8 ──
__expect(".count", "Участников: 3");
// ── STEP 7 AFTER 2 ──
__count("article button", 2, "Написать");
__ok("у Чынары нет кнопки «Написать»", () => !card("Чынара").querySelector("button") || "кнопка есть");
card("Эмир").querySelector("button").click();
