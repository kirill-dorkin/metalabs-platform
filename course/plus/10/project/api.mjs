// Готовый файл: метеостанция. Запуск: node api.mjs, адрес http://localhost:4110/planets. Отвечает через секунду.
import { createServer } from "node:http";

const planets = [
  { id: "mercury", emoji: "🌑", name: "Меркурий", temp: 430, wind: "ветра нет, воздуха тоже" },
  { id: "venus", emoji: "🟡", name: "Венера", temp: 464, wind: "кислотный дождь" },
  { id: "mars", emoji: "🔴", name: "Марс", temp: -63, wind: "пыльная буря" },
  { id: "neptune", emoji: "🔵", name: "Нептун", temp: -200, wind: "2000 км/ч, держите шапку" },
];

let count = 0;
createServer((req, res) => {
  const scan = ++count;
  setTimeout(() => {
    res.setHeader("Content-Type", "application/json");
    res.end(JSON.stringify({ scan, planets }));
  }, 1000);
}).listen(4110, () => console.log("Метеостанция: http://localhost:4110/planets"));
