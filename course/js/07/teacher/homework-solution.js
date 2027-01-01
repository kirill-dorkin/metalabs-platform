// JavaScript #7 · Домашнее задание · Счётчики и скидки: решение
const formatSom = (n) => n + " сом";
console.log(formatSom(990));

const discount = (price, percent = 10) => price - price * percent / 100;
console.log(discount(1000), discount(1000, 25));

const packPrice = (price, count) => {
  const sum = price * count;
  if (count >= 3) {
    return discount(sum);
  }
  return sum;
};
console.log(packPrice(500, 2), packPrice(500, 3));

let stock = 5;
const sell = (count) => {
  if (count > stock) {
    return "Не хватает";
  }
  stock -= count;
  return stock;
};
console.log(sell(2));
console.log(sell(3));
console.log(sell(1));

let revenue = 0;
const buy = (price, rule) => {
  const total = rule(price);
  revenue += total;
  return formatSom(total);
};
console.log(buy(1000, discount));
console.log(buy(1000, (p) => p - 300));

console.log(typeof total);

console.log("Выручка: " + formatSom(revenue) + ", осталось: " + stock);

// ОТВЕТЫ
// 1) Без { } одно выражение возвращается само. С { } нужен return.
// 2) Переменная живёт в своих фигурных скобках: total объявлена внутри buy, снаружи её нет.
// 3) 3, 2 и 4: при каждом вызове stock снова 5, склад ничего не помнит. А шаг 7 упадёт: снаружи stock нет.

// ── БОНУС ──
const checkCode = (input) => {
  const code = "SALE";
  return input === code ? discount(1000, 20) : 1000;
};
console.log(checkCode("SALE"), checkCode("HELLO"), typeof code);
