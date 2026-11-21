# Уроки групп готовятся сами + запись урока — план работ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** у каждой группы занятия и ссылки уроков появляются сами по расписанию и программе; после урока преподаватель вставляет только запись YouTube (части, «записи нет», запись другой группы).

**Architecture:** занятия не хранятся, а считаются из расписания группы (`scheduledSlots`) и программы (`program.js`), с поправками (отмена, перенос) в новой таблице `session_changes`. Ссылки уроков создаются лениво при открытии кабинета (как уведомления). Записи — новая таблица `lesson_recordings`, ключ — группа + урок. Всё через существующие слои: `server/services/*`, `server/api.js`, `web/teacher/*`.

**Tech Stack:** Node 22+, Express 5, SQLite (локально) / PostgreSQL (Neon), браузерный JS без сборщика, `node:test` + Chrome DevTools Protocol (`tests/ui/smoke.test.js`).

**Spec:** `docs/TZ.md`, раздел 3 «Преподаватель» (утверждён 22.11): 3.1, 3.2, 3.3 (кроме напоминаний), 3.5, 3.9.
Не в этом плане (следующие планы): кабинет ученика «Мои уроки» (часть 2; до него ученик видит запись по ссылке урока и на личной странице), уведомление «Урок без вас» (нужна рассылка), ДЗ и отзыв (3.5а), напоминания и еженедельные сообщения (3.3, 3.6), роль «Саппорт» и замена преподавателя (часть 4 «Фундамент»), главы по слайдам, запись силами платформы.

## Global Constraints

- Схема только растёт: `CREATE TABLE IF NOT EXISTS`, новые столбцы — `MIGRATIONS` в `server/db.js`. Никаких DROP / DELETE данных учеников (CLAUDE.md).
- Код одинаково работает на SQLite и PostgreSQL; любая новая таблица — прогон `npm run test:pg` (временный кластер, не порт 55432).
- Ошибка из жизни → сначала падающий тест; новая функция → строка в `docs/SCENARIOS.md` и тест на сценарий; изменение поведения → `docs/STATUS.md` в том же коммите.
- Ссылки уроков — только по правилам программы: `program.assertLink(groupId, lessonId)`; создавать только для `next` и `after` (как сейчас).
- Окно планирования занятий — 14 дней (ТЗ 3.2, «предложение: 2 недели»).
- Запись — только ссылка YouTube «доступ по ссылке»; видео в платформу не загружаем (ТЗ 3.8).
- Тексты интерфейса по-русски, без длинного тире «—».
- Выкладка — по `docs/HANDBOOK.md` §5а, не во время уроков (`docs/schedule.json`).

## Review Focus

1. Ссылка не YouTube, ссылка на плейлист, `shorts`, `live`, с `?t=` или `&list=` — принимаем только видео, храним 11-символьный id; чужие адреса → ошибка с понятным текстом (Task 5).
2. Группа без расписания или без места в программе — никаких занятий и ссылок, без ошибок; дело «Задать расписание» остаётся (Task 2, 3).
3. Перенос занятия на время, где уже есть занятие этой группы, или в прошлое → отказ с текстом (Task 2).
4. Запись другой группы взяли, а потом у той группы её заменили → у нас остаётся то, что было на момент выбора (копия id, не ссылка на чужую строку) (Task 5).
5. Объединённые группы (`group_merges`, ссылки-псевдонимы `alias_of`): запись и занятия — у продолжающей группы; ученик влитой группы по старой ссылке видит запись (Task 5, 8).

---

### Task 1: Таблицы занятий и записей

**Files:**
- Modify: `server/db.js` (SCHEMA и комментарий в шапке)
- Test: `tests/lesson/recordings.test.js` (новый; первый тест — таблицы есть и пишутся)

**Interfaces:**
- Produces: таблицы
  - `session_changes (group_id TEXT NOT NULL, slot_at BIG NOT NULL, kind TEXT NOT NULL /* 'cancel' | 'move' */, to_at BIG, created_at BIG NOT NULL, PRIMARY KEY (group_id, slot_at))`
  - `lesson_recordings (id TEXT PRIMARY KEY, group_id TEXT NOT NULL, lesson_id TEXT NOT NULL, part INTEGER NOT NULL, kind TEXT NOT NULL /* 'video' | 'none' */, video_id TEXT, from_group TEXT, created_at BIG NOT NULL, UNIQUE (group_id, lesson_id, part))`, индекс `lesson_recordings_lesson (lesson_id)`.

- [ ] **Step 1:** тест `таблицы занятий и записей создаются и принимают строки` — `getDb()`, `INSERT` в обе таблицы, `SELECT` возвращает строку.
- [ ] **Step 2:** `node --test tests/lesson/recordings.test.js` → FAIL «no such table».
- [ ] **Step 3:** добавить обе таблицы в `SCHEMA` (тип `${big}`), строки в комментарий шапки.
- [ ] **Step 4:** тест PASS; `npm run test:pg` PASS.
- [ ] **Step 5:** commit `Таблицы занятий (поправки) и записей уроков`.

### Task 2: Занятия группы на 14 дней (план, отмена, перенос)

**Files:**
- Create: `server/services/sessions.js`
- Modify: `server/api.js` (маршруты), `server/services/analytics.js` (`overview` отдаёт `sessions`)
- Test: `tests/lesson/sessions.test.js`

**Interfaces:**
- Consumes: `scheduledSlots(schedule, from, to)` (`attendance.js`), `program(groupId, now)` (`program.js`, поле `tracks[].lessons[{id, done}]`, `ORDER`, `AFTER`).
- Produces:
  - `plan(group, p, now = Date.now(), days = 14) → [{ at: number, slot: number, lessonId: string|null, moved: boolean }]` — слоты из расписания на `[now − 90 мин, now + days]`, без отменённых, перенесённые — по `to_at`; урок: k-й ещё не пройденный урок в порядке `ORDER` среди направлений, которые откроются по `AFTER` (k — номер занятия начиная с ближайшего непрошедшего). `lessonId = null`, если программа не задана.
  - `cancel(groupId, slotAt)`, `move(groupId, slotAt, toAt)`, `restore(groupId, slotAt)` → `plan(...)`.
  - `GET /api/teacher/groups/:id/sessions`, `POST /api/teacher/groups/:id/sessions/:slot/cancel|move|restore` (`move` body `{ to }`, мс).
  - `overview()` элементы получают `sessions` (первые 14 дней).

- [ ] **Step 1:** тесты в `sessions.test.js`:
  - `по расписанию пн/ср 19:00 — занятия на 14 дней, уроки по порядку программы` (группа с местом `js/14`, `plan` → `lessonId` `js/14`, `js/15`, `js/16`…);
  - `отменили занятие — уроки сдвигаются, ни один не пропущен`;
  - `перенесли на четверг 18:00 — занятие в четверг с тем же уроком`;
  - `перенос в прошлое или на время другого занятия группы — 400 с текстом` (Review Focus 3);
  - `нет расписания или места в программе — пустой план, без ошибки` (Review Focus 2);
  - `«вернуть» отменённое — снова в плане`.
- [ ] **Step 2:** FAIL (нет модуля).
- [ ] **Step 3:** `sessions.js` по Interfaces; маршруты; `overview` — `sessions: plan(...)` (группы уже считаются параллельно).
- [ ] **Step 4:** PASS; `npm test` PASS.
- [ ] **Step 5:** commit `Занятия группы на 2 недели: уроки по программе, отмена и перенос`.

### Task 3: Ссылки уроков создаются сами

**Files:**
- Modify: `server/services/sessions.js` (`prepareRooms`), `server/api.js` (`/groups-board` вызывает до ответа)
- Test: `tests/lesson/sessions.test.js`

**Interfaces:**
- Consumes: `live.create(lessonId, undefined, 'ready', groupId)` (повторный вызов возвращает существующую), `program.lessonStatus(p, group, lessonId).canLink`.
- Produces: `prepareRooms(group, p) → [{ lessonId, code, created: boolean }]` — для `next` и `after` каждого открытого направления, только при `canLink`.

- [ ] **Step 1:** тесты: `открыли «Сегодня» — у группы есть ссылки на следующий урок и на один после` (через `GET /api/teacher/groups-board`, потом `GET /api/live/rooms?lesson=js/14` содержит группу); `второй раз — новые ссылки не создаются`; `группа без места в программе — ссылок нет` (Review Focus 2).
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** реализовать; вызвать в `/groups-board` до `live.rooms`.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** commit `Ссылки уроков групп создаются сами: следующий урок и один после`.

### Task 4: «Не закончили, продолжим на следующем»

**Files:**
- Modify: `server/services/program.js` (`markContinue`), `server/api.js`, `web/teacher/lesson.js` (кнопка на вкладке «После урока»)
- Test: `tests/lesson/sessions.test.js`, `tests/ui/smoke.test.js`

**Interfaces:**
- Produces: `markContinue(groupId, lessonId, now) → program` — `upsert(..., 'undone', 'continue', now)`; разрешено, если `lessonStatus` = `done` или `continue` и последнее занятие этого урока не старше 2 дней; иначе 409 с текстом. `POST /api/teacher/groups/:id/lessons/:track/:n/continue`.

- [ ] **Step 1:** тесты: `урок прошёл трансляцией 80 мин, «Продолжим» — следующее занятие с тем же уроком, дальше всё сдвинуто` (через `plan`); `через 3 дня — 409`; UI: кнопка «Не закончили, продолжим на следующем» видна на «После урока» прошедшего урока и исчезает после нажатия.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** реализовать.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** commit `«Продолжим на следующем»: урок не уложился в занятие`.

### Task 5: Записи урока (сервер)

**Files:**
- Create: `server/services/recordings.js`
- Modify: `server/api.js`
- Test: `tests/lesson/recordings.test.js`

**Interfaces:**
- Produces:
  - `videoId(url: string) → string` — принимает `youtube.com/watch?v=ID`, `youtu.be/ID`, `youtube.com/live/ID`, `m.youtube.com/...`, с любыми `t=`, `si=`, `list=`; `shorts/` и ссылки без видео → `HttpError(400, 'Нужна ссылка на видео YouTube, например youtube.com/watch?v=…', { field: 'url' })`.
  - `list(groupId, lessonId) → { kind: 'video'|'none'|null, parts: [{ part, videoId, url, fromGroup }] }`.
  - `setPart(groupId, lessonId, part, url)` (part 1… — заменить или добавить следующей), `markNone(groupId, lessonId)`, `borrow(groupId, lessonId, fromGroupId)` (копирует `video_id` всех частей, `from_group` = источник), `others(lessonId, exceptGroupId) → [{ groupId, title, parts }]`.
  - `missing(groupId, meetings) → lessonId[]` — уроки, проведённые ≥ 15 мин за 2 дня, без записи и без «записи нет».
  - Маршруты: `GET/POST /api/teacher/groups/:id/lessons/:track/:n/recording` (`{ part, url }` | `{ none: true }` | `{ from }`); публичный `GET /api/live/:code/recording` — запись урока по ссылке группы (с учётом `alias_of`).

- [ ] **Step 1:** тесты: `videoId` по всем формам из Review Focus 1 (по одному `assert` на форму, включая отказ для `shorts`, `vimeo.com`, пустой строки); `две части по порядку`; `«записи нет» убирает урок из missing`; `взяли запись 16 группы — копия; у 16 заменили — у нас прежняя` (Review Focus 4); `по ссылке влитой группы — запись продолжающей` (Review Focus 5); `без входа преподавателя POST — 401`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** реализовать.
- [ ] **Step 4:** PASS; `npm run test:pg` PASS.
- [ ] **Step 5:** commit `Запись урока: части, «записи нет», запись другой группы`.

### Task 6: Запись урока в кабинете преподавателя

**Files:**
- Modify: `web/teacher/lesson.js` (карточка «Запись урока» первой на вкладке «После урока»), `web/app/group-rows.js` или `web/teacher/groups.js` (метка у урока в «Уроки» группы), `web/app/theme.css`
- Test: `tests/ui/smoke.test.js`

**Interfaces:**
- Consumes: маршруты Task 5.
- Produces: карточка: поле «Ссылка на запись YouTube» + «Сохранить»; после сохранения — «Часть 1 ✓» и кнопка «+ Продолжение»; «Записи нет»; если `others` не пуст — «Взять запись {группы}». Ошибка `videoId` — под полем (`field: 'url'`).

- [ ] **Step 1:** UI-тест `урок прошёл: вставили ссылку — «Часть 1 ✓», «+ Продолжение» добавляет часть 2; неверная ссылка — текст под полем; «Записи нет» — карточка закрыта`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** реализовать (как остальные карточки `lp-step`; одна главная кнопка на экране — docs/UX.md П2).
- [ ] **Step 4:** PASS; `npm run test:ui` PASS.
- [ ] **Step 5:** commit `Кабинет: запись урока на вкладке «После урока»`.

### Task 7: Дело «Добавьте запись урока» и занятия на «Сегодня»

**Files:**
- Modify: `server/services/todo.js`, `web/app/today.js` (`slots`, `todayPairs`, `pickNow` берут `g.sessions`, если есть), `tests/lesson/today-now.test.js`, `tests/lesson/todo.test.js`

**Interfaces:**
- Consumes: `recordings.missing(groupId, meetings)`, `overview()[].sessions`.
- Produces: дело `{ kind: 'record', text: 'Добавьте запись урока: {название}', label: 'Добавить', href: '/teacher/#/l/{урок}?g={группа}&tab=after' }` (порядок: после `support`, перед `care`); `slots()` при наличии `g.sessions` берёт их времена (отменённых нет, перенесённые на новом месте).

- [ ] **Step 1:** тесты: `урок прошёл без записи — дело «Добавьте запись урока»; добавили или «записи нет» — дела нет`; `отменённая пара не показывается в «Парах сегодня» и не даёт «▶ Начать урок»`; `перенесённая — в новое время`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** реализовать.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** commit `«Сегодня»: дело «Добавьте запись урока», отменённые и перенесённые пары`.

### Task 8: Запись у ученика и вопрос «Запись включена?»

**Files:**
- Modify: `server/services/summary.js` (строки уроков: `recording`), `web/me/me.js` (ссылка «Запись» у урока), `web/app/attend.js` (урок по ссылке группы после урока: плашка «Запись урока» со ссылками частей), `course/engine/engine.js` (при «Начать трансляцию» один раз за занятие окно «Запись включена?» — «Да» / «Начну сейчас»; только преподавателю)
- Test: `tests/ui/smoke.test.js`

**Interfaces:**
- Consumes: `recordings.list`, `GET /api/live/:code/recording`.

- [ ] **Step 1:** UI-тесты: `ученик по ссылке прошедшего урока видит «Запись урока: часть 1, часть 2»`; `личная страница: у урока ссылка «Запись»`; `преподаватель нажал «Начать трансляцию» — вопрос «Запись включена?», после «Да» второй раз за это занятие не спрашивает`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** реализовать (ссылки — `https://www.youtube.com/watch?v={id}`, `target="_blank" rel="noopener"`).
- [ ] **Step 4:** PASS; все наборы тестов PASS.
- [ ] **Step 5:** commit `Запись урока у ученика; «Запись включена?» при начале трансляции`.

### Task 9: Расписание занятий на странице группы и документы

**Files:**
- Modify: `web/teacher/groups.js` (вкладка «Уроки»: блок «Ближайшие занятия» — дата, урок, «Перенести», «Отменить» / «Вернуть»), `docs/UX.md` (новый §: занятия и запись, со ссылками на источники ТЗ), `docs/SCENARIOS.md`, `docs/STATUS.md`, `docs/TZ.md` (отметка «сделано» у пунктов 3.2, 3.5)
- Test: `tests/ui/smoke.test.js`

- [ ] **Step 1:** UI-тест `группа: «Ближайшие занятия» на 2 недели; «Отменить» — занятие серое с «Вернуть», уроки сдвинулись; «Перенести» — выбор дня и времени`.
- [ ] **Step 2:** FAIL.
- [ ] **Step 3:** реализовать; документы.
- [ ] **Step 4:** все наборы PASS (`npm test`, `npm run test:ui`, `npm run test:pg`).
- [ ] **Step 5:** commit; выкладка — по слову Кирилла «Да, выложить».
