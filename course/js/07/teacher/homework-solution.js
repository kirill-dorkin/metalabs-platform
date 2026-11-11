// JavaScript #7 · Домашнее задание · Счётчики и скидки — решение
const discount = (price, percent = 10) => price - price * percent / 100;
console.log(discount(1000), discount(1000, 25));

const formatSom = (n) => n + " сом";
console.log(formatSom(discount(1200)));

let views = 0;
const view = () => {
  views++;
  return views;
};
view();
view();
console.log(view());

const resetViews = () => {
  views = 0;
};
resetViews();
console.log(views);

const pickPrice = (isVip) => (isVip ? discount(1000, 20) : discount(1000));
console.log(pickPrice(true), pickPrice(false));

const applyRule = (price, rule) => rule(price);
console.log(applyRule(500, formatSom), applyRule(500, (p) => p * 2));

const shop = () => {
  const code = "SALE";
  return code + " активен";
};
console.log(shop(), typeof code);

const percent = 5;
const getPercent = () => {
  const percent = 15;
  return percent;
};
console.log(getPercent(), percent);

// ОТВЕТЫ
// 1) Без { } одно выражение возвращается само. С { } нужен явный return.
// 2) Переменная живёт в своих фигурных скобках; после завершения функции её нет, снаружи она не видна.
// 3) Иначе при каждом вызове views создавалась бы заново и была бы 1.
