// JavaScript #7 · Практика урока · Мини-калькулятор — решение
const triple = (n) => n * 3;
console.log(triple(15));

const minus = (a, b) => a - b;
console.log(minus(10, 4));

const title = () => "Калькулятор";
console.log(title());

const withTax = (price) => {
  const tax = price * 0.12;
  return price + tax;
};
console.log(withTax(1000));

const calc = (a, b, operation) => operation(a, b);
console.log(calc(10, 5, minus), calc(10, 5, (a, b) => a * b));

const remember = () => {
  const memory = 7;
};
remember();
console.log(typeof memory);

if (true) {
  const inside = "блок";
}
console.log(typeof inside);
let outside = "снаружи";
if (true) {
  console.log(outside);
}

let operations = 0;
const plusOne = (n) => {
  operations++;
  return n + 1;
};
plusOne(5);
plusOne(9);
console.log(plusOne(7), operations);

const name = "Глобальное";
const show = () => {
  const name = "Внутри";
  return name;
};
console.log(show(), name);
