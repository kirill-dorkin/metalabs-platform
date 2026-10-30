const card = (t) => [...document.querySelectorAll("article")].find((a) => a.querySelector("h3").textContent === t);
// ── HELPERS END ──
__expect("h1", "Команда проекта");
__count("article", 3);
__count(".tag", 1);
__expect(".tag", "Лидер");
__count(".avatar", 3);
__expect("section h2", "Наша команда");
__expect(".count", "Участников: 3");
card("Эмир").querySelector("button").click();
