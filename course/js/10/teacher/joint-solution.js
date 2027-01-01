// JavaScript #10 · Практика урока · Отчёт по продажам — решение
for (let i = 5; i <= 8; i++) {
  console.log("Чек №" + i);
}

const sales = [1200, 850, -200, 3400, 1000, 1500];
let total = 0;
for (const s of sales) {
  total += s;
}
console.log(total);

let count = 0;
for (const s of sales) {
  if (s >= 1000) count++;
}
console.log(count);

let max = sales[0];
for (const s of sales) {
  if (s > max) max = s;
}
console.log(max);

let clean = 0;
for (const s of sales) {
  if (s < 0) continue;
  clean += s;
}
console.log(clean);

for (const s of sales) {
  if (s > 3000) {
    console.log("Первая крупная: " + s);
    break;
  }
}

let saved = 0;
let days = 0;
while (saved < 5000) {
  saved += 1200;
  days++;
}
console.log("Дней: " + days + ", накоплено: " + saved);

for (let i = 0; i < sales.length; i++) {
  if (sales[i] < 0) {
    console.log("Возврат в чеке №" + (i + 1));
    break;
  }
}
