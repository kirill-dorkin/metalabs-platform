// JavaScript #8 · Домашнее задание · Генератор никнеймов: решение
const input = "  Бекзат Алиев ";
const year = 2010;
const city = "Бишкек";
console.log(city, input.length);

const fullName = input.trim();
console.log(fullName.length);

const space = fullName.indexOf(" ");
const firstName = fullName.slice(0, space);
const lastName = fullName.slice(space + 1);
console.log(firstName + "/" + lastName);

const initials = `${firstName[0]}.${lastName[0]}.`;
console.log(initials);

const nick = firstName.slice(0, 3).toLowerCase() + "_" + lastName.slice(0, 3).toLowerCase() + (year % 100);
console.log(nick);

console.log(nick.length, nick.length >= 5 && nick.length <= 9);

const taken = "Асан_07, Бек_Али10, Нур_12";
const busy = taken.toLowerCase().includes(nick);
console.log(busy);

let login = nick;
if (busy) {
  login = login + "_" + city.slice(0, 3).toUpperCase();
}
console.log(login);

console.log(`${firstName} (${initials}), возраст: ${2027 - year}, ник: ${login}`);

// ОТВЕТЫ
// 1) Номера начинаются с 0, поэтому последний length - 1. Номера s.length нет: будет undefined.
// 2) Строки не меняются: метод отдал новую строку, а input прежний. Новую строку мы положили в fullName.
// 3) Не нужно следить за плюсами, пробелами и кавычками; значения и расчёты вставляют прямо в текст.

// ── БОНУС ──
console.log(lastName[0] + "*".repeat(lastName.length - 1));
console.log("#" + city.toLowerCase());
