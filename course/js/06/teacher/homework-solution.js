// JavaScript #6 · Домашнее задание · Прокат велосипедов: решение
function formatPrice(n) {
  return n + " сом";
}
console.log(formatPrice(200));

function getRent(price, hours = 1) {
  return price * hours + 50;
}
console.log(getRent(200), getRent(200, 3));

function getPercent(hours) {
  if (hours >= 6) {
    return 20;
  }
  if (hours >= 3) {
    return 10;
  }
  return 0;
}
console.log(getPercent(6), getPercent(3), getPercent(2));

function getSale(rent, hours) {
  return rent - rent * getPercent(hours) / 100;
}
console.log(getSale(650, 3), getSale(250, 1));

function getDeposit(hours) {
  return hours >= 5 ? 1000 : 500;
}
console.log(getDeposit(4), getDeposit(5));

function getPayment(price, hours) {
  const rent = getRent(price, hours);
  const sale = getSale(rent, hours);
  return sale + getDeposit(hours);
}
console.log("К оплате: " + formatPrice(getPayment(200, 5)));

// ОТВЕТЫ
// 1) Параметр это имя в объявлении функции, аргумент это значение, которое передали при вызове.
// 2) return отдаёт результат наружу: его можно сохранить и считать с ним дальше. console.log только печатает, и такая функция вернёт undefined.
// 3) Маленькие функции легче читать, проверять и использовать ещё раз. Ошибку исправляем в одном месте.

// ── БОНУС ──
function isValidHours(n) {
  return n >= 1 && n <= 12;
}
console.log(isValidHours(0), isValidHours(1), isValidHours(12), isValidHours(13));

function getClientDeposit(hours, isRegular = false) {
  return isRegular ? getDeposit(hours) / 2 : getDeposit(hours);
}
console.log(getClientDeposit(4), getClientDeposit(4, true));
