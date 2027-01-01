const $ = (s) => document.querySelector(s);
const send = () => $("#form").dispatchEvent(new Event("submit", { cancelable: true }));
const add = (t, a, c) => { $("#title").value = t; $("#amount").value = a; $("#category").value = c; send(); };
// выбрать то, что уже выбрано, в браузере не событие; новый выбор это input, потом change: подходит любое
const pick = (v) => { if ($("#filter").value === v) return; $("#filter").value = v; $("#filter").dispatchEvent(new Event("input")); $("#filter").dispatchEvent(new Event("change")); };
const del = (...texts) => [...document.querySelectorAll("#list li")].find((li) => texts.every((t) => li.textContent.includes(t))).querySelector(".del, button").click();
// ── HELPERS END ──
send();
add("Вода", "0", "Еда");
add("Обед", "350", "Еда");
add("Такси", "200", "Транспорт");
add("Кино", "500", "Развлечения");
pick("Еда");
pick("all");
del("Такси");
add("Обед", "120", "Еда");
del("Обед", "120");
// ── RELOAD ──
pick("Развлечения");
// ── RELOAD ──
pick("all");
$("#stats").click();
add("Продукты", "900", "Еда");
add("Кофе", "150", "Еда");
pick("Развлечения");
$("#stats").click();
localStorage.clear();
// ── RELOAD ──
$("#stats").click();
add("Чай", "50", "Еда");
pick("Транспорт");
$("#clear").click();
add("Такси", "300", "Еда");
// ── RELOAD ──
