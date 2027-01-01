// Чек за дружбу. Запуск: npm start -- Айпери мем самса
// Принтер чеков готов: center печатает посередине, row услугу и цену, line черту
import { barcode, center, line, receiptPage, receiptText, row } from "./printer";

type Service = { code: string; title: string; price: number };

// ▸ 1
import { readFile, writeFile } from "node:fs/promises";

const [friend = "Лучший друг", ...codes] = process.argv.slice(2);
center("ЧЕК ЗА ДРУЖБУ");
center("Кому: " + friend);
line();
// ◂

// ▸ 2
const text = await readFile("services.json", "utf8");
const services: Service[] = JSON.parse(text);
const order = services.filter(
  (s) => codes.length === 0 || codes.includes(s.code),
);
order.forEach((s) => row(s.title, s.price));
// ◂

// ▸ 3
const total = order.reduce((sum, s) => sum + s.price, 0);
const discount = total;
line();
row("Итого", total);
row("Скидка друга", -discount);
row("К ОПЛАТЕ", total - discount);
center("Спасибо, что ты есть!");
// ◂

// ▸ 4
const saved = await readFile("counter.json", "utf8");
const last: number = JSON.parse(saved);
const number = last + 1;
await writeFile("counter.json", JSON.stringify(number));
barcode(number);
center("Чек № " + number);
// ◂

// ▸ 5
await writeFile(friend + ".txt", receiptText());
await writeFile(friend + ".html", receiptPage());
console.log("Сохранено: " + friend + ".html");
// ◂
