# 2. База данных: `server/db.js`

Один файл на 909 строк. В нём три вещи:

1. **Схема**: список всех таблиц (`SCHEMA`) и список добавленных позже столбцов (`MIGRATIONS`).
2. **Подключение**: одна функция `getDb()`, которая открывает либо SQLite, либо PostgreSQL.
3. **Общий вид базы для сервисов**: четыре метода `all`, `get`, `run`, `tx`, одинаковые для обеих баз.

## 2.1. Две базы, один код

| | SQLite | PostgreSQL |
|---|---|---|
| Что это | база в одном файле, встроена в Node.js (`node:sqlite`) | отдельный сервер базы данных; на сайте это сервис Neon |
| Когда работает | `DATABASE_URL` не задан: локальный запуск и тесты | `DATABASE_URL` задан: сайт |
| Где данные | файл `data/metalabs.sqlite` (или путь из `SQLITE_PATH`; `:memory:` значит «в памяти») | у Neon |

Сервисы не знают, какая база под ними. Они пишут запросы на SQL с вопросительными знаками вместо значений:

```js
const db = await getDb();
const row = await db.get('SELECT * FROM students WHERE id = ?', [id]);
```

> **Понятие: параметры запроса.** Значение никогда не вклеивается в текст запроса, оно передаётся отдельно, вторым аргументом.
> Так база не может принять текст ученика за команду. Вклейка значения в строку запроса это классическая дыра «SQL-инъекция».

SQLite понимает `?` как есть. PostgreSQL ждёт `$1, $2, …`, поэтому для него есть переводчик (строка `conv` в `openPostgres`):

```js
const conv = (sql) => { let i = 0; return sql.replace(/\?/g, () => `$${++i}`); };
```

### Четыре метода

| Метод | Что возвращает | Когда использовать |
|---|---|---|
| `db.all(sql, params)` | массив строк | выбрать много |
| `db.get(sql, params)` | одну строку или `undefined` | выбрать одну |
| `db.run(sql, params)` | `{ changes: сколько строк изменено }` | вставить, изменить, удалить |
| `db.tx(fn)` | то, что вернёт `fn` | транзакция: всё внутри сохраняется целиком или никак |

## 2.2. `getDb()`: одно подключение на процесс

```js
let dbPromise = null;
export function getDb() {
  if (!dbPromise) {
    if (!process.env.DATABASE_URL && process.env.VERCEL) return Promise.reject(…503…);
    dbPromise = process.env.DATABASE_URL ? openPostgres(process.env.DATABASE_URL) : openSqlite();
    dbPromise.catch(() => { dbPromise = null; });
  }
  return dbPromise;
}
```

По шагам:

1. База открывается один раз, при первом обращении. Дальше все получают то же обещание (`Promise`) с уже открытой базой.
2. На Vercel без `DATABASE_URL` работать нельзя: диск там только для чтения, файл SQLite создать негде. Сервер отвечает 503 с понятным текстом.
3. Если подключение не удалось, обещание забывается (`dbPromise = null`): следующий запрос попробует снова. Иначе одна неудача сломала бы сервер до перезапуска.

## 2.3. Схема только растёт

Главное правило проекта про данные: **ничего не удаляется и не переписывается**. В коде это выглядит так:

- каждая таблица создаётся командой `CREATE TABLE IF NOT EXISTS`: «создай, если ещё нет». Повторный запуск ничего не ломает;
- новый столбец добавляется строкой в массив `MIGRATIONS`: `['таблица', 'столбец', 'тип']`. При запуске выполняется `ALTER TABLE … ADD COLUMN`;
- команд `DROP`, `DELETE` всех строк, переименований в файле нет.

Два исключения записаны в шапке файла: строка из `login_attempts` удаляется после верного пароля, строки из `app_sessions` удаляются при выходе и по сроку. Это служебные записи, не данные учеников.

**Как добавить таблицу или столбец.** Новая таблица: дописать её `CREATE TABLE IF NOT EXISTS` в конец `SCHEMA`.
Новый столбец в существующей таблице: дописать строку в `MIGRATIONS` (не править `CREATE TABLE`: на сайте таблица уже создана, и правка текста создания до неё не дойдёт).

Имена всех таблиц схемы файл отдаёт наружу списком `TABLES`: он строится из `SCHEMA`, имя таблицы стоит сразу после слов `CREATE TABLE IF NOT EXISTS`. По этому списку собирается копия базы ([глава 6б.12](06b-lyudi-kabinety.md)), поэтому новую таблицу для копии нигде вписывать не нужно.

### Версия схемы: зачем нужна `schema_meta`

```js
const VERSION = crypto.createHash('sha1').update(JSON.stringify([SCHEMA('X'), MIGRATIONS])).digest('hex').slice(0, 16);
```

Из всего текста схемы считается короткий отпечаток (хэш). Он хранится в служебной таблице `schema_meta` в строке `version`.
При запуске сервер одним запросом читает его. Совпал: схема уже применена, ничего делать не надо. Не совпал: применить схему и записать новый отпечаток.

Зачем: на Vercel функция сервера часто стартует заново («холодный старт»). Без отпечатка каждый старт выполнял бы больше сотни команд `CREATE … IF NOT EXISTS`, а каждая команда это поход по сети в базу.

### `SCHEMA(big)`: почему схема это функция

`SCHEMA` принимает слово для типа больших чисел: SQLite хватает `INTEGER`, а в PostgreSQL обычный `INTEGER` не вмещает время в миллисекундах, нужен `BIGINT`.
Поэтому в тексте таблиц стоит `${big}`, и схема строится дважды: `SCHEMA('INTEGER')` и `SCHEMA('BIGINT')`.

Время везде хранится числом: миллисекунды с 1970 года (`Date.now()`).

### Порядок применения

Индекс может ссылаться на столбец, который появится только после миграции. Поэтому порядок такой:

- **PostgreSQL**: сначала все таблицы, потом новые столбцы (`ADD COLUMN IF NOT EXISTS`), потом все индексы.
- **SQLite**: сначала вся схема, причём ошибка «нет такого столбца» у индекса проглатывается; потом миграции (SQLite не умеет `IF NOT EXISTS` для столбца, поэтому список столбцов читается через `PRAGMA table_info` и добавляются только недостающие); потом вся схема ещё раз, теперь индексы создаются.

## 2.4. `openSqlite()`

| Что делает | Зачем |
|---|---|
| создаёт папку для файла | при первом запуске папки `data/` ещё нет |
| `PRAGMA journal_mode = WAL` | режим, при котором чтение не ждёт запись |
| `PRAGMA busy_timeout = 5000` | если база занята, подождать до 5 секунд, а не падать сразу |
| `clean(params)` | SQLite не принимает `undefined` и `true/false`: первое превращается в `null`, второе в 1 и 0 |
| `.map((r) => ({ ...r }))` | строки из SQLite это особые объекты; копия делает из них обычные |

Транзакция в SQLite устроена через очередь (`chain`): подключение одно, поэтому транзакции встают друг за другом.
В коде честно записано ограничение (`shortcut`): чужие запросы, пришедшие во время транзакции, попадут в неё. Для сайта это не важно: SQLite работает только локально и в тестах.

## 2.5. `openPostgres(url)`

| Что делает | Зачем |
|---|---|
| `pg.types.setTypeParser(20, …)` и `(1700, …)` | драйвер по умолчанию отдаёт большие числа строками (`"1732000000000"`). Здесь они сразу становятся числами, чтобы код был одинаковым для обеих баз |
| `new pg.Pool({ max: 3 })` | пул: до трёх подключений, которые переиспользуются. Копий сервера на Vercel много, у каждой свой пул, а у базы предел подключений |
| `ssl: … { rejectUnauthorized: false }` | соединение шифруется, но сертификат базы не проверяется. Это записано в известных проблемах (`docs/STATUS.md`) |
| `query = (sql, params) => (txStore.getStore() \|\| pool).query(...)` | если запрос сделан внутри транзакции, он идёт через её подключение, иначе через любое из пула |

Транзакция в PostgreSQL: взять одно подключение из пула → `BEGIN` → выполнить функцию → `COMMIT`. При ошибке `ROLLBACK`. В конце подключение всегда возвращается в пул (`finally`).

## 2.6. Две «невидимые нити»: `AsyncLocalStorage`

> **Понятие.** `AsyncLocalStorage` это способ пронести значение через всю цепочку асинхронных вызовов, не передавая его аргументом.
> `store.run(значение, функция)`: всё, что вызвано внутри функции, даже через `await`, увидит это значение через `store.getStore()`.

В файле таких хранилищ два.

**`txStore`: транзакция.** Сервис пишет `db.tx(async () => { … обычные db.run … })`. Внутри он не передаёт никакого «объекта транзакции».
Запросы сами узнают, что они в транзакции, через `txStore`. Вложенный `tx` внутри `tx` становится частью внешнего (`if (txStore.getStore()) return fn()`).
Появилось 28.11: при объединении групп ошибка посередине оставляла учеников наполовину в двух группах.

**`dbStats`: счёт запросов.** `server/api.js` на каждый запрос к серверу заводит счётчик `{ n: 0, ms: 0 }` и запускает обработку внутри `dbStats.run`.
Обёртка `counted` вокруг `all`, `get`, `run` прибавляет к счётчику каждый запрос к базе и его время.
Итог уходит в заголовке ответа `Server-Timing: db;desc="12 q";dur=85`. Его видно в инструментах разработчика браузера (вкладка «Сеть»).
Появилось 15.11 после жалобы «проект лагает»: так находят страницы, которые делают слишком много запросов.

**`dbRegion()`.** Достаёт из адреса базы регион (`eu-central-1`), не раскрывая сам адрес и пароль. Показывается в `/api/health`.

## 2.7. Таблицы

Всего 60 таблиц. Ниже они по темам. «Доб.» значит столбец, добавленный позже через `MIGRATIONS`.
Общие обозначения: `id` это случайная строка; `*_at` это время в миллисекундах; `name_key` это фамилия и имя, приведённые к одному виду для сравнения;
поля с JSON хранят список или объект текстом.

### Люди и группы

| Таблица | Что хранит | Главные столбцы |
|---|---|---|
| `study_groups` | группа | `title`, `roster` (JSON, старый список имён), `archived`. Доб.: `teacher_id` (учитель группы), `program_at` (когда задано место в программе), `schedule` (расписание, JSON), `stretch` (после каких уроков второй месяц), `started_at` (старт группы для расчёта удержания); `is_test` (1: группа тестового ученика преподавателя, с 02.12); `support_id` (саппорт группы, 22.12); с 24.12 `crm_id` (UUID группы CRM), `crm_revision`, `crm_mentor`, `crm_support` (сотрудник CRM `{id, name}`), глава 6б.9б; с 25.12 `joint_with` (группа-партнёр по совместным занятиям, связь в обе стороны, глава 5.3), `room` (26.12: номер аудитории группы, `groups.ROOM_NAMES`, глава 6) |
| `students` | ученик | `group_id`, `last_name`, `first_name`, `middle_name`, `full_name`, `name_key`, `study_mode` (`class` очно, `online` онлайн, `hybrid` гибрид: то в классе, то онлайн, с 24.12), `archived`. Доб.: `pin` (код ученика, 6 цифр), `phone`, `birth_date`, `parent_name`, `parent_phone`, `enrolled_at` (из анкеты), `report_token` (секрет личной ссылки), `visit_day`, `visit_streak` (дни подряд в кабинете), `care_note`, `care_until`, `care_at` («нужно внимание»), `goal`, `goal_kind`, `house_stage` (цель и её картинка), `rating_out` (отказ от рейтинга), `aim`, `chose`, `chose_note` (зачем пришёл), `left_*` и `exit_*` (почему ушёл: со слов учителя и самого ученика), `joined_at` (с какого момента в текущей группе), `mode_set` (24.12: 1, когда формат указан учеником, в анкете или менеджером; 0: кабинет спросит ученика) |
| `student_devices` | устройство, на котором ученик один раз ввёл свой код | ключ `(student_id, device)`, `group_id`, `last_seen` |
| `student_moves` | переход ученика между группами | `from_group`, `to_group`, `from_since`, `at` |
| `group_merges` | объединение групп (можно отменить) | `from_group`, `into_group`, `students`, `rooms` (JSON: что перенесено), `undone_at`. Доб.: `sessions`, `aliases` |
| `group_notes` | заметки учителя о группе | `group_id`, `text`, `at` |
| `group_lessons` | отметки программы группы: урок пройден или нет | ключ `(group_id, lesson_id)`, `state`, `source` (откуда отметка), `at` |
| `enroll_invites` | личная ссылка анкеты, разосланная по WhatsApp | `token`, `group_id`, `hint_name`, `phone`, `sent_at`, `reminded_at`, `opened_at`, `done_at`, `student_id`, `revoked` |
| `staff` | сотрудник со своим входом | `name`, `login` (уникальный), `role`, `pass_hash` (отпечаток пароля `scrypt$соль$отпечаток`, самого пароля нет), `active`, `last_login_at`; с 24.12 `crm_id` (сотрудник CRM, глава 6б.9б) |
| `data_requests` | просьба ученика удалить его данные | `student_id`, `created_at`, `done_at`. Сервер сам ничего не удаляет |

### Урок: трансляция и посещаемость

| Таблица | Что хранит | Главные столбцы |
|---|---|---|
| `live_rooms` | ссылка урока группы и то, что сейчас на экране учителя | `code` (8 знаков из ссылки `?live=`), `lesson_id`, `status` (`ready`, `live`, `free`, `closed`), `state` (JSON: слайд, шаг), `version`. Доб.: `group_id`, `alias_of` (ссылка влитой группы ведёт в ссылку объединённой), `deck` (собранная движком презентация), `teacher_id`, `started_at` (минута первого «Начать урок» по ссылке; у показа пробного урока это его время, с 02.12) |
| `class_meetings` | занятие: одна трансляция урока группе | `room_code`, `group_id`, `lesson_id`, `started_at`, `ended_at`, `last_teacher_at`, `teacher_ip`. Доб.: `teacher_ips` (до 5 сетей пульта), `end_reason` (`stop` или `idle`), `paused_ms`, `check2_at` (вторая отметка), `practice_at` (конец обязательной части), `place` (точка класса); с 25.12 `joint_group` (вторая группа совместного занятия, глава 5.3) |
| `attendance` | присутствие ученика на занятии | ключ `(meeting_id, name_key)`, `first_seen`, `last_seen`, `online_ms`, `visible_ms`, `gaps`, `class_beats`, `online_beats`. Доб.: `student_id`, `checkin_at`, `checkin_device`, `checkin_way` (`qr` или `code`), `checkin_net`, `check2_at`, `guest_id`, `main_ms` (минуты онлайн в обязательной части), `last_hidden`, `last_net`, `last_vpn`, `geo_m` (расстояние до класса), `away_at`, `away_ms`, `away_n` («отошёл») |
| `attendance_marks` | ручная отметка учителя или саппорта, только исключения | `meeting_id`, `student_id`, `status`, `reason`, `at`; с 22.12 `by_uid`, `by_name`, `by_role` (кто поставил) и `was` (что было до неё: так видно, где система ошибается). Строки только добавляются, действует последняя |
| `attendance_excuses` | «не смогу быть», ученик сам заранее | ключ `(room_code, name_key)`, `reason`. Доб.: `student_id` |
| `class_networks` | сети Wi-Fi, из которых учитель вёл занятия | `net`, `meetings` (сколько занятий), `status` (`auto`, `yes`, `no`) |
| `lesson_guests` | гость урока | `group_id`, `device`, `name`, `contact`, `student_id` (если потом записали в группу). Доб.: `followed_at` |
| `guest_knocks` | гость не в сети класса просит учителя впустить (с 24.12) | ключ `(meeting_id, guest_id)`, `name`, `asked_at`, `answer` (пусто: ждёт; `let`: впустил; `no`: не впустил) |
| `slide_log` | время по слайдам: каждое переключение на пульте | `meeting_id`, `at`, `slide`, `step`. `slide = -1` значит пауза |
| `away_log` | перерыв ученика | `meeting_id`, `name_key`, `student_id`, `started_at`, `ended_at` |
| `lesson_questions` | «У меня вопрос» | `meeting_id`, `full_name`, `text`, `status` (`wait` → `now` → `done`) |
| `lesson_prep` | ученик подтвердил «всё готово» до урока | ключ `(group_id, lesson_id, student_id)`. Доб.: `full_name` |
| `lesson_recordings` | запись урока на YouTube | `group_id`, `lesson_id`, `part`, `kind` (`none` значит «записи нет»), `video_id`, `from_group` |
| `session_changes` | поправки расписания: отмена или перенос пары | ключ `(group_id, slot_at)`, `kind` (`cancel` или `move`), `to_at` |
| `extra_lessons` | доп. занятие ученика (24.12): назначил и отметил менеджер (`server/services/extra.js`), строки не удаляются | `student_id`, `at` (начало; длится час), `teacher_id`, `place` (`room`, `online`), `topic` (что отработать), `note`, `status` (`planned`, `done`, `absent`, `moved`, `cancelled`), `moved_to` и `moved_to_at` (перенос: новая строка и её время), `created_by`, `marked_by_name`, `marked_at`. Посещаемость группы, удержание и оплата учителя эту таблицу не читают |
| `substitutions` | подмена учителя на занятии (08.12): это и журнал подмен, строки не удаляются | `group_id`, `slot_at` (пара по расписанию), `at` (когда идёт), `from_teacher` (учитель группы), `asked_to` (кого просили; пусто: всех), `teacher_id` (кто согласился), `status` (`asked`, `accepted`, `declined`, `cancelled`), `asked_by`, `until_at` (конец дня занятия: до него группа открыта подменяющему), `answered_at`, `cancelled_at` |
| `student_reviews` | отзыв ученика о курсе (26.12, `server/services/reviews.js`), строки не удаляются | `student_id`, `group_id` и `teacher_id` (группа и её учитель на момент отзыва), `rating` (1–5), `text` (до 1000 знаков), `at`, `read_at` (открыл кто-то из менеджеров: один на всех), `reply`, `reply_by`, `reply_by_name`, `reply_at` (ответ менеджера; новый ответ заменяет прежний), `reply_seen_at` (ученик открыл «Профиль» после ответа) |
| `share_links` | ссылка для саппорта | больше не используется (с 28.11), таблица только хранится |

### Урок: вопросы, голосования, набор кода

| Таблица | Что хранит | Главные столбцы |
|---|---|---|
| `polls` | голосование на слайде | ключ `(meeting_id, slide, round)`, `started_at`, `ends_at`, `closed_at`, `close_reason`, `correct`, `skill`. Доб.: `base_ends` |
| `poll_answers` | итоговый ответ ученика | ключ `(meeting_id, slide, round, student_id)`, `choice` (`-1` значит «не ответил»), `correct`, `skill` |
| `poll_events` | каждое нажатие ученика во время голосования | `choice`, `ms` (время от начала), `at`. Только добавляется |
| `self_answers` | свой вариант ученика в режиме «сам», до показа ответа | `room_code`, `student_id`, `lesson_id`, `slide`, `kind`, `item`, `text` |
| `warmup_picks` | разминка, подобранная под группу | `group_id`, `lesson_id`, `meeting_id` (пусто: черновик), `picks` (JSON), `locked_at` |
| `typing_results` | «Печатаем код»: итог набора | `room_code`, `lesson_id`, `student_id`, `item`, `code_hash`, `chars`, `total`, `errors`, `ms`, `cpm` (знаков в минуту), `done` |
| `typing_live` | «Печатаем код»: ход набора на трансляции | `room_code`, `run`, `item`, `name`, `chars`, `total`, `errors`, `cpm`, `done`, `prev` (прошлый результат ученика на момент итога; добавлен 01.12 через `MIGRATIONS`) |
| `class_battles` | батл группы на уроке | `meeting_id`, `items` (JSON), `seconds`, `cur`, `phase`, `shown_at` |
| `class_battle_answers` | ответы учеников в батле группы | ключ `(battle_id, q, voter)`, `ok`, `ms`, `points` |

### Тесты и практика

| Таблица | Что хранит | Главные столбцы |
|---|---|---|
| `quiz_attempts` | попытка теста урока | `lesson_id`, `token` (ключ попытки), `full_name`, `name_key`, `status`, `layout` (JSON: какие вопросы и в каком порядке), `answers` (JSON), `result`, `percent`. Доб.: `device`, `group_id`, `student_id` |
| `quiz_reviews` | «возврат»: набор вопросов из прошлых уроков | `lesson_id` (`review/<id>`), `title`, `refs`, `stats` |
| `exam_sessions` | итоговое тестирование | `title`, `code` (код входа), `status`, `duration_min`, `roster` (JSON). Доб.: `review_open`, `review_answers`, `block`, `variants`, `group_id`, `roster_frozen`, `open_until` |
| `exam_attempts` | попытка итогового теста | `session_id`, `token`, `device`, ФИО, `status`, `started_at`, `deadline_at`, `finished_at`, `finish_reason`, `layout`, `answers`, `answers_rev`, `overrides` (ручные оценки), `result`, `percent`, `blur_count`, `blur_ms`, `paste_count`, `events` (уходы со страницы и вставки), `allow_relogin`, `ip`, `ua`. Доб.: `student_id` |
| `practice_attempts` | автопроверка практики | `who`, `group_id`, `meeting_id`, `student_id`, `lesson_id`, `part`, `done`, `total`, `ok_steps`, `first_bad`, `files_hash` |
| `gitsim_progress` | тренажёр Git: сколько шагов сделал ученик | ключ `(student_id, mission)`, `done`, `total`, `completed_at` |

### Учёба по навыкам и приложение

| Таблица | Что хранит | Главные столбцы |
|---|---|---|
| `kit_answers` | ответ ученика на упражнение тренировки | `student_id`, `item_id`, `skill`, `ok`, `how`, `retry`, `at` |
| `kit_group_extras` | дополнительные навыки, которые учитель поставил группе в уроке | ключ `(group_id, lesson_id)`, `skills` (JSON) |
| `battle_duels` | дуэль двух учеников на сутки | `group_id`, `a_id`, `b_id`, `items`, `status`, `expires_at` |
| `battle_plays` | игра каждого в дуэли | ключ `(duel_id, student_id)`, `cur`, `shown_at` (когда сервер показал вопрос), `answers`, `right_n`, `ms_total` |
| `speed_results` | «Скорость кода» в приложении | `student_id`, `device`, `snippet`, `wpm`, `accuracy`, `ms`, `counted`, `flagged` |
| `push_tokens` | ключ устройства для уведомлений | `token`, `student_id`, `platform` |
| `push_prefs` | настройки уведомлений ученика | `remind_at`, `battles`, `paused_until` |
| `push_log` | журнал отправленных уведомлений | `student_id`, `kind`, `text`, `at` |
| `student_accounts` | аккаунт ученика (21.12): логин и пароль (до 23.12 почта), активация кодом из CRM | `email` (с 23.12 здесь логин; один логин — один аккаунт), `pass_hash` (отпечаток scrypt), `token` (ключ устройства), `crm_code` (один код — один аккаунт), `student_id` (ученик в группе; пусто, пока менеджер не поставил), `reset_token`, `reset_until`, `pass_default` (24.12: 1, пока у аккаунта первый пароль 0000 после входа по телефону) |
| `parent_accounts` | аккаунт родителя (24.12): вход номером телефона, первый пароль 0000 | `phone` (логин `996XXXXXXXXX`, один номер — один аккаунт), `pass_hash`, `token` (ключ устройства), `pass_default` (1, пока пароль 0000). Связи с детьми нет: дети — ученики с этим номером в `students.parent_phone` (глава 3.5б) |
| `work_submissions` | сдача работы ученика (22.12, SPEC.md §7.35): самостоятельное или ДЗ архивом; каждая сдача новой строкой | `student_id`, `group_id`, `lesson_id`, `part` (`joint`/`homework`), `files` (имена, JSON), `size`, `hash` (повтор той же работы не пишется), `data` (архив base64, до 3 МБ), `auto` (автопроверка, JSON), `status` (`sent`/`graded`), `grade` 2–5, `comment`, `graded_by`, `graded_role` (`auto` у автопроверки), `graded_at`, `created_at` |
| `attendance_checks` | «Всё верно» по посещаемости урока (22.12): саппорт сверил, кого посчитала система | `meeting_id`, `by_uid`, `by_name`, `by_role`, `fixes` (скольких исправил с прошлой проверки), `at`. Действует последняя |
| `student_contacts` | «Связался» (22.12): кто из сотрудников связался с учеником или родителем | `student_id`, `by_uid`, `by_name`, `by_role`, `note`, `at`; `outcome` (с 24.12): итог связи у менеджера по работе с клиентами (`contacts.OUTCOMES`), пусто у прочих |
| `study_events` | история обучения ученика (24.12, `server/services/history.js`): журнал, строки не удаляются и не правятся | `student_id`, `kind` (`move`, `restudy`, `freeze`, `unfreeze`, `expel`, `lost`, `return`), `from_group`, `to_group`, `reason` (у заморозки код из `FREEZE`, у ухода из `LEAVE`; с 26.12 у перевода из `MOVE`, у возврата из `BACK`, у повторного обучения из `RESTUDY`, не человек: `SYSTEM`), `note`, `since` и `until` (срок заморозки), `other_student` (прежняя запись при повторном обучении), `by_uid`, `by_name`, `by_role` (`crm`, если сделала CRM), `at`, `from_title` и `to_title` (26.12: названия групп в момент события) |
| `crm_codes` | что CRM сообщила о коде ученика | `code` (регистр важен), `name`, `phone`, `stage` (`prepayment` или `paid`), `blocked`, `reason`; `student_id` (с 24.12): запись ученика, которую менеджер поставил в группу по этому коду до регистрации; `contract_signed` (с 24.12): договор подписан 1, не подписан 0, пусто — CRM не сообщала (событие CRM ещё не согласовано, столбец никто не пишет) |
| `crm_events` | каждое принятое событие CRM один раз (защита от повторов); напоминания об оплате живут здесь (`channel = 'payments'`) | `id` (номер события CRM), `channel`, `type`, `code`, `at`, `body` (событие целиком) |
| `crm_members` | состав групп CRM (24.12, `crm-groups.js`): в какой группе CRM код ученика; связь ждёт, пока код придёт из `/students` | `code`, `group_crm`, `at` |
| `crm_cursor` | позиция чтения каждого канала CRM и замок «не чаще раза в минуту» (`channel = 'lock'`) | `channel`, `since` |
| `app_sessions` | вход приложения или устройства | `token_hash` (отпечаток ключа, самого ключа нет), `kind` (`staff` или `student`), `subject`, `device`, `label`, `last_seen`, `expires_at` |

### Пробный урок

| Таблица | Что хранит | Главные столбцы |
|---|---|---|
| `trials` | запись на пробный 23–28.11 | с 28.11 записывает CRM, таблица только хранится. Доб.: `source`, `confirmed_at`, `reminded_at`, `followed_at` |
| `trial_signups` | записанные на пробный, присылает CRM | `id` (номер записи в CRM), `name`, `phone`, `at`, `teacher` |
| `trial_teachers` | кто проводит пробный (26.12): выбирают руководитель, владелец, менеджер | `at` (время пробного из `trial_signups`), `teacher_id`, `set_by`, `updated_at` |
| `trial_guests` | кто пришёл на показ пробного | `room_code`, `device`, `name`, `phone`, `last_seen` |
| `trial_sites` | сайт гостя с практики пробного | `html`, `file_name`, `token_hash` (ключ удаления, только отпечаток), `deleted_at`. Отдаётся 14 дней |

### Служебные

| Таблица | Что хранит |
|---|---|
| `rate_limits` | счётчики ограничения частоты: `key`, `hits`, `window_start` (глава 3) |
| `login_attempts` | неверные пароли: столбец `ip` хранит «адрес\|логин», `fails`, `window_start`, `locked_until` |
| `settings` | настройки платформы: ключ → значение JSON (пороги посещаемости и другое) |
| `notices` | уведомления сотрудника (колокольчик): `kind`, `title`, `text`, `href`, `at`, `read_at` (одно на всех, только до 08.12). Доб. 08.12: `to_uid` (кому; пусто: всем, кто видит группу), `group_id`, `sub_id` (просьба о подмене с кнопками) |
| `notice_reads` | кто из сотрудников какое уведомление прочитал (08.12): ключ `(notice_id, uid)`, `at` |
| `schema_meta` | версия схемы (раздел 2.3) |

## 2.8. Как сделать такое с нуля

Если бы этот файл писали заново, порядок был бы такой:

1. Написать `getDb()` с одной базой SQLite и методами `all`, `get`, `run`. Этого хватает, чтобы начать писать сервисы и тесты.
2. Добавить `SCHEMA` с первыми таблицами и применять её при открытии.
3. Добавить PostgreSQL с теми же четырьмя методами и переводчиком `?` → `$1`. Прогнать те же тесты на нём (`npm run test:pg`).
4. Когда на сайте появились данные и понадобился новый столбец, завести `MIGRATIONS`.
5. Когда холодный старт стал медленным, добавить отпечаток схемы (`VERSION` и `schema_meta`).
6. Когда понадобилось «всё или ничего», добавить `tx` и `txStore`.

Так файл и рос: это видно по датам в комментариях.

## Проверь себя

1. Почему новый столбец добавляют в `MIGRATIONS`, а не дописывают в `CREATE TABLE`?
2. Что произойдёт на сайте, если поменять один комментарий внутри текста таблицы в `SCHEMA`? (Подсказка: посмотрите, из чего считается `VERSION`.)
3. Зачем в `openPostgres` индексы создаются отдельным проходом после миграций?
4. Сервис вызвал `db.tx(...)`, а внутри другой сервис тоже вызвал `db.tx(...)`. Сколько будет транзакций и почему?
5. Задание руками: откройте `data/metalabs.sqlite` любой программой для SQLite и найдите строку в `schema_meta`.
