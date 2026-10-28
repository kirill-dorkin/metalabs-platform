// JavaScript #10 · Домашнее задание · Таблица умножения и чек — решение
for (let i = 1; i <= 5; i++) {
  console.log("7 × " + i + " = " + 7 * i);
}

const names = ["Плов", "Чай", "Самса"];
const prices = [350, 80, 90];
const qty = [2, 3, 4];

for (let i = 0; i < names.length; i++) {
  console.log(names[i] + " × " + qty[i] + " = " + prices[i] * qty[i]);
}

let total = 0;
for (let i = 0; i < names.length; i++) {
  total += prices[i] * qty[i];
}
console.log(total);

let best = 0;
for (let i = 1; i < names.length; i++) {
  if (prices[i] * qty[i] > prices[best] * qty[best]) best = i;
}
console.log("Самая дорогая: " + names[best]);

let pieces = 0;
for (const q of qty) {
  pieces += q;
}
console.log(pieces);

let food = 0;
for (let i = 0; i < names.length; i++) {
  if (names[i] === "Чай") continue;
  food += prices[i] * qty[i];
}
console.log(food);

let rest = 1300;
let notes = 0;
while (rest >= 500) {
  rest -= 500;
  notes++;
}
console.log("Купюр по 500: " + notes + ", остаток " + rest);

for (let i = 0; i < names.length; i++) {
  if (prices[i] > 300) {
    console.log("Первая > 300: " + names[i]);
    break;
  }
}

for (let row = 1; row <= 3; row++) {
  let line = "";
  for (let col = 1; col <= 3; col++) {
    line += row * col + " ";
  }
  console.log(line.trim());
}

// ОТВЕТЫ
// 1) 5 раз: i = 0, 1, 2, 3, 4; при i = 5 условие i < 5 ложно.
// 2) continue пропускает остаток текущего прохода, break завершает весь цикл.
// 3) for — когда известно число повторов или идём по массиву; while — когда повторяем, пока условие верно, и число проходов заранее неизвестно.
