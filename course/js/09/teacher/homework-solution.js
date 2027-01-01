// JavaScript #9 · Домашнее задание · Список покупок: решение
const list = ["хлеб", "молоко", "яйца"];
console.log(list[0], list.at(-1), list.length);

list.unshift(list.pop());
list.push("сыр");
console.log(list.join(", "));

function add(name) {
  if (list.includes(name)) {
    return "Уже есть: " + name;
  }
  list.push(name);
  return "Добавлено: " + name;
}
console.log(add("яйца"));
console.log(add("чай"));
console.log(list.length);

function change(from, to) {
  const index = list.indexOf(from);
  if (index === -1) {
    return false;
  }
  list[index] = to;
  return true;
}
console.log(change("яйца", "сметана"));
console.log(change("мёд", "сахар"));
console.log(list.join(", "));
console.log(list[-1]);

const first = list.shift();
const last = list.pop();
console.log("Куплено: " + first + " и " + last);
console.log(list.length);

const extra = "соль;хлеб;рис".split(";");
add(extra[0]);
add(extra[1]);
add(extra[2]);
console.log(list.length, list.at(-1));

function report(items) {
  if (items.length === 0) {
    return "Список пуст";
  }
  return `Купить (${items.length}): ${items.join(", ")}`;
}
console.log(report(list));
console.log(report([]));

// ОТВЕТЫ
// 1) Номера начинаются с 0, поэтому номер последнего на 1 меньше длины.
// 2) push возвращает новую длину массива, pop возвращает убранный последний элемент.
// 3) const запрещает положить в переменную другой массив, но содержимое массива менять можно.

// ── БОНУС ──
function addAll(text) {
  const before = list.length;
  const items = text.split(";");
  add(items[0]);
  add(items[1]);
  add(items[2]);
  return list.length - before;
}
console.log(addAll("мука;соль;масло"));
console.log(addAll("мука;соль;масло"));
