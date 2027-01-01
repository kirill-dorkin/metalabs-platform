// JavaScript #6 · Самостоятельно · Конвертер — решение
function celsiusToF(c) {
  return c * 9 / 5 + 32;
}
console.log(celsiusToF(25));

function kmToMiles(km) {
  return Math.round(km * 0.621);
}
console.log(kmToMiles(10));

function somToUsd(som, rate = 87) {
  return Math.round(som / rate);
}
console.log(somToUsd(8700), somToUsd(8700, 90));

function minutesToTime(min) {
  return Math.floor(min / 60) + " ч " + min % 60 + " мин";
}
console.log(minutesToTime(135));

function isHot(c) {
  return c >= 30;
}
console.log(isHot(30), isHot(29));

function describeTemp(c) {
  if (c < 0) return "мороз";
  if (c < 15) return "прохладно";
  if (c < 30) return "тепло";
  return "жара";
}
console.log(describeTemp(-1), describeTemp(0), describeTemp(15), describeTemp(30));

function fahrenheitToC(f) {
  return Math.round((f - 32) * 5 / 9);
}
console.log(fahrenheitToC(95), describeTemp(fahrenheitToC(95)));

function metersToFeet(m) {
  return Math.round(m * 3.28);
}
console.log(metersToFeet(10) + 5);
