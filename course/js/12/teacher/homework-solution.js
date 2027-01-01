// JavaScript #12 · Домашнее задание · Журнал оценок — решение
const students = [
  { name: "Бекзат", score: 67, missed: 3 },
  { name: "Айдай", score: 85, missed: 0 },
  { name: "Данияр", score: 48, missed: 6 },
  { name: "Эмир", score: 70, missed: 4 },
  { name: "Нурай", score: 50, missed: 0 },
];

// Шаг 1
students.forEach((s, i) => {
  console.log(`${i + 1}. ${s.name}: ${s.score}`);
});

// Шаг 2
const points = students.map((s) => (s.missed === 0 ? s.score + 5 : s.score));
console.log(points.join(", "));

// Шаг 3
const passed = students.filter((s) => s.score >= 50);
console.log(passed.length);

// Шаг 4
const help = students
  .filter((s) => s.score < 70 && s.missed >= 3)
  .map((s) => s.name)
  .join(", ");
console.log("Нужна помощь: " + help);

// Шаг 5
const passedSum = passed.reduce((sum, s) => sum + s.score, 0);
console.log(passedSum / passed.length);

// Шаг 6
function gradeOf(score) {
  if (score >= 85) return 5;
  if (score >= 70) return 4;
  if (score >= 50) return 3;
  return 2;
}
const grades = students.map((s) => `${s.name}: ${gradeOf(s.score)}`);
console.log(grades.join(", "));

// Шаг 7
const report = {
  students: students.length,
  excellent: students.filter((s) => gradeOf(s.score) === 5).length,
  hours: students.reduce((sum, s) => sum + s.missed * 2, 0),
};
console.log(`Учеников: ${report.students}, отличников: ${report.excellent}, пропущено часов: ${report.hours}`);

// ОТВЕТЫ
// 1) map возвращает новый массив из ответов функции, forEach ничего не возвращает (undefined), только делает действие.
// 2) Условие: true, и элемент остаётся, false, и он выбывает.
// 3) 0 это начало копилки. Без него на пустом массиве будет TypeError, а на массиве объектов сумма сломается.

// БОНУС
const best = students.reduce((top, s) => (s.score > top.score ? s : top), students[0]);
console.log(`Лучший: ${best.name}, ${best.score}`);
