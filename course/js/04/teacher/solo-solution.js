// JavaScript #4 · Самостоятельно · Доставка — решение
const weight = 12;
const maxWeight = 20;
const distance = 35;
const city = "Бишкек";
const isPaid = false;
const promo = "";

console.log(weight <= maxWeight);
console.log(city === "Бишкек");
console.log(distance > 30);
const canDeliver = weight <= maxWeight && city === "Бишкек";
console.log(canDeliver);
const needExtra = distance > 30 || weight > 15;
console.log(needExtra);
const needPayment = !isPaid;
console.log(needPayment);
console.log(promo || "без промокода");
console.log("Ош" === "ош", "Ош" === "Ош");
