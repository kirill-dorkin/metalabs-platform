// ═══════════════════════════════════════════════════════════════
//  NestJS #3 · Самостоятельно · ТЗ: школа
//
//  Запуск: «npm install» один раз, потом «npm start».
//  Проверка: «npm run check:api». Проверка типов: «npm run check».
//  Видите «can't resolve dependencies»? Сервер не запустился:
//  прочитайте в этой строке, какой сервис не найден.
//
//  Готово: students (ученики), заготовка grades (оценки), config.ts,
//  grades/grading.ts (две шкалы), common/logger.service.ts.
//  Всё как в магазине — подглядывать можно.
// ═══════════════════════════════════════════════════════════════


// ── ШАГ 1 · ОЦЕНКИ ЗНАЮТ УЧЕНИКОВ ──────────────────────────────
// Что: StudentsModule — exports: [StudentsService]. GradesModule — imports: [StudentsModule].
//      GradesService получает StudentsService в конструкторе.
//      add(body): ученик = students.findOne(body.studentId), сохранить оценку,
//      вернуть строку "Айпери Иванова: Математика 85".
// Проверка: POST /grades → 201 · Айпери Иванова: Математика 85
//           POST /grades → 404 · Нет ученика 9



// ── ШАГ 2 · НАСТРОЙКИ ШКОЛЫ ────────────────────────────────────
// Что: common/common.module.ts — @Global(), провайдер { provide: SCHOOL_CONFIG, useValue: config },
//      exports. AppModule — imports: [CommonModule, GradesModule].
//      AppController — "Школа №5 · проходной балл 60".
//      GradesService — оценка не от 0 до maxScore → 400 "Оценка от 0 до 100".
// Проверка: GET / → 200 · Школа №5 · проходной балл 60
//           POST /grades → 400 · Оценка от 0 до 100
//           POST /grades → 201 · Айпери Иванова: Физика 55



// ── ШАГ 3 · ОТЧЁТ И ШКАЛА ──────────────────────────────────────
// Что: GradesModule — { provide: GRADING, useClass: FivePointGrading }.
//      GradesService — @Inject(GRADING) private readonly grading: Grading.
//      report(id): среднее (Math.round) → "Айпери Иванова: среднее 70 · оценка 4".
//      Нет оценок → NotFoundException("У Бекзат Асанов ещё нет оценок").
// Проверка: GET /grades/report/1 → 200 · Айпери Иванова: среднее 70 · оценка 4
//           GET /grades/report/2 → 404 · У Бекзат Асанов ещё нет оценок
// Подсказка: замените на useClass: PassFailGrading — будет «сдал». Ему нужен SCHOOL_CONFIG,
//            и Nest передаст его сам: внедрение работает и внутри подменённых классов.



// ── ШАГ 4 · ЖУРНАЛ ─────────────────────────────────────────────
// Что: CommonModule: LoggerService добавьте в providers и exports.
//      Там же, в common.module.ts, создайте LogsController: @Get("logs")
//      возвращает logger.all(). Добавьте его в controllers модуля.
//      add пишет "оценка: Айпери Иванова 85".
// Проверка: GET /logs → 200 · оценка: Айпери Иванова 85; оценка: Айпери Иванова 55
