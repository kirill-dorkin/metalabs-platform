// ═══════════════════════════════════════════════════════════════
//  Node.js #5 · Практика · ТЗ: надёжное меню
//
//  Запуск: «npm install», потом «npm run dev» — http://localhost:3000.
//  Проверка: второй терминал → «npm run check:api».
//  Проверка типов: «npm run check» — 0 ошибок.
//
//  Правило урока: всё, что приходит от клиента, — подозрительно.
//  Файлы: src/schemas.ts (схемы zod), src/validate.ts (middleware),
//  src/errors.ts (HttpError и обработчик), этот файл — сборка и маршруты.
//
//  Шаги 7 и 8 делайте, если успели. Не успели: доделайте дома.
// ═══════════════════════════════════════════════════════════════

// Данные — внутри createApp:
//   let menu = [{ id: 1, title: "Латте", price: 250 }, { id: 2, title: "Раф", price: 280 },
//               { id: 3, title: "Капучино", price: 230 }];


// ── ШАГ 1 · КРИВОЙ JSON — 400, А НЕ 500 ────────────────────────
// Что: errors.ts — скопируйте из практики Node.js #4 (src/middleware/errors.ts): там HttpError,
//      notFound и errorHandler. Нет файла: напишите их заново. В errorHandler добавьте
//      особый случай express.json():
//        (err as { type?: string }).type === "entity.parse.failed" → 400 «Неверный JSON».
//      app.ts: express.json(), POST /menu, в конце notFound и errorHandler.
// Проверка: POST /menu → 400 · Неверный JSON



// ── ШАГ 2 · СХЕМА ДАННЫХ (zod) ─────────────────────────────────
// Что: schemas.ts — import { z } from "zod";
//        export const DrinkSchema = z.object({
//          title: z.string().trim().min(2, "Минимум 2 символа"),
//          price: z.number({ invalid_type_error: "Должно быть число" }).int().positive("Цена больше 0"),
//        });
//        export type DrinkInput = z.infer<typeof DrinkSchema>;   — тип из схемы!



// ── ШАГ 3 · MIDDLEWARE ПРОВЕРКИ ────────────────────────────────
// Что: validate.ts — import type { RequestHandler } from "express";
//        import type { z } from "zod";
//        export const validateBody = (schema: z.ZodTypeAny): RequestHandler => (req, res, next) => {
//          const result = schema.safeParse(req.body);
//          if (!result.success) return res.status(400).json({ error: "Ошибка в данных",
//            fields: result.error.flatten().fieldErrors });
//          req.body = result.data;     // уже очищенные данные (trim!)
//          next();
//        };
//      POST /menu → validateBody(DrinkSchema), потом создать (201).
// Проверка: POST /menu → 400 · title: Минимум 2 символа; price: Цена больше 0
//           POST /menu → 201 · Флэт уайт



// ── ШАГ 4 · ПРОВЕРКА СТРОКИ ЗАПРОСА ────────────────────────────
// Что: MenuQuery = z.object({ max: z.coerce.number({ invalid_type_error: "Должно быть число" })
//        .positive().optional() }); validateQuery(schema) — как validateBody, но req.query
//      (результат положите в res.locals.query — req.query менять нельзя).
//      res.locals: место, куда middleware кладёт данные для маршрута.
//        в validateQuery:      res.locals.query = result.data;
//        в маршруте GET /menu: const { max } = res.locals.query;
// Проверка: GET /menu?max=abc → 400 · max: Должно быть число
//           GET /menu?max=250 → 200 · 2 шт.



// ── ШАГ 5 · ПРОВЕРКА ПАРАМЕТРА ПУТИ ────────────────────────────
// Что: IdParams = z.object({ id: z.coerce.number({ invalid_type_error: "Должно быть число" })
//        .int().positive() }); GET /menu/:id с validateParams: как validateQuery, но req.params
//      и res.locals.params. Такого номера в меню нет: 404 «Нет напитка 9» (HttpError, Node.js #4).
// Проверка: GET /menu/abc → 400 · id: Должно быть число
//           GET /menu/9 → 404 · Нет напитка 9



// ── ШАГ 6 · ОГРАНИЧЕНИЕ РАЗМЕРА ────────────────────────────────
// Что: express.json({ limit: "1kb" }); в errorHandler:
//      type === "entity.too.large" → 413 «Слишком большой запрос».
// Проверка: POST /menu → 413 · Слишком большой запрос



// ── ШАГ 7 · ЗАГОЛОВКИ БЕЗОПАСНОСТИ (helmet) ────────────────────
// Что: import helmet from "helmet"; app.use(helmet()) — первым.
//      Он добавит защитные заголовки и уберёт X-Powered-By: Express.
// Проверка: GET /menu → 200 · x-content-type-options: nosniff · x-powered-by: null



// ── ШАГ 8 · НЕ БОЛЬШЕ 3 ИЗМЕНЕНИЙ (rate limit) ─────────────────
// Что: import rateLimit from "express-rate-limit";
//      const writeLimit = rateLimit({ windowMs: 60_000, limit: 3, standardHeaders: "draft-7",
//        legacyHeaders: false, message: { error: "Слишком много запросов" } });
//      POST /menu → writeLimit первым в цепочке маршрута.
// Подсказка: кривой JSON и слишком большое тело отсекаются раньше — их лимит не считает.
// Проверка: POST /menu → 201 · Какао
//           POST /menu → 429 · Слишком много запросов
