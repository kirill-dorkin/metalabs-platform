// JavaScript #7 · Самостоятельно · Игровой счёт — решение
const withBonus = (score, extra) => score + extra;
console.log(withBonus(40, 25));

const isWinner = (score) => score >= 100;
console.log(isWinner(120));

const bonus = () => 50;
console.log(bonus());

const levelName = (level) => {
  if (level >= 10) return "мастер";
  if (level >= 5) return "профи";
  return "новичок";
};
console.log(levelName(10), levelName(5), levelName(4));

const applyTwice = (fn, x) => fn(fn(x));
console.log(applyTwice((n) => n * 2, 3));

let total = 0;
const addRound = (pts) => {
  total += pts;
  return total;
};
addRound(30);
addRound(45);
console.log(addRound(25));

console.log(isWinner(total));

const round = () => {
  const temp = 5;
  return temp;
};
console.log(round(), typeof temp);
