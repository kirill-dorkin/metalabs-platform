// JavaScript #9 · Домашнее задание · Список покупок — решение
const list = ["хлеб", "молоко", "яйца"];
console.log(list.length);

list.push("сыр");
list.unshift("вода");
console.log(list.join(", "));

list[list.indexOf("молоко")] = "кефир";
console.log(list.join(", "));

console.log(list.pop());
console.log(list.shift());

console.log(list.includes("хлеб"), list.includes("сыр"));

console.log(list.length, list.at(-1));

const extra = "соль;перец".split(";");
list.push(extra[0], extra[1]);
console.log(list.length);

console.log(list.join(", "));

// ОТВЕТЫ
// 1) Индексы начинаются с 0, поэтому номер последнего на 1 меньше длины.
// 2) push возвращает новую длину массива, pop — убранный последний элемент.
// 3) const запрещает заменить переменную целиком, но содержимое массива менять можно.
