// JavaScript #3 · Домашнее задание · Калькулятор доставки — решение

// ШАГ 1
const priceText = "1890 сом";
const quantity = 4;
const weightPerItem = 0.35;
const distanceText = "7.3 км";
const deliverySeconds = 2710;
const price = parseInt(priceText);
const distance = parseFloat(distanceText);
console.log(price, distance);

// ШАГ 2
const subtotal = price * quantity;
console.log(subtotal);

// ШАГ 3
const weight = Math.ceil(weightPerItem * quantity);
console.log(weight);

// ШАГ 4
const delivery = 99 + Math.ceil(distance) * 25 + weight * 40;
console.log(delivery);

// ШАГ 5
const discount = Math.round(subtotal * 7 / 100);
console.log(discount);

// ШАГ 6
const total = subtotal - discount + delivery;
console.log(total);

// ШАГ 7
console.log(total / 3);

// ШАГ 8
const minutes = Math.floor(deliverySeconds / 60);
const seconds = deliverySeconds % 60;
console.log("Доставим через " + minutes + " мин " + seconds + " сек");

// ШАГ 9
let points = 0;
points += Math.floor(total / 100);
points *= 2;
points--;
console.log(points);

// ШАГ 10
console.log(total % 2);
