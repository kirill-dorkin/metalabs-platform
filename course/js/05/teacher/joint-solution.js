// JavaScript #5 · Вместе · Что надеть — решение
const temp = 8;
const isRaining = true;
const rainChance = 40;
const isSunny = false;
const uvIndex = 3;
const city = "";
const day = "сб";

if (temp >= 15) {
  console.log("Тепло");
} else {
  console.log("Холодно");
}

let clothes;
if (temp < 0) {
  clothes = "Пуховик";
} else if (temp < 10) {
  clothes = "Куртка";
} else if (temp < 20) {
  clothes = "Кофта";
} else {
  clothes = "Футболка";
}
console.log(clothes);

const needUmbrella = isRaining || rainChance > 60;
if (needUmbrella) {
  console.log("Возьми зонт");
}

if (isSunny && uvIndex >= 5) {
  console.log("Нужен крем");
} else {
  console.log("Крем не нужен");
}

if (!city) {
  console.log("Город не указан");
}

switch (day) {
  case "сб":
  case "вс":
    console.log("Выходной — гуляем");
    break;
  case "пт":
    console.log("Пятница");
    break;
  default:
    console.log("Учёба");
}

const coat = temp < 10 ? "да" : "нет";
console.log("Куртка нужна: " + coat);

console.log("Сегодня " + temp + "°: " + clothes + ", зонт — " + (needUmbrella ? "да" : "нет"));
