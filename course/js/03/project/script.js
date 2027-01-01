// Копилка на мечту. Числа с кнопок уже есть в файле bank.js:
// sale: скидка в процентах, gift: сколько подарили,
// spent: сколько потратили, perDay: сколько откладываю в день

// ▸ 1
const dream = "Велосипед";
let price = 18000;
// ◂

// ▸ 2
price -= price * sale / 100;
// ◂

// ▸ 3
let saved = 6000;
saved += gift;
saved -= spent;
// ◂

// ▸ 4
const percent = Math.round(saved / price * 100);
// ◂

// ▸ 5
const left = price - saved;
const days = Math.ceil(left / perDay);
// ◂

// ▸ 6
const weeks = Math.floor(days / 7);
const extraDays = days % 7;
// ◂
