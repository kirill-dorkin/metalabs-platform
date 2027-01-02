// Печенье с предсказанием. Запускать: node fortune.js Имя
const fs = require("node:fs");

const name = process.argv[2] || "Гость";
const list = [
  "сегодня код заработает с первого раза",
  "вас ждёт горячая самса",
  "ошибка найдётся в той строке, куда вы не смотрели",
  "кто-то оценит ваш сайт",
];
const text = name + ": " + list[name.length % list.length];

console.log(text);
console.log("Node " + process.version.split(".")[0] + ", система " + process.platform);
fs.appendFileSync("history.txt", text + "\n");
