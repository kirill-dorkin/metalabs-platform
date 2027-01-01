// JavaScript #5 · Самостоятельно · Оценка за тест — решение
let score = 73;
const name = "Айдана";
const retakes = 0;

if (score >= 50) {
  console.log("Сдал");
} else {
  console.log("Не сдал");
}

let grade;
if (score >= 90) {
  grade = 5;
} else if (score >= 75) {
  grade = 4;
} else if (score >= 50) {
  grade = 3;
} else {
  grade = 2;
}
console.log(grade);

switch (grade) {
  case 5:
    console.log("отлично");
    break;
  case 4:
    console.log("хорошо");
    break;
  case 3:
    console.log("удовлетворительно");
    break;
  default:
    console.log("неудовлетворительно");
}

console.log(grade === 5 ? "отличник" : "есть куда расти");

if (grade < 4 && retakes < 2) {
  console.log("Можно пересдать");
}

if (!name) {
  console.log("Ученик без имени");
} else {
  console.log("Ученик: " + name);
}

if (score > 70) {
  score += 1;
}
console.log(score);

console.log(name + ", баллы: " + score + ", оценка: " + grade);
