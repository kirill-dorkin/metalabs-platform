# Свои входы, роли и кабинет учителя - план работ

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** у каждого сотрудника свой вход; учитель видит только свои группы и кабинет из трёх разделов (Сегодня с «Кому написать», Мои группы, Уроки курса); руководитель и владелец видят всё, заводят учителей и назначают группы.

**Architecture:** таблица `staff` (логин, роль, отпечаток пароля scrypt); cookie несёт id сотрудника; старый общий пароль = вход владельца (`root`). Ограничение учителя — один раз, в слое групп: `AsyncLocalStorage` с разрешёнными группами (`server/scope.js`), `groups.list()` и `groups.get()` его соблюдают, поэтому все сервисы поверх групп (обзор, дела, ученики, аналитика) ограничены сами. Клиент строит меню по роли из `/api/teacher/me`.

**Tech Stack:** Node 22+, Express 5, `node:crypto` (scrypt, timingSafeEqual), SQLite / PostgreSQL, браузерный JS.

**Spec:** `docs/TZ.md` §0, §1 (кто что видит), §3.0 (пришёл, открыл, готово).

## Global Constraints
- Схема только растёт: `staff` — `CREATE TABLE IF NOT EXISTS`; `study_groups.teacher_id` — через `MIGRATIONS`.
- Пароли: только `scrypt` с солью (16 байт), сравнение `timingSafeEqual`; пароль никогда не пишется в журнал и не отдаётся API после создания.
- Защита от подбора — та же (`checkPassword`: 5 ошибок за 15 минут по адресу) и для входа сотрудника.
- Старый вход по `TEACHER_PASSWORD` работает как раньше (роль `owner`), старые cookie остаются действительными до конца срока.
- Роли этого плана: `owner`, `head`, `teacher`. Саппорт — следующим планом.
- Учитель не может открыть чужую группу даже по прямой ссылке (сервер отвечает 404, как «нет такой группы»).
- Тексты без длинного тире. Выкладка — по слову Кирилла.

## Review Focus
1. Учитель открывает `/api/teacher/groups/<чужая>` или `/students/<ученик чужой группы>` → 404 (Task 3).
2. Сотрудника отключили, а cookie ещё действует → следующий запрос 401 (Task 2).
3. Неверный логин и неверный пароль дают одинаковый ответ и одинаковое время (не подсказывают, что логин есть) (Task 2).
4. Учитель без групп → кабинет без ошибок: «Групп пока нет, их назначит руководитель» (Task 5).
5. Старая cookie (`exp.sig` без id) → вход владельца, без ошибки (Task 2).

---

### Task 1: Таблица сотрудников и учитель у группы
**Files:** `server/db.js`, `tests/lesson/staff.test.js`
- Produces: `staff (id TEXT PK, name TEXT NOT NULL, login TEXT NOT NULL UNIQUE, role TEXT NOT NULL, pass_hash TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, created_at BIG NOT NULL, last_login_at BIG)`; MIGRATION `study_groups.teacher_id TEXT`.
- [ ] Тест: строки пишутся и читаются; `teacher_id` у группы есть. → FAIL → схема → PASS → commit.

### Task 2: Вход сотрудника, cookie с id, текущий пользователь
**Files:** `server/auth.js`, `server/services/staff.js` (новый), `server/api.js`, `tests/lesson/staff.test.js`
- Produces: `staff.hash(password) → 'scrypt$salt$hash'`, `staff.verify(password, stored) → bool`; `staff.create({ name, login, role }) → { id, password }` (пароль 10 символов, показывается один раз); `staff.list()`, `staff.setActive(id, on)`, `staff.resetPassword(id) → { password }`; `currentUser(req) → { id, role, name } | null` (`root` → `{ id: 'root', role: 'owner', name: 'Владелец' }`); `issueCookie(res, secure, uid)`; `/teacher/login` с `{ login, password }` (без логина — общий пароль).
- [ ] Тесты: вход сотрудника → `/me` отдаёт имя и роль; неверный пароль и несуществующий логин — одинаковый 401; отключённый — 401 на следующем запросе; старая cookie → owner; 6-я ошибка подряд → 429. → FAIL → реализовать → PASS → commit.

### Task 3: Учитель видит только свои группы
**Files:** `server/scope.js` (новый), `server/services/groups.js`, `server/api.js` (`T.use` после `requireTeacher` ставит область), `tests/lesson/staff.test.js`
- Produces: `scope.run({ groupIds: Set | null }, fn)`, `scope.allowed(groupId) → bool`; `groups.list()` фильтрует, `groups.get()` → 404 для чужой; `PUT /api/teacher/groups/:id/teacher` (`{ teacherId }`, только head/owner); `requireRole('head', 'owner')`.
- [ ] Тесты: учитель видит в `/groups`, `/groups-board`, `/todo`, `/students-all` только свои; чужая группа и её ученик → 404; учитель не может назначать (403). → FAIL → реализовать → PASS (+ `npm run test:pg`) → commit.

### Task 4: Сотрудники в кабинете (руководитель, владелец)
**Files:** `web/teacher/staff.js` (новый), `web/teacher/main.js` (маршрут `#/staff`), `web/app/shell.js` (пункт «Сотрудники» в «Люди» для head/owner), `web/teacher/groups.js` («Преподаватель группы» в настройках), `server/api.js` (`/staff` маршруты, только head/owner), `tests/ui/smoke.test.js`
- [ ] UI-тест: руководитель добавляет учителя → пароль показан один раз с «Скопировать»; назначает группу; отключает. → FAIL → реализовать → PASS → commit.

### Task 5: Кабинет учителя из трёх разделов
**Files:** `web/teacher/index.html`/`main.js` (форма входа: логин и пароль), `web/app/shell.js` (меню по роли: Сегодня · Мои группы · Уроки курса), `web/teacher/groups.js` (для учителя: «Кому написать» первым, без панели состояния), `tests/ui/smoke.test.js`
- [ ] UI-тест: учитель входит своим логином → меню из 3 пунктов; группа: «Кому написать» сверху, без панели состояния и настроек; чужая группа по ссылке → «Группа не найдена»; учитель без групп → понятный текст. → FAIL → реализовать → PASS → commit.

### Task 6: Документы и проверка целиком
**Files:** `docs/STATUS.md`, `docs/SCENARIOS.md`, `docs/UX.md`, `docs/TZ.md`
- [ ] Все наборы (`npm test`, `npm run test:ui`, `npm run test:pg`) → commit; проверка всей ветки.
