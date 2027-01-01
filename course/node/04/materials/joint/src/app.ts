// ═══════════════════════════════════════════════════════════════
//  Node.js #4 · Практика · ТЗ: меню по слоям
//
//  Запуск: «npm install», потом «npm run dev» — http://localhost:3000.
//  Проверка: второй терминал → «npm run check:api».
//  Проверка типов: «npm run check» — 0 ошибок.
//  Пока шаг не сделан, его строки будут другими: 404 и длинный
//  текст с тегами. Это нормально, ищите строки своего шага.
//
//  Раскладываем API по слоям — каждый файл делает одно:
//    src/middleware/logger.ts      — лог запросов
//    src/middleware/errors.ts      — HttpError, 404 и обработчик ошибок
//    src/middleware/apiKey.ts      — проверка ключа
//    src/menu/menu.repository.ts   — данные (сейчас массив, потом — база)
//    src/menu/menu.service.ts      — правила: проверки, «не найдено»
//    src/menu/menu.controller.ts   — req/res ↔ сервис
//    src/menu/menu.routes.ts       — пути → контроллер
//    src/app.ts                    — сборка (этот файл)
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ЛОГГЕР (первый middleware) ─────────────────────────
// Что: logger.ts — первой строкой типы из Express:
//      import type { NextFunction, Request, Response } from "express";
//      Эта же строка нужна в errors.ts, apiKey.ts и
//      menu.controller.ts (там без NextFunction).
//      Ниже export function logger(req: Request, res: Response, next: NextFunction) {
//        console.log("[лог] " + req.method + " " + req.originalUrl);
//        next();                       // без next запрос дальше не пойдёт!
//      }
//      app.ts — createApp(): app.use(logger) ПЕРВЫМ, app.use(express.json()).
// Проверка: [лог] GET /menu



// ── ШАГ 2 · РЕПОЗИТОРИЙ — ТОЛЬКО ДАННЫЕ ────────────────────────
// Что: menu.repository.ts — массив напитков (Латте 250, Раф 280, Капучино 230) и
//      export const menuRepository = { findAll, findById(id), create(data) } —
//      без проверок и без req/res.



// ── ШАГ 3 · ОШИБКИ С КОДОМ ─────────────────────────────────────
// Что: errors.ts — export class HttpError extends Error {
//        constructor(public status: number, message: string) { super(message); }
//      }



// ── ШАГ 4 · СЕРВИС — ПРАВИЛА ───────────────────────────────────
// Что: menu.service.ts — export const menuService = {
//        list(max?: number) — все или до цены max;
//        get(id) — нет → throw new HttpError(404, "Нет напитка " + id);
//        create(body) — нет title, нет price или price <= 0 →
//          throw new HttpError(400, "Нужны title и price") }.
// Подсказка: сервис не знает про HTTP-ответы — только бросает ошибки с кодом.



// ── ШАГ 5 · КОНТРОЛЛЕР И МАРШРУТЫ ──────────────────────────────
// Что: menu.controller.ts — export const menuController = {
//        list(req, res), get(req, res), create(req, res) }:
//      берут данные из req, зовут сервис, отвечают res.json / res.status(201).json.
//      menu.routes.ts — menuRouter: get "/", get "/:id", post "/".
//      app.ts — app.use("/menu", menuRouter).
// Проверка: GET /menu → 200 · 3 шт.
//           [лог] GET /menu/9
// Подсказка: ответ на /menu/9 пока некрасивый, понятным его
//      сделает обработчик ошибок на шаге 6.



// ── ШАГ 6 · ОБРАБОТЧИК ОШИБОК (4 аргумента) ────────────────────
// Что: errors.ts — notFound(req, res, next): next(new HttpError(404, "Не найдено"));
//      errorHandler(err: Error, req, res, next):
//        HttpError → res.status(err.status).json({ error: err.message });
//        иначе → console.log("[ошибка] " + err.message) и 500 { error: "Ошибка сервера" }.
//      app.ts — в самом конце: app.use(notFound); app.use(errorHandler).
// Проверка: GET /menu/9 → 404 · Нет напитка 9



// ── ШАГ 7 · КЛЮЧ ДЛЯ ИЗМЕНЕНИЙ (middleware маршрута) ───────────
// Что: apiKey.ts — requireKey(req, res, next): заголовок x-api-key !== "secret" →
//      next(new HttpError(401, "Нужен ключ API")), иначе next().
//      menuRouter.post("/", requireKey, menuController.create) — только для POST.
// Проверка: [лог] POST /menu
//           POST /menu → 401 · Нужен ключ API
//           [лог] POST /menu
//           POST /menu → 400 · Нужны title и price
//           [лог] POST /menu
//           POST /menu → 201 · Флэт уайт



// ── ШАГ 8 · СЕРВЕР НЕ ПАДАЕТ ───────────────────────────────────
// Что: app.get("/boom", () => { throw new Error("Сломалось"); }) — до notFound.
//      Ошибку поймает errorHandler: 500 и лог, а сервер работает дальше.
// Проверка: [лог] GET /boom
//           [ошибка] Сломалось
//           GET /boom → 500 · Ошибка сервера
//           [лог] GET /menu?max=250
//           GET /menu?max=250 → 200 · 2 шт.
//           [лог] GET /nope
//           GET /nope → 404 · Не найдено
