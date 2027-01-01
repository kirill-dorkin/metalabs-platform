// ═══════════════════════════════════════════════════════════════
//  NestJS #10 · Дополнительно · ТЗ: запись на занятия
//
//  Запуск: один раз «npm install». Дальше команды такие:
//    npm run db:migrate -- --name имя   новая миграция
//    npm run check:api                  ПЕРЕСОЗДАЁТ базу и печатает ответы
//    npm run studio                     таблицы в браузере
//    npm start                          http://localhost:3000
//
//  Готово: PrismaService и EventsController. Кто записывается, говорит
//  заголовок x-user. Пишем схему, начальные данные и EventsService.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · СХЕМА И СИД ────────────────────────────────────────
// Что: две модели в prisma/schema.prisma:
//        Event   { id, title String, seats Int, bookings Booking[] }
//        Booking { id, user String, eventId Int, event (связь с Event, onDelete: Cascade),
//                  createdAt DateTime @default(now()), @@unique([eventId, user]) }
//      Создайте базу: npm run db:migrate -- --name init
//      В src/seed.ts добавьте занятия через upsert: Йога (2 места), Шахматы (5 мест).



// ── ШАГ 2 · СПИСОК ─────────────────────────────────────────────
// Что: метод list(): findMany по порядку id.
// Проверка: GET /events → 200 · Йога (2), Шахматы (5)



// ── ШАГ 3 · ЗАПИСАТЬСЯ: ВСЁ ИЛИ НИЧЕГО ─────────────────────────
// Что: метод book(eventId, user) возвращает this.prisma.$transaction(async (tx) => { … }).
//      Внутри по порядку:
//        1) события нет: 404 «Нет события 9»;
//        2) займите место: updateMany({ where: { id, seats: { gte: 1 } }, data: { seats: { decrement: 1 } } }),
//           count равен 0: 409 «Мест нет»;
//        3) запишите человека: booking.create({ data: { eventId, user }, include: { event: true } }),
//           ошибка с кодом "P2002": 409 «Вы уже записаны» (как в NestJS #8).
// Проверка: POST /events/1/book → 201 · aiperi → Йога
//           POST /events/1/book → 409 · Вы уже записаны
//           GET /events → 200 · Йога (1), Шахматы (5)
//           POST /events/1/book → 201 · bek → Йога
//           POST /events/1/book → 409 · Мест нет
// Подсказка: при повторной записи место УЖЕ списалось, а потом create выдал ошибку.
//      Исключение отменило транзакцию, и место вернулось: Йога (1), а не (0).



// ── ШАГ 4 · ОТМЕНА И КАРТОЧКА ──────────────────────────────────
// Что: метод cancel(eventId, user), всё внутри $transaction:
//      booking.deleteMany({ where: { eventId, user } }), count равен 0: 404 «Вы не записаны».
//      Потом верните место: event.update, seats increment 1.
//      Метод one(id): findUnique вместе с bookings (include), события нет: 404.
// Проверка: DELETE /events/1/book → 204
//           DELETE /events/1/book → 404 · Вы не записаны
//           GET /events → 200 · Йога (1), Шахматы (5)
//           GET /events/1 → 200 · Йога · записаны: bek
//           POST /events/9/book → 404 · Нет события 9
