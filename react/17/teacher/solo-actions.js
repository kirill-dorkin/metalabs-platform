const btn = (t) => [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === t);
const link = (t) => [...document.querySelectorAll("a")].find((a) => a.textContent.trim().startsWith(t));
const type = (el, v) => { Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), "value").set.call(el, v); el.dispatchEvent(new Event("input", { bubbles: true })); };
// ── HELPERS END ──
// ── WAIT 300 ──
btn("Выполнены").click();
// ── WAIT ──
__count(".habits li", 1);
__expect(".habits li a", "Зарядка");
btn("Все").click();
// ── WAIT ──
link("Вода").click();
// ── WAIT ──
type(document.querySelector("input.rename"), "Вода 2,5 литра");
// ── WAIT ──
btn("Сохранить").click();
// ── WAIT 400 ──
__expect("h2", "Вода 2,5 литра");
__count("button[disabled]", 1);
btn("−").click();
// ── WAIT 400 ──
__expect(".target", "Цель: 6 в неделю");
btn("Удалить привычку").click();
// ── WAIT ──
btn("Да").click();
// ── WAIT 700 ──
__count(".habits li", 2);
__expect("h1", "Мои привычки");
btn("В процессе").click();
// ── WAIT ──
__expect(".habits li a", "Чтение 20 минут");
