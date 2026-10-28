// JavaScript #12 · Домашнее задание · Журнал оценок — решение
const students = [
  { name: "Айдай", score: 92 },
  { name: "Бекзат", score: 67 },
  { name: "Чынара", score: 85 },
  { name: "Данияр", score: 48 },
  { name: "Эмир", score: 74 },
];

students.forEach((s, i) => console.log(i + 1 + ". " + s.name + " — " + s.score));

console.log(students.map((s) => s.name).join(", "));

console.log(students.map((s) => s.score).join(", "));

console.log(students.filter((s) => s.score >= 70).length);

console.log(students.filter((s) => s.score < 50).map((s) => s.name).join(", "));

const sum = students.reduce((acc, s) => acc + s.score, 0);
console.log(sum);

console.log(sum / students.length);

const grades = students.map((s) => {
  let grade = 2;
  if (s.score >= 85) grade = 5;
  else if (s.score >= 70) grade = 4;
  else if (s.score >= 50) grade = 3;
  return s.name + ": " + grade;
});
console.log(grades.join(", "));

const best = students.reduce((top, s) => (s.score > top.score ? s : top), students[0]);
console.log(best.name);

console.log(students.filter((s) => s.score >= 70).map((s) => s.name).join(", "));

// ОТВЕТЫ
// 1) map возвращает новый массив из ответов функции, forEach — ничего (undefined), только делает действие.
// 2) Условие: true — элемент остаётся, false — выбрасывается.
// 3) 0 — начальное значение накопителя. Без него на пустом массиве будет TypeError, а на объектах сумма сломается.
