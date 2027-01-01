// Программа светофора. Датчики уже есть в файле city.js:
// cars: сколько машин ждёт, walkers: сколько пешеходов,
// hour: который час, special: "скорая" или пустая строка ""

// ▸ 1
let color;
if (walkers > cars) {
  color = "red";
} else {
  color = "green";
}
// ◂

// ▸ 2
if (hour < 6) {
  color = "yellow";
}
// ◂

// ▸ 3
let text;
switch (color) {
  case "green":
    text = "Едем";
    break;
  case "red":
    text = "Стоим";
    break;
  default:
    text = "Осторожно";
}
// ◂

// ▸ 4
let limit;
if (cars > 8) {
  limit = 30;
} else if (cars > 4) {
  limit = 50;
} else {
  limit = 60;
}
// ◂

// ▸ 5
if (special) {
  color = "green";
  text = "Дорогу: " + special;
}
// ◂

// ▸ 6
const walk = color === "red" ? "Идите" : "Ждите";
const isDay = hour > 7 && hour < 20;
const lamps = isDay ? "off" : "on";
// ◂
