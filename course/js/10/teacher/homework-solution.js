// JavaScript #10 · Домашнее задание · Таблица умножения и чек: решение
for (let i = 1; i <= 5; i++) {
  console.log("7 × " + i + " = " + 7 * i);
}

const names = ["Чай", "Плов", "Самса", "Шашлык"];
const prices = [50, 300, 90, 480];
const qty = [6, 2, 8, 1];

for (let i = 0; i < names.length; i++) {
  console.log(names[i] + " × " + qty[i] + " = " + prices[i] * qty[i]);
}

let total = 0;
for (let i = 0; i < names.length; i++) {
  if (names[i] === "Чай") continue;
  total += prices[i] * qty[i];
}
console.log("Итого: " + total + " сом");

for (let i = 0; i < names.length; i++) {
  if (prices[i] >= 300) {
    console.log("От 300 сом: " + names[i]);
    break;
  }
}

let rest = 3000 - total;
let big = 0;
let small = 0;
while (rest >= 500) {
  rest -= 500;
  big++;
}
while (rest >= 200) {
  rest -= 200;
  small++;
}
console.log("По 500: " + big + ", по 200: " + small);

for (let row = 6; row <= 8; row++) {
  const line = [];
  for (let col = 1; col <= 5; col++) {
    line.push(row * col);
  }
  console.log(line.join(" "));
}

// ОТВЕТЫ
// 1) 5 раз: i = 0, 1, 2, 3, 4. При i = 5 условие i < 5 уже false.
// 2) continue пропускает остаток текущего прохода, break заканчивает весь цикл.
// 3) for: когда известно число повторов или идём по массиву. while: когда повторяем, пока условие верно, и число проходов заранее неизвестно.

// ── БОНУС ──
let best = 0;
for (let i = 1; i < names.length; i++) {
  if (prices[i] * qty[i] > prices[best] * qty[best]) best = i;
}
console.log(names[best]);

function priceOf(name) {
  for (let i = 0; i < names.length; i++) {
    if (names[i] === name) return prices[i];
  }
  return 0;
}
console.log(priceOf("Самса"));
console.log(priceOf("Кофе"));
