// JavaScript #1 · Домашнее задание · Визитка в консоли — решение
console.log("=== ВИЗИТКА ===");

const firstName = "Бекзат";
console.log(firstName);

const lastName = "Асанов";
console.log(lastName);

let age = 14;
console.log("Возраст:", age);

age = 15;
console.log("Возраст:", age);

const city = "Бишкек";
console.log("Город:", city);

let hobby = "футбол";
console.log("Хобби:", hobby);

hobby = "программирование";
console.log("Хобби:", hobby);

const school = "MetaLabs";
console.log("Учусь в", school);

console.log("=== КОНЕЦ ===");

// ОТВЕТЫ
// 1) const — если значение не будет меняться (по умолчанию), let — если будем перезаписывать.
// 2) В кавычках — просто текст «city», без кавычек — значение переменной city.
// 3) Будет ошибка TypeError: Assignment to constant variable.
