// ═══════════════════════════════════════════════════════════════
//  NestJS #10 · Самостоятельно · ТЗ: запись на занятия
//
//  Команды: db:migrate -- --name …, db:reset, seed, studio, start, check:api.
//  Готово: PrismaService, EventsController (пути, x-user — кто записывается), заготовка сервиса.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СХЕМА И СИД ────────────────────────────────────────
// Что: Event { id, title String, seats Int, bookings Booking[] }
//      Booking { id, user String, eventId Int → Event (onDelete: Cascade), createdAt DateTime @default(now())
//                @@unique([eventId, user]) }
//      npm run db:migrate -- --name init. Сид — upsert: Йога (2 места), Шахматы (5 мест).



// ── ШАГ 2 · СПИСОК ─────────────────────────────────────────────
// Что: list() — findMany по id.
// Проверка: GET /events → 200 · Йога (2), Шахматы (5)



// ── ШАГ 3 · ЗАПИСАТЬСЯ — В ТРАНЗАКЦИИ ──────────────────────────
// Что: book(eventId, user) → this.prisma.$transaction(async (tx) => {
//        нет события → 404 «Нет события 9»;
//        updateMany({ where: { id, seats: { gte: 1 } }, data: { seats: { decrement: 1 } } }) — count 0 → 409 «Мест нет»;
//        booking.create({ data: { eventId, user }, include: { event: true } }) — "P2002" → 409 «Вы уже записаны».
//      })
// Проверка: POST /events/1/book → 201 · aiperi → Йога
//           POST /events/1/book → 409 · Вы уже записаны
//           GET /events → 200 · Йога (1), Шахматы (5)
//           POST /events/1/book → 201 · bek → Йога
//           POST /events/1/book → 409 · Мест нет
// Подсказка: при повторной записи место УЖЕ списалось, а потом create упал.
//            Исключение откатило транзакцию — место вернулось: Йога (1), а не (0).



// ── ШАГ 4 · ОТМЕНА И КАРТОЧКА ──────────────────────────────────
// Что: cancel — $transaction: booking.deleteMany({ where: { eventId, user } }) — count 0 → 404 «Вы не записаны»,
//      потом event.update seats increment 1. one(id) — findUnique + include bookings, нет → 404.
// Проверка: DELETE /events/1/book → 204
//           DELETE /events/1/book → 404 · Вы не записаны
//           GET /events → 200 · Йога (1), Шахматы (5)
//           GET /events/1 → 200 · Йога · записаны: bek
//           POST /events/9/book → 404 · Нет события 9
