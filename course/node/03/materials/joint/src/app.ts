// ═══════════════════════════════════════════════════════════════
//  Node.js #3 · Практика вместе · ТЗ: REST API меню на Express
//
//  Запуск: «npm install», потом «npm run dev» — http://localhost:3000.
//  Проверка: второй терминал → «npm run check:api».
//  Проверка типов: «npm run check» — 0 ошибок.
//  Готово: src/main.ts (запуск), src/check.ts (проверка).
// ═══════════════════════════════════════════════════════════════

// Данные — в начало файла:
//   type Drink = { id: number; title: string; price: number };
//   let menu: Drink[] = [
//     { id: 1, title: "Латте", price: 250 },
//     { id: 2, title: "Раф", price: 280 },
//     { id: 3, title: "Капучино", price: 230 },
//   ];


// ── ШАГ 1 · ПРИЛОЖЕНИЕ EXPRESS ─────────────────────────────────
// Что: import express from "express";
//      export function createApp() {
//        const app = express();
//        app.get("/", (req, res) => { res.send("Привет из Express!"); });
//        return app;
//      }
// Проверка: GET / → 200 · Привет из Express!
// Подсказка: сравните с Node #2 — ни writeHead, ни if по req.url.



// ── ШАГ 2 · СПИСОК ─────────────────────────────────────────────
// Что: app.get("/menu", (req, res) => { res.json(menu); });
// Проверка: GET /menu → 200 · 3 шт.
// Подсказка: res.json сам ставит Content-Type и делает JSON.stringify.



// ── ШАГ 3 · ПАРАМЕТР :id ───────────────────────────────────────
// Что: app.get("/menu/:id", …) — const id = Number(req.params.id).
//      Нет — res.status(404).json({ error: "Нет напитка " + id }).
// Проверка: GET /menu/2 → 200 · Раф
//           GET /menu/9 → 404 · Нет напитка 9



// ── ШАГ 4 · СТРОКА ЗАПРОСА ─────────────────────────────────────
// Что: в GET /menu: если req.query.max есть — фильтр по Number(req.query.max).
// Проверка: GET /menu?max=250 → 200 · 2 шт.



// ── ШАГ 5 · СОЗДАТЬ (POST) ─────────────────────────────────────
// Что: app.use(express.json()); — в начале, до маршрутов: тело → req.body.
//      app.post("/menu", …): нужны title (непустой) и price (> 0),
//      id = max + 1, ответ res.status(201).json(новый).
//      Иначе 400 { error: "Нужны title и price" }.
// Проверка: POST /menu → 201 · Флэт уайт
//           POST /menu → 400 · Нужны title и price



// ── ШАГ 6 · ИЗМЕНИТЬ (PATCH) ───────────────────────────────────
// Что: app.patch("/menu/:id", …) — меняем только переданные поля:
//      { ...drink, ...req.body, id }. Нет — 404.
// Проверка: PATCH /menu/4 → 200 · Флэт уайт — 270



// ── ШАГ 7 · УДАЛИТЬ ────────────────────────────────────────────
// Что: app.delete("/menu/:id", …) — filter, ответ res.status(204).end().
// Проверка: DELETE /menu/4 → 204
//           GET /menu → 200 · 3 шт.



// ── ШАГ 8 · ВСЁ ОСТАЛЬНОЕ — 404 ────────────────────────────────
// Что: ПОСЛЕ всех маршрутов: app.use((req, res) => {
//        res.status(404).json({ error: "Не найдено" }); });
// Проверка: GET /nope → 404 · Не найдено
