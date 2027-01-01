// JavaScript #4 · Вместе · Кинотеатр — решение
const age = 12;
const hasTicket = true;
const rating = 12;
const popcornText = "0";
const balance = 450;
const price = 500;
const isVip = true;

const oldEnough = age >= rating;
console.log(oldEnough);

console.log(popcornText === 0);
console.log(Number(popcornText) === 0);

const canEnter = oldEnough && hasTicket;
console.log(canEnter);
const friendTicket = false;
console.log(oldEnough && friendTicket);

const canBuy = balance >= price;
console.log(canBuy);

const needHelp = !canBuy;
console.log(needHelp);

const fastLane = isVip || age >= 65;
console.log(fastLane);

const hallInput = "";
const freeSeats = 0;
const hallName = hallInput || "Зал не указан";
const shownSeats = freeSeats ?? 50;
console.log(hallName, shownSeats);

console.log("Аня" < "Борис", "10" < "9", 10 < 9);

const withParent = false;
console.log((age >= 18 || withParent) && hasTicket);
const guestAge = 20;
const guestTicket = false;
console.log((guestAge >= 18 || withParent) && guestTicket);
