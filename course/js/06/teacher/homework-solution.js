// JavaScript #6 · Домашнее задание · Функции магазина — решение
function formatPrice(n) {
  return n + " сом";
}
console.log(formatPrice(990));

function getTotal(price, count = 1) {
  return price * count;
}
console.log(getTotal(990), getTotal(990, 3));

function getDiscount(total) {
  if (total >= 5000) return 15;
  if (total >= 2000) return 10;
  return 0;
}
console.log(getDiscount(2970));

function applyDiscount(total) {
  return total - total * getDiscount(total) / 100;
}
console.log(applyDiscount(2970));

function getDelivery(total, isExpress = false) {
  if (total >= 3000) return 0;
  return isExpress ? 400 : 200;
}
console.log(getDelivery(2673), getDelivery(2673, true));

function makeOrder(price, count, isExpress) {
  const sum = applyDiscount(getTotal(price, count));
  return sum + getDelivery(sum, isExpress);
}
console.log(makeOrder(990, 3, false));

console.log("Итого: " + formatPrice(makeOrder(990, 3, false)));

function isValidCount(n) {
  return n >= 1 && n <= 99;
}
console.log(isValidCount(0), isValidCount(5));

// ОТВЕТЫ
// 1) Параметр — имя в объявлении функции, аргумент — значение, которое передали при вызове.
// 2) return отдаёт результат наружу (его можно сохранить и использовать), console.log только печатает, функция вернёт undefined.
// 3) Маленькие функции легче читать, проверять и переиспользовать; ошибку исправляем в одном месте.
