// JavaScript #3 · Практика урока · Калькулятор заказа — решение

// ШАГ 1
const productName = "Наушники";
const price = 1250;
const countText = "3";
const weightText = "2.4 кг";
const orderId = 1047;
console.log(productName, price);

// ШАГ 2
const count = Number(countText);
const weight = parseFloat(weightText);
console.log(typeof count, typeof weight);
console.log(Number(weightText));

// ШАГ 3
const subtotal = price * count;
console.log(subtotal);

// ШАГ 4
const discount = subtotal * 10 / 100;
const afterDiscount = subtotal - discount;
console.log(discount, afterDiscount);

// ШАГ 5
const delivery = Math.ceil(weight) * 150;
const total = afterDiscount + delivery;
console.log(delivery, total);

// ШАГ 6
let bonus = 0;
bonus += Math.floor(total / 100);
bonus++;
bonus *= 2;
console.log(bonus);

// ШАГ 7
const perFriend = total / 4;
console.log(perFriend, Math.ceil(perFriend), perFriend.toFixed(1));

// ШАГ 8
console.log(orderId % 2, orderId % 10);
console.log("Заказ #" + orderId + ": " + total + " сом");

// БОНУС
const deliverySeconds = 5430;
const hours = Math.floor(deliverySeconds / 3600);
const minutes = Math.floor(deliverySeconds % 3600 / 60);
const seconds = deliverySeconds % 60;
console.log(hours + " ч " + minutes + " мин " + seconds + " сек");
