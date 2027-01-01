// JavaScript #9 · Дополнительно · Очередь на мойку: решение
const cars = ["Тойота", "Хонда", "Мазда"];
console.log(cars.length);

cars.push("Лексус");
console.log(cars.join(", "));

console.log("Помыта: " + cars.shift());

console.log(cars.length, cars[0]);

cars.unshift("Скорая");
console.log(cars[0]);

const place = cars.indexOf("Мазда");
cars[place] = "Субару";
console.log(place, cars.join(", "));

console.log(cars.at(-1));

console.log(cars.join(" | "));
