// ═══════════════════════════════════════════════════════════════
//  Node.js #2 · Практика вместе · ТЗ: сервер кофейни
//
//  Запуск: в терминале VS Code один раз «npm install»,
//  потом «npm run dev» — сервер на http://localhost:3000 (перезапуск сам).
//  Проверка: второй терминал → «npm run check:api» — печатает ответы сервера.
//  Проверка типов: «npm run check» — 0 ошибок.
//  Готово: src/main.ts (запуск), src/check.ts (проверка), requests.http.
// ═══════════════════════════════════════════════════════════════

// Данные — перепишите в начало файла:
//   type Drink = { id: number; title: string; price: number };
//   const menu: Drink[] = [
//     { id: 1, title: "Латте", price: 250 },
//     { id: 2, title: "Раф", price: 280 },
//     { id: 3, title: "Капучино", price: 230 },
//   ];


// ── ШАГ 1 · ПЕРВЫЙ СЕРВЕР ──────────────────────────────────────
// Что: import http from "node:http";
//      export function createAppServer() {
//        return http.createServer((req, res) => {
//          res.writeHead(200, { "Content-Type": "text/plain; charset=utf-8" });
//          res.end("Привет из Node!");
//        });
//      }
// Проверка: GET / → 200 · Привет из Node!
// Подсказка: откройте http://localhost:3000 — браузер тоже клиент.



// ── ШАГ 2 · JSON-ОТВЕТ ─────────────────────────────────────────
// Что: помощник function sendJson(res: http.ServerResponse, status: number, data: unknown) —
//      writeHead(status, { "Content-Type": "application/json; charset=utf-8" }),
//      res.end(JSON.stringify(data)).
//      В начале обработчика разберите адрес:
//        const url = new URL(req.url ?? "/", "http://localhost");
//        const path = url.pathname;
//      Если req.method === "GET" и path === "/menu", ответ sendJson(res, 200, menu);
//      путь "/" — текст как в шаге 1.
// Проверка: GET /menu → 200 · application/json · 3 шт.
// Подсказка: после двух строк проверка замрёт: на адрес /nope сервер ещё
//      не отвечает. Нажмите Ctrl+C, это исправит шаг 3.



// ── ШАГ 3 · 404 ────────────────────────────────────────────────
// Что: всё, что не подошло, — sendJson(res, 404, { error: "Не найдено" }).
// Проверка: GET /nope → 404 · Не найдено



// ── ШАГ 4 · ПАРАМЕТР В ПУТИ ────────────────────────────────────
// Что: метод GET и путь начинается с "/menu/": path.startsWith("/menu/") (JavaScript #8).
//      Номер напитка: const id = Number(path.split("/")[2]);
//      split (JavaScript #9) режет "/menu/2" по косой черте: ["", "menu", "2"].
//      Найдите напиток: menu.find((d) => d.id === id), ответ 200.
//      Нет такого: 404 { error: "Нет напитка " + id }.
// Проверка: GET /menu/2 → 200 · Раф
//           GET /menu/9 → 404 · Нет напитка 9



// ── ШАГ 5 · СТРОКА ЗАПРОСА ─────────────────────────────────────
// Что: const max = url.searchParams.get("max"); переменная url есть с шага 2.
//      GET /menu?max=250 — только напитки с ценой <= max.
// Проверка: GET /menu?max=250 → 200 · application/json · 2 шт.



// ── ШАГ 6 · ТЕЛО ЗАПРОСА ───────────────────────────────────────
// Что: async function readBody(req: http.IncomingMessage): Promise<string> {
//        const chunks: Buffer[] = [];
//        for await (const chunk of req) chunks.push(chunk);
//        return Buffer.concat(chunks).toString("utf8");
//      }
//      Обработчик сделайте async.
// Действие: запустите npm run check, должно быть 0 ошибок. Ответы сервера
//      пока прежние: readBody пригодится в шаге 7.



// ── ШАГ 7 · СОЗДАТЬ ЗАКАЗ (POST) ───────────────────────────────
// Что: POST /orders: body = JSON.parse(await readBody(req)).
//      Нужны drinkId (есть в меню) и qty > 0. Заказы — массив orders в памяти,
//      id = длина + 1. Ответ 201: { id, drink: название, qty }.
//      Нет полей — 400 { error: "Нужны drinkId и qty" }.
// Проверка: POST /orders → 201 · заказ 1: Латте × 2
//           POST /orders → 400 · Нужны drinkId и qty
// Подсказка: после этих строк проверка остановится с SyntaxError: она прислала
//      неверный JSON. Так и должно быть, это исправит шаг 8.



// ── ШАГ 8 · НЕВЕРНЫЙ JSON И ЧУЖОЙ МЕТОД ────────────────────────
// Что: JSON.parse в try/catch → 400 { error: "Неверный JSON" }.
//      Путь /menu, но метод не GET — 405 { error: "Метод не поддерживается" }.
// Проверка: POST /orders → 400 · Неверный JSON
//           DELETE /menu → 405 · Метод не поддерживается
