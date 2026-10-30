const card = (t) => [...document.querySelectorAll("article")].find((a) => a.querySelector("h3").textContent === t);
// ── HELPERS END ──
__expect("header h1", "Кофейня «Утро»");
__count("article", 3);
__expect("article h3", "Латте");
__count("article span", 1);
if (!card("Раф").querySelector("span")) console.log("!! значок не у Рафа");
__expect("section h2", "Кофе");
__expect("footer", "© 2026 Кофейня");
card("Раф").querySelector("button").click();
