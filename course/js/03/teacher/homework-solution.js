// JavaScript #3 · Домашнее задание · Поездка на Иссык-Куль: решение

// ШАГ 1
const distance = parseFloat("250.5 км");
console.log(distance);

// ШАГ 2
const liters = Math.ceil(distance * 8 / 100);
console.log(liters);

// ШАГ 3
const minutes = Math.round(distance / 65 * 60);
console.log(minutes);

// ШАГ 4
const gasPrice = parseInt("74 сом");
const fuelCost = liters * gasPrice;
console.log(fuelCost);

// ШАГ 5
const perPerson = (fuelCost + 120) / 3;
console.log(perPerson);

// ШАГ 6
const driven = 130;
console.log(40 - driven % 40);

// ШАГ 7
let money = 2000;
money -= perPerson;
money += 300;
money /= 2;
console.log(money);

// ШАГ 8
const corn = Math.floor(money / 90);
console.log("Осталось " + money + " сом, кукурузы: " + corn);

// ОТВЕТЫ
// 1) % это остаток от деления, а не процент. 10% от цены: price * 10 / 100.
// 2) Если округлить литры вниз, бензина не хватит до озера, поэтому вверх. Часть кукурузы не купить, считаем только целые штуки, поэтому вниз.
// 3) "9.501": toFixed возвращает строку, и + склеивает её с единицей.

// ── БОНУС ──
console.log(4583 % 100);
console.log("Средняя скорость " + Math.round(distance / 3.7) + " км/ч");
console.log((fuelCost * 5 / 100).toFixed(2));
