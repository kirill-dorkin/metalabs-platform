// ═══════════════════════════════════════════════════════════════
//  NestJS #1 · Домашнее задание · ТЗ: модуль категорий
//
//  Запуск: «npm install», потом «npm start» — http://localhost:3000
//  (изменили код — Ctrl+C и снова npm start).
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//  Шпаргалка — SUMMARY.md. Код — в src/app.module.ts, src/app.controller.ts,
//  папке src/categories/.
// ═══════════════════════════════════════════════════════════════

// Данные — в categories.service.ts:
//   export type Category = { id: number; name: string; slug: string };
//   [{ id: 1, name: "Звук", slug: "audio" }, { id: 2, name: "Дом", slug: "home" },
//    { id: 3, name: "Подарки", slug: "gifts" }]


// ── ШАГ 1 · ПРИВЕТСТВИЕ API ────────────────────────────────────
// Что: AppController: @Get() → { name: "Магазин API", version: 1 } (объект — Nest сам сделает JSON).
// Проверка: GET / → 200 · Магазин API



// ── ШАГ 2 · МОДУЛЬ КАТЕГОРИЙ ───────────────────────────────────
// Что: categories.module.ts, categories.controller.ts (@Controller("categories")),
//      categories.service.ts. GET /categories — все.
// Проверка: GET /categories → 200 · 3 шт.



// ── ШАГ 3 · ПОИСК ──────────────────────────────────────────────
// Что: @Query("q") — название содержит q (без учёта регистра).
// Проверка: GET /categories?q=до → 200 · 1 шт.



// ── ШАГ 4 · ОДНА КАТЕГОРИЯ ─────────────────────────────────────
// Что: ParseIntPipe, NotFoundException("Нет категории N"). Ответ — «название /slug».
// Проверка: GET /categories/2 → 200 · Дом /home
//           GET /categories/x → 400 · Validation failed (numeric string is expected)



// ── ШАГ 5 · СОЗДАТЬ ────────────────────────────────────────────
// Проверка: POST /categories → 201 · Игры /games



// ── ШАГ 6 · SLUG УНИКАЛЬНЫЙ ────────────────────────────────────
// Что: такой slug уже есть → ConflictException("Slug games уже занят") (409).
// Проверка: POST /categories → 409 · Slug games уже занят



// ── ШАГ 7 · ПРОВЕРКА ПОЛЕЙ ─────────────────────────────────────
// Что: пустые name или slug → BadRequestException("Нужны name и slug").
// Проверка: POST /categories → 400 · Нужны name и slug



// ── ШАГ 8 · ИЗМЕНИТЬ ───────────────────────────────────────────
// Проверка: PATCH /categories/4 → 200 · Настольные игры /games



// ── ШАГ 9 · СТАТИСТИКА — ВЫШЕ :id ──────────────────────────────
// Что: @Get("stats") → { total: N, longest: самое длинное название }.
//      Метод stats объявите в контроллере ДО @Get(":id").
// Проверка: GET /categories/stats → 200 · {"total":4,"longest":"Настольные игры"}



// ── ШАГ 10 · УДАЛИТЬ ───────────────────────────────────────────
// Что: @Delete(":id") + @HttpCode(204); нет такой — 404.
// Проверка: DELETE /categories/1 → 204
//           DELETE /categories/1 → 404 · Нет категории 1
//           GET /categories → 200 · 3 шт.



// ── ВОПРОСЫ (ответьте письменно здесь, в комментарии) ─────────
// 1) Что делают модуль, контроллер и сервис? Чем это похоже на слои из Node #4?
// 2) Что такое внедрение зависимостей и почему мы не пишем new CategoriesService()?
// 3) Что Nest делает сам вместо нас по сравнению с Express?
//
// Ответы:
//
