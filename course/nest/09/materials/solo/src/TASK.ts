// ═══════════════════════════════════════════════════════════════
//  NestJS #9 · Самостоятельно · ТЗ: задачи — миграции и сид
//
//  Команды как в практике урока (каталог): db:migrate -- --name …, db:reset, seed, studio, start, check:api.
//  Готово: модель Task, PrismaService, AppModule с ValidationPipe, заготовка модуля задач.
//  ВНИМАНИЕ: ничего не запустится без первой миграции — это шаг 1.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · МИГРАЦИЯ И СИД ─────────────────────────────────────
// Что: npm run db:migrate -- --name init.
//      src/seed.ts — upsert по id 1–4: «Купить хлеб» (не готово), «Сделать ДЗ» (не готово),
//      «Позвонить маме» (готово), «Убрать комнату» (не готово). npm run db:reset.
// Проверка: GET /tasks → 200 · 4 шт. · Купить хлеб, Сделать ДЗ, Позвонить маме, Убрать комнату



// ── ШАГ 2 · ПРИОРИТЕТ — ВТОРАЯ МИГРАЦИЯ ────────────────────────
// Что: в Task — priority Int @default(2), dueDate DateTime?. npm run db:migrate -- --name priority.
//      В сид — приоритеты: хлеб 1, ДЗ 3, маме 2, комната 2.
//      TasksQueryDto: done? (строка "true"/"false" → boolean через @Transform), sort? ("id" или "priority").
//      list — where по done; sort=priority → orderBy: [{ priority: "desc" }, { id: "asc" }].
// Проверка: GET /tasks?done=false → 200 · 3 шт. · Купить хлеб, Сделать ДЗ, Убрать комнату
//           GET /tasks?sort=priority → 200 · 4 шт. · Сделать ДЗ, Позвонить маме, Убрать комнату, Купить хлеб
// Подсказка: из адреса пришла строка, нужен boolean. Полный набор для done:
//      @IsOptional() @Transform(({ value }) => value === "true") @IsBoolean()
//      Transform импортируют из "class-transformer", как Type. Для sort: @IsOptional() и @IsIn.



// ── ШАГ 3 · DTO И ИЗМЕНЕНИЕ ────────────────────────────────────
// Что: CreateTaskDto — title 2–60, priority? 1–3, done?. UpdateTaskDto = PartialType(…).
//      PATCH /tasks/:id — update, P2025 → 404 «Нет задачи 42».
// Проверка: POST /tasks → 201 · #5 Купить молоко · приоритет 3
//           POST /tasks → 400 · title: от 2 до 60 символов; priority: от 1 до 3
//           PATCH /tasks/5 → 200 · #5 Купить молоко · приоритет 3 · готово
//           PATCH /tasks/42 → 404 · Нет задачи 42



// ── ШАГ 4 · МНОГО СРАЗУ ────────────────────────────────────────
// Что: DELETE /tasks/done — deleteMany({ where: { done: true } }) → { count }.
//      POST /tasks/complete-all — updateMany({ where: { done: false }, data: { done: true } }) → { count }.
// Проверка: DELETE /tasks/done → 200 · {"count":2}
//           GET /tasks → 200 · 3 шт. · Купить хлеб, Сделать ДЗ, Убрать комнату
//           POST /tasks/complete-all → 201 · {"count":3}
//           GET /tasks?done=false → 200 · 0 шт.
// Подсказка: …Many-запросы не бросают P2025 — просто вернут count: 0.
//      Порядок важен только у путей с одним методом: появится @Delete(":id"), ставьте @Delete("done") выше него.
