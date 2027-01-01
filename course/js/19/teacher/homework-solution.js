// JavaScript #19 · Домашнее задание · Рюкзак в поход: решение
// Шаг 1
const things = [
  { id: 1, name: "Вода", weight: 1500 },
  { id: 2, name: "Перекус", weight: 350 },
  { id: 3, name: "Палатка", weight: 3150 },
];
let bag = [];
console.log(things.length);

// Шаг 2
const thingsEl = document.querySelector("#things");
const renderThings = () => {
  thingsEl.innerHTML = "";
  things.forEach((t) => {
    const btn = document.createElement("button");
    btn.textContent = t.name + ", " + t.weight + " г";
    btn.addEventListener("click", () => put(t)); // шаг 4
    thingsEl.append(btn);
  });
};
renderThings();
renderThings();
console.log(thingsEl.children.length);

// Шаг 3, условие и округление из шага 6
const bagEl = document.querySelector("#bag");
const totalEl = document.querySelector("#total");
const getWeight = () => {
  const sum = bag.reduce((acc, item) => acc + item.weight * item.qty, 0);
  return sum >= 5000 ? Math.round((sum * 2) / 3) : sum;
};
const renderBag = () => {
  bagEl.innerHTML = "";
  bag.forEach((item) => {
    const li = document.createElement("li");
    li.textContent = item.name + " ×" + item.qty + ", " + item.weight * item.qty + " г";
    const minus = document.createElement("button");
    minus.textContent = "−";
    minus.addEventListener("click", () => takeOut(item)); // шаг 5
    li.append(minus);
    bagEl.append(li);
  });
  totalEl.textContent = "Нести: " + getWeight() + " г";
  console.log("Строк: " + bagEl.children.length + ". " + totalEl.textContent);
};
renderBag();

// Шаг 4
const put = (t) => {
  const item = bag.find((x) => x.id === t.id);
  if (item) item.qty++;
  else bag.push({ ...t, qty: 1 });
  renderBag();
};

// Шаг 5
const takeOut = (item) => {
  item.qty--;
  bag = bag.filter((x) => x.qty > 0);
  renderBag();
};

// ОТВЕТЫ
// 1) Страница не знает, что массив изменился. renderBag рисует её заново из новых данных.
// 2) Новые строки допишутся под старыми, и вещи задвоятся.
// 3) Рюкзак на странице рисуется из массива. Если убрать только строку, при следующей отрисовке вещь вернётся.

// ── БОНУС ──
const answer = document.querySelector("#answer");
document.querySelector("#check").addEventListener("click", () => {
  const limit = Number(document.querySelector("#limit").value);
  const extra = getWeight() - limit;
  if (!limit) answer.textContent = "Введите вес в граммах";
  else if (extra > 0) answer.textContent = "Лишнее: " + extra + " г";
  else answer.textContent = "Донесу";
  console.log(answer.textContent);
});
