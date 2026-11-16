// JavaScript #10 · Самостоятельно · Счёт и узоры — решение
for (let i = 5; i >= 1; i--) {
  console.log(i);
}
console.log("Старт!");

const evens = [];
for (let i = 2; i <= 10; i += 2) {
  evens.push(i);
}
console.log(evens.join(" "));

for (const name of ["Айдай", "Бекзат"]) {
  console.log("Привет, " + name + "!");
}

let n = 1;
while (n < 100) {
  n *= 2;
}
console.log(n);

let sum = 0;
for (let i = 1; i <= 100; i++) {
  sum += i;
}
console.log(sum);

let odd = 0;
for (let i = 1; i <= 9; i++) {
  if (i % 2 === 0) continue;
  odd += i;
}
console.log(odd);

for (let i = 1; i <= 50; i++) {
  if (i * i > 50) {
    console.log(i);
    break;
  }
}

for (let row = 1; row <= 3; row++) {
  let line = "";
  for (let s = 1; s <= row; s++) {
    line += "★";
  }
  console.log(line);
}
