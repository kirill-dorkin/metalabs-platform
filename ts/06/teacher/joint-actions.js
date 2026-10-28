const card = (t) => [...document.querySelectorAll(".card")].find((c) => c.textContent.includes(t));
const line = (t) => [...document.querySelectorAll("#cart li")].find((li) => li.textContent.includes(t));
// ── HELPERS END ──
card("Uno").querySelector("button").click();
card("Дюна").querySelector("button").click();
line("Uno").querySelector("button").click();
document.querySelector("#query").value = "ш";
document.querySelector("#search").dispatchEvent(new Event("submit", { cancelable: true }));
document.querySelector("#clear").click();
