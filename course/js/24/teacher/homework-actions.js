const $ = (s) => document.querySelector(s);
const send = () => $("#form").dispatchEvent(new Event("submit", { cancelable: true }));
const add = (t, a, c) => { $("#title").value = t; $("#amount").value = a; $("#category").value = c; send(); };
const pick = (v) => { $("#filter").value = v; $("#filter").dispatchEvent(new Event("change")); };
// ── HELPERS END ──
send();
add("Обед", "350", "Еда");
add("Такси", "200", "Транспорт");
add("Кино", "500", "Развлечения");
pick("Еда");
pick("all");
[...document.querySelectorAll("#list li")].find((li) => li.textContent.includes("Такси")).querySelector(".del, button").click();
$("#stats").click();
// ── RELOAD ──
pick("Развлечения");
// ── RELOAD ──
$("#clear").click();
// ── RELOAD ──
