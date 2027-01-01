// JavaScript #6 · Практика урока · Касса кофейни: решение
function greet(name) {
  return "Добро пожаловать, " + name + "!";
}
console.log(greet("Айдай"));

function getTotal(price, count) {
  return price * count;
}
console.log(getTotal(180, 3));

function applyDiscount(sum, percent) {
  return sum - sum * percent / 100;
}
console.log(applyDiscount(540, 10));

console.log(applyDiscount(getTotal(250, 2), 20));

function getDelivery(distance = 1) {
  return distance * 50;
}
console.log(getDelivery(), getDelivery(4));

function chooseCoffee(age) {
  if (age < 18) {
    return "Кофе без кофеина";
  }
  return "Любой кофе";
}
console.log(chooseCoffee(17), chooseCoffee(18));

function printPrice(p) {
  console.log(p + " сом");
}
const r = printPrice(100);
console.log(r);

function formatCheck(name, total) {
  return name + ": " + total + " сом";
}
console.log(formatCheck("Айдай", applyDiscount(getTotal(180, 3), 10)));

function isEven(n) {
  return n % 2 === 0;
}
console.log(isEven(4), isEven(7));
