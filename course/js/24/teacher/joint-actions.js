const $ = (s) => document.querySelector(s);
const add = (text) => { $("#title").value = text; $("#form").dispatchEvent(new Event("submit", { cancelable: true })); };
// класс забыли — шаг с классом потерян, остальные проверяются
const part = (li, main, other) => li.querySelector(main) || li.querySelector(other);
const item = (text) => [...document.querySelectorAll("#list li")].find((li) => li.textContent.includes(text));
// ── HELPERS END ──
add("Купить хлеб");
add("Сделать ДЗ");
part(item("Купить хлеб"), ".title", "span").click();
// ── RELOAD ──
part(item("Сделать ДЗ"), ".del", "button").click();
$("#clear").click();
// ── RELOAD ──
