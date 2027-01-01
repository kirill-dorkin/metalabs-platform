// Помощник детектива. Коты лежат в файле cats.js.
// Каждая функция получает ряд котов row, готовый view.js вызывает её сам

// ▸ 1
function search(row, color) {
  return row.find((cat) => cat.color === color);
}
// ◂

// ▸ 2
function place(row, color) {
  return row.findIndex((cat) => cat.color === color);
}
// ◂

// ▸ 3
function hasSleeping(row) {
  return row.some((cat) => cat.sleeps);
}
function allClean(row) {
  return row.every((cat) => cat.clean);
}
// ◂

// ▸ 4
function invite(row, guest) {
  return [...row, guest];
}
// ◂

// ▸ 5
function disguise(cat) {
  return { ...cat, name: "Мистер Икс", hat: true };
}
// ◂

// ▸ 6
function wake(row, id) {
  return row.map((cat) =>
    cat.id === id ? { ...cat, sleeps: false } : cat
  );
}
// ◂
