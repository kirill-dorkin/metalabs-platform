// JavaScript #1 · Домашнее задание · Визитка в консоли: решение
console.log("*** ВИЗИТКА ***");

const firstName = "Бекзат";
console.log(firstName);

const lastName = "Асанов";
console.log(firstName, lastName);

let followers = 120;
console.log("У меня", followers, "подписчиков");

followers = 150;
console.log("У меня", followers, "подписчиков");

const homeCity = "Бишкек";
console.log("Мой город:", homeCity);

let hobby = "футбол";
console.log("Хобби:", hobby);

hobby = "программирование";
console.log("Хобби:", hobby);

console.log("<h1>", firstName, lastName, "</h1>");

// ОТВЕТЫ
// 1) const: если значение не будет меняться (так начинаем всегда), let: если будем перезаписывать.
// 2) В кавычках это текст «hobby», без кавычек значение переменной hobby.
// 3) Будет ошибка TypeError: Assignment to constant variable.

// ── БОНУС ──
const favoriteSubject = "Физика";
console.log("Любимый предмет:", favoriteSubject);
console.log("*** КОНЕЦ ***");
