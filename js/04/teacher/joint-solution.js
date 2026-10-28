// JavaScript #4 · Вместе · Кинотеатр — решение
const age = 16;
const hasTicket = true;
const rating = 16;
const ticketText = "0";
const balance = 450;
const price = 500;
const isVip = false;

const oldEnough = age >= rating;
console.log(oldEnough);

console.log(ticketText === 0);
console.log(Number(ticketText) === 0);

const canEnter = oldEnough && hasTicket;
console.log(canEnter);

const canBuy = balance >= price;
console.log(canBuy);

const needHelp = !canBuy;
console.log(needHelp);

const fastLane = isVip || age < 7;
console.log(fastLane);

const nameInput = "";
const bonusPoints = 0;
const guestName = nameInput || "Гость";
const shownBonus = bonusPoints ?? 100;
console.log(guestName, shownBonus);

console.log("Аня" < "Борис", "10" < "9", 10 < 9);

const withParent = false;
console.log((age >= 18 || withParent) && hasTicket);
