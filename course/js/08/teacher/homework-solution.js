// JavaScript #8 · Домашнее задание · Генератор никнеймов — решение
const firstName = "Бекзат";
const lastName = "Алиев";
const year = 2010;
const city = "Бишкек";

console.log(firstName[0] + lastName[0]);

const nick = firstName.slice(0, 3).toLowerCase() + "_" + lastName.slice(0, 3).toLowerCase() + (year % 100);
console.log(nick);

console.log(nick.length, nick.length >= 5 && nick.length <= 12);

console.log(nick.includes("_"));

console.log("#" + city.toUpperCase());

const email = `${nick}@mail.kg`;
console.log(email);

console.log(email.endsWith(".kg"));

console.log(lastName[0] + "*".repeat(lastName.length - 1));

console.log(`Игрок ${firstName} ${lastName[0]}. — ${nick}`);

// ОТВЕТЫ
// 1) Индексы начинаются с 0, поэтому последний — length - 1; s[s.length] — за границей, undefined.
// 2) Строки неизменяемы: метод вернул новую строку, а мы её не сохранили.
// 3) Не нужно следить за плюсами, пробелами и кавычками; можно вставлять выражения прямо в текст.
