// JavaScript #7 · Вместе · Мини-калькулятор — решение
const double = (n) => n * 2;
console.log(double(21));

const sum = (a, b) => a + b;
console.log(sum(2, 3));

const greet = () => "Привет!";
console.log(greet());

const withTax = (price) => {
  const tax = price * 0.12;
  return price + tax;
};
console.log(withTax(1000));

const calc = (a, b, operation) => operation(a, b);
console.log(calc(10, 5, sum), calc(10, 5, (a, b) => a * b));

const hide = () => {
  const secret = 42;
};
hide();
console.log(typeof secret);

if (true) {
  const inside = "блок";
}
console.log(typeof inside);
let outside = "снаружи";
if (true) {
  console.log(outside);
}

let clicks = 0;
const click = () => {
  clicks++;
  return clicks;
};
click();
click();
console.log(click());

const name = "Глобальное";
const show = () => {
  const name = "Внутри";
  return name;
};
console.log(show(), name);
