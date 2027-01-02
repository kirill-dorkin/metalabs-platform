// Готовый файл: сервер проката. Запуск: npm run api (отдельный терминал). Остановка: Ctrl+C.
//   http://localhost:4100/scooters      все самокаты, ответ через секунду
//   http://localhost:4100/scooters/3    один самокат, нет такого: код 404
//   http://localhost:4100/tariff        цены, меняются редко
import { createServer } from "node:http";

const places = ["Ала-Тоо", "Дубовый парк", "Ошский базар", "Южные ворота", "Филармония", "Политех"];
const scooters = places.map((place, i) => ({ id: i + 1, place, battery: [92, 15, 64, 38, 100, 7][i] }));
const wait = (ms) => new Promise((ok) => setTimeout(ok, ms));

createServer(async (req, res) => {
  const send = (body, status = 200) => {
    res.writeHead(status, { "Content-Type": "application/json" });
    res.end(JSON.stringify(body));
  };
  console.log("спросили", req.url);
  if (req.url === "/tariff") return send({ start: 30, minute: 7, updated: new Date().toLocaleTimeString("ru") });
  await wait(1000);
  // на ходу самокаты разряжаются
  for (const s of scooters) s.battery = Math.max(0, s.battery - 1);
  if (req.url === "/scooters") return send(scooters);
  const one = scooters.find((s) => req.url === "/scooters/" + s.id);
  return one ? send(one) : send({ message: "Такого самоката нет" }, 404);
}).listen(4100, () => console.log("Сервер проката: http://localhost:4100/scooters"));
