// Город недели: один дом это один день, один этаж это один час.
// Данные уже есть в файле week.js: days названия дней,
// hours часы в телефоне по дням, norm сколько часов в день нормально

// ▸ 1
let stars = "";
for (let i = 1; i <= 60; i++) {
  stars += "*";
}
// ◂

// ▸ 2
const towers = [];
for (const h of hours) {
  let tower = "";
  for (let floor = 1; floor <= h; floor++) {
    tower += floor > norm ? "!" : "#";
  }
  towers.push(tower);
}
// ◂

// ▸ 3
let total = 0;
let count = 0;
for (const h of hours) {
  if (h === 0) continue;
  total += h;
  count++;
}
const average = Math.round(total / count);
// ◂

// ▸ 4
let streak = 0;
for (const h of hours) {
  if (h > norm) break;
  streak++;
}
// ◂

// ▸ 5
const plan = [];
let next = hours.at(-1);
while (next > norm) {
  next--;
  plan.push(next);
}
// ◂
