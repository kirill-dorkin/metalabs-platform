// Готовый файл: сервер аэропорта. Запуск: npm run api (отдельный терминал). Остановка: Ctrl+C.
//   http://localhost:4100/flights   вылеты, ответ через 1,5 секунды, статусы меняются
//   http://localhost:4100/baggage   правила багажа, меняются редко
import { createServer } from "node:http";

const flights = [
  { id: "QH101", city: "Ош", time: "10:20", gate: 3 },
  { id: "TK347", city: "Стамбул", time: "10:55", gate: 7 },
  { id: "QH203", city: "Джалал-Абад", time: "11:30", gate: 2 },
  { id: "KC110", city: "Алматы", time: "12:05", gate: 5 },
  { id: "FZ726", city: "Дубай", time: "12:40", gate: 9 },
];
const statuses = ["регистрация", "посадка", "вылетел"];

let asked = 0;
createServer((req, res) => {
  const send = (body, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };
  console.log("спросили", req.url);
  if (req.url === "/baggage") return send({ free: 23, hand: 8, checked: new Date().toLocaleTimeString("ru") });
  if (req.url !== "/flights") return send({ message: "Нет такого адреса" }, 404);
  const n = ++asked;
  setTimeout(() => send({ number: n, flights: flights.map((f, i) => ({ ...f, status: statuses[(n + i) % 3] })) }), 1500);
}).listen(4100, () => console.log("Сервер аэропорта: http://localhost:4100/flights"));
