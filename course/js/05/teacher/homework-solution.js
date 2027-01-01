// JavaScript #5 · Домашнее задание · Тарифы такси: решение
const carClass = "comfort";
const distance = 14;
const hour = 23;
const promo = "ML10";
console.log("Заказ: " + distance + " км");

let perKm;
switch (carClass) {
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

const promoOff = promo ? 50 : 0;
price -= promoOff;
console.log(price);

if (hour >= 22 || hour < 6) {
  price = Math.round(price * 1.2);
}
console.log("Итого: " + price + " сом");

// ОТВЕТЫ
// 1) 40 км больше и 30, и 10: сработало бы первое true. Если «больше 10» стоит выше, скидка 15% никогда не наступит.
// 2) Выполнение пойдёт в следующий case и перезапишет значение.
// 3) switch: одно значение сравниваем с конкретными вариантами. if: для диапазонов (больше, меньше) и сложных условий.

// ── БОНУС ──
const minPrice = 150;
if (price < minPrice) {
  price = minPrice;
}
console.log(price);
console.log(carClass === "business" ? "бизнес" : "обычный");
