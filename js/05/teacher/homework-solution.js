// JavaScript #5 · Домашнее задание · Тарифы такси — решение
const carClass = "comfort";
const distance = 14;
const hour = 23;
const promo = "ML10";
const minPrice = 150;

let perKm;
switch (carClass) {
  case "economy":
    perKm = 20;
    break;
  case "comfort":
    perKm = 28;
    break;
  case "business":
    perKm = 45;
    break;
  default:
    perKm = 20;
}
console.log(perKm);

let price = distance * perKm;
console.log(price);

let discount;
if (distance > 30) {
  discount = 15;
} else if (distance > 10) {
  discount = 5;
} else {
  discount = 0;
}
console.log(discount);

price = Math.round(price - price * discount / 100);
console.log(price);

if (hour >= 22 || hour < 6) {
  price = Math.round(price * 1.2);
}
console.log(price);

const promoOff = promo === "ML10" ? 0.1 : 0;
price = Math.round(price * (1 - promoOff));
console.log(price);

if (price < minPrice) {
  price = minPrice;
}
console.log("Итого: " + price + " сом");

if (!promo) {
  console.log("Без промокода");
} else {
  console.log("Промокод: " + promo);
}

console.log(carClass === "business" ? "бизнес" : "обычный");

// ОТВЕТЫ
// 1) 40 км больше и 30, и 10 — сработало бы первое true. Строгое условие выше, иначе скидка 15% никогда не наступит.
// 2) Выполнение «провалится» в следующий case и перезапишет значение.
// 3) switch — когда одно значение сравниваем с конкретными вариантами. if — для диапазонов и сложных условий.
