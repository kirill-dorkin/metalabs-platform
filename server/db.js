// Одна база платформы. Без DATABASE_URL — локальный файл SQLite (встроенный node:sqlite).
// С DATABASE_URL (postgres://…) — PostgreSQL (Neon на Vercel).
// Ниже названы главные таблицы, не все. Каждая таблица с объяснением: docs/code/02-baza.md, раздел 2.7
// (новая таблица без строки там не пройдёт tests/docs.test.js).
//   quiz_attempts              — тесты после уроков (каждая попытка — строка)
//   quiz_reviews               — наборы «возврата» к прошлым темам
//   exam_sessions, exam_attempts — итоговые тесты блоков (сессия по коду и попытки в ней)
//   study_groups, students     — группы и ученики (ФИО, формат обучения: очно / онлайн; из анкеты — WhatsApp, дата рождения, родитель)
//   enroll_invites             — анкета ученика: личные ссылки, разосланные по WhatsApp, и кто заполнил
//   class_meetings, attendance — занятия групп и посещаемость (автоматически, по ссылке урока группы)
//   attendance_excuses         — «не смогу быть на уроке» (ученик сам, заранее)
//   live_rooms                 — трансляция урока: что сейчас на экране у преподавателя (ученики следуют)
//   login_attempts             — неудачные входы по адресу и логину (защита от подбора пароля; в столбце ip — «адрес|логин»)
//   notices                    — уведомления сотрудника (колокольчик): опоздания, обновления платформы, просьбы о подмене и ответы
//   notice_reads               — кто из сотрудников какое уведомление прочитал (08.12: «прочитано» у каждого своё)
//   substitutions              — подмены учителя на занятии: кто попросил, кого, кто согласился, когда (журнал; строки не удаляются)
//   extra_lessons              — доп. занятия ученика: назначил и отметил менеджер (server/services/extra.js; строки не удаляются)
//   trials                     — запись на пробный урок (23.11–28.11; с 28.11 записывает CRM, таблица только хранится)
//   trial_guests, trial_sites  — пробный урок по презентации ml-free (28.11): кто пришёл на показ; сайты гостей с практики
//   session_changes            — поправки расписания группы: занятие отменено или перенесено (docs/TZ.md 3.2)
//   lesson_recordings          — запись урока группы на YouTube: части, «записи нет», запись другой группы (docs/TZ.md 3.5)
//   staff                      — сотрудники со своим входом: владелец, руководитель обучения, учитель (docs/TZ.md §1); пароль — только отпечаток scrypt
//   app_sessions               — входы приложений и устройств: отпечаток ключа устройства, кто вошёл, срок (docs/APP-API.md)
//   kit_answers                — ответы учеников на упражнения тренировки (движок-конструктор, docs/ENGINE-TZ.md)
//   kit_group_extras           — дополнительные навыки, которые учитель поставил группе в уроке (docs/STANDARD.md 2.9)
//   battle_duels, battle_plays — батлы учеников: дуэль за сутки и игра каждого (server/services/battles.js, SPEC.md §7.28)
//   push_tokens, push_prefs, push_log — уведомления на телефон: ключи устройств, настройки ученика, журнал (server/services/push.js)
//   class_battles, class_battle_answers — батл группы на уроке: вопросы с проектора, ответы с телефонов (server/services/classbattle.js)
//   typing_results, typing_live — «Печатаем код»: итог набора ученика и ход набора на трансляции (server/services/typing.js)
//   group_months               — «Группа месяца»: счёт групп за месяц и окончательный итог (services/contest.js)
//   speed_results            — «Скорость кода» в приложении: набор куска кода, свой рекорд (server/services/speed.js)
//   work_submissions         — сданные работы: самостоятельное с урока и домашнее, архивом; оценка 2–5 и комментарий (server/services/work.js)
//   student_contacts         — «связался»: кто из сотрудников и когда связался с учеником (server/services/contacts.js)
//   attendance_checks        — саппорт проверил посещаемость урока: «Всё верно», кто и когда (server/services/checks.js)
//   study_events             — история обучения ученика: перевод, повторное обучение, заморозка, отчислен, пропал (server/services/history.js)
// Схема только растёт: CREATE IF NOT EXISTS и добавление колонок. Данные учеников не удаляются и не переписываются
// (из login_attempts строка удаляется после верного пароля, из app_sessions — после «Выйти» и по сроку: это служебные записи, не данные учеников).
import crypto from 'node:crypto';
import { AsyncLocalStorage } from 'node:async_hooks';
import fs from 'node:fs';
import path from 'node:path';

const SCHEMA = (big) => [
  `CREATE TABLE IF NOT EXISTS quiz_attempts (
    id TEXT PRIMARY KEY,
    lesson_id TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    full_name TEXT NOT NULL,
    name_key TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at ${big} NOT NULL,
    finished_at ${big},
    layout TEXT NOT NULL,
    answers TEXT NOT NULL,
    result TEXT,
    percent REAL
  )`,
  `CREATE INDEX IF NOT EXISTS quiz_attempts_lesson ON quiz_attempts(lesson_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS quiz_attempts_name ON quiz_attempts(name_key)`,
  // «возврат»: набор вопросов из прошлых уроков, где группа ошибалась; проходится как тест урока (lesson_id = review/<id>)
  `CREATE TABLE IF NOT EXISTS quiz_reviews (
    id TEXT PRIMARY KEY,
    lesson_id TEXT NOT NULL,
    title TEXT NOT NULL,
    refs TEXT NOT NULL,
    stats TEXT NOT NULL,
    created_at ${big} NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS exam_sessions (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    code TEXT NOT NULL UNIQUE,
    status TEXT NOT NULL,
    duration_min INTEGER NOT NULL,
    roster TEXT NOT NULL,
    created_at ${big} NOT NULL,
    closed_at ${big}
  )`,
  `CREATE TABLE IF NOT EXISTS exam_attempts (
    id TEXT PRIMARY KEY,
    session_id TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    device TEXT,
    last_name TEXT NOT NULL,
    first_name TEXT NOT NULL,
    middle_name TEXT,
    full_name TEXT NOT NULL,
    name_key TEXT NOT NULL,
    roster_name TEXT,
    status TEXT NOT NULL,
    created_at ${big} NOT NULL,
    started_at ${big},
    deadline_at ${big},
    finished_at ${big},
    finish_reason TEXT,
    layout TEXT NOT NULL,
    answers TEXT NOT NULL,
    answers_rev ${big} NOT NULL DEFAULT 0,
    overrides TEXT NOT NULL,
    result TEXT,
    percent REAL,
    blur_count INTEGER NOT NULL DEFAULT 0,
    blur_ms ${big} NOT NULL DEFAULT 0,
    paste_count INTEGER NOT NULL DEFAULT 0,
    events TEXT NOT NULL,
    allow_relogin INTEGER NOT NULL DEFAULT 0,
    last_seen ${big},
    ip TEXT,
    ua TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS exam_attempts_session ON exam_attempts(session_id)`,
  `CREATE INDEX IF NOT EXISTS exam_attempts_name ON exam_attempts(session_id, name_key)`,
  // трансляция урока: код комнаты → урок и последнее состояние презентации преподавателя (данных учеников здесь нет)
  `CREATE TABLE IF NOT EXISTS live_rooms (
    code TEXT PRIMARY KEY,
    lesson_id TEXT NOT NULL,
    status TEXT NOT NULL,
    state TEXT NOT NULL,
    version ${big} NOT NULL,
    created_at ${big} NOT NULL,
    updated_at ${big} NOT NULL
  )`,
  // группы: название и список учеников; к группе привязаны ссылки уроков, тесты уроков и итоговые тестирования
  `CREATE TABLE IF NOT EXISTS study_groups (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    roster TEXT NOT NULL,
    created_at ${big} NOT NULL,
    archived INTEGER NOT NULL DEFAULT 0
  )`,
  // ученики: ФИО и формат обучения (очно / онлайн); к ученику привязаны тесты, итоговые и посещаемость
  `CREATE TABLE IF NOT EXISTS students (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    last_name TEXT NOT NULL,
    first_name TEXT NOT NULL,
    middle_name TEXT,
    full_name TEXT NOT NULL,
    name_key TEXT NOT NULL,
    study_mode TEXT NOT NULL DEFAULT 'class',
    archived INTEGER NOT NULL DEFAULT 0,
    created_at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS students_group ON students(group_id, name_key)`,
  // посещаемость (автоматически): занятие группы = трансляция урока по ссылке группы; строки — кто был, где и сколько
  `CREATE TABLE IF NOT EXISTS class_meetings (
    id TEXT PRIMARY KEY,
    room_code TEXT NOT NULL,
    group_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    started_at ${big} NOT NULL,
    ended_at ${big},
    last_teacher_at ${big} NOT NULL,
    teacher_ip TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS class_meetings_room ON class_meetings(room_code, started_at)`,
  `CREATE INDEX IF NOT EXISTS class_meetings_group ON class_meetings(group_id, started_at)`,
  `CREATE TABLE IF NOT EXISTS attendance (
    meeting_id TEXT NOT NULL,
    name_key TEXT NOT NULL,
    full_name TEXT NOT NULL,
    device TEXT,
    first_seen ${big} NOT NULL,
    last_seen ${big} NOT NULL,
    online_ms ${big} NOT NULL DEFAULT 0,
    visible_ms ${big} NOT NULL DEFAULT 0,
    gaps INTEGER NOT NULL DEFAULT 0,
    class_beats INTEGER NOT NULL DEFAULT 0,
    online_beats INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (meeting_id, name_key)
  )`,
  // «не смогу быть на уроке» — ученик сам, заранее, по ссылке группы
  `CREATE TABLE IF NOT EXISTS attendance_excuses (
    room_code TEXT NOT NULL,
    name_key TEXT NOT NULL,
    full_name TEXT NOT NULL,
    reason TEXT NOT NULL,
    created_at ${big} NOT NULL,
    PRIMARY KEY (room_code, name_key)
  )`,
  // устройства ученика: телефон или ноутбук, на котором ученик один раз ввёл свой код (дальше код не спрашивается)
  `CREATE TABLE IF NOT EXISTS student_devices (
    student_id TEXT NOT NULL,
    device TEXT NOT NULL,
    group_id TEXT NOT NULL,
    created_at ${big} NOT NULL,
    last_seen ${big} NOT NULL,
    PRIMARY KEY (student_id, device)
  )`,
  `CREATE INDEX IF NOT EXISTS student_devices_device ON student_devices(device, group_id)`,
  // счётчики для ограничения частоты (подбор кода ученика, кода итогового теста) — общие для всех копий сервера
  `CREATE TABLE IF NOT EXISTS rate_limits (
    key TEXT PRIMARY KEY,
    hits INTEGER NOT NULL,
    window_start ${big} NOT NULL
  )`,
  // настройки платформы (пороги посещаемости и т. п.): ключ → значение (JSON)
  `CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL
  )`,
  // индексы для журнала группы: выборка попыток по ученику и группе, а не всех подряд
  `CREATE INDEX IF NOT EXISTS quiz_attempts_student ON quiz_attempts(student_id)`,
  `CREATE INDEX IF NOT EXISTS quiz_attempts_group ON quiz_attempts(group_id)`,
  `CREATE INDEX IF NOT EXISTS exam_attempts_student ON exam_attempts(student_id)`,
  // программа группы: отметки «урок пройден / не пройден» (стартовая точка группы, правка вручную, «провели без трансляции»).
  // Уроки, проведённые трансляцией, считаются по занятиям (class_meetings) — отметка нужна только поверх них
  `CREATE TABLE IF NOT EXISTS group_lessons (
    group_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    state TEXT NOT NULL,
    source TEXT NOT NULL,
    at ${big} NOT NULL,
    PRIMARY KEY (group_id, lesson_id)
  )`,
  // время по слайдам: каждое переключение слайда или шага на пульте во время занятия группы (slide = -1 — пауза: пульт молчал)
  `CREATE TABLE IF NOT EXISTS slide_log (
    meeting_id TEXT NOT NULL,
    at ${big} NOT NULL,
    slide INTEGER NOT NULL,
    step INTEGER NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS slide_log_meeting ON slide_log(meeting_id, at)`,
  // ручные отметки посещаемости — только исключения: «в классе без устройства», разбор спорных. Только добавление строк:
  // действует последняя по времени отметка ученика на занятии (status = 'auto' — вернуть автоматическую)
  `CREATE TABLE IF NOT EXISTS attendance_marks (
    meeting_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    status TEXT NOT NULL,
    reason TEXT,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS attendance_marks_meeting ON attendance_marks(meeting_id, student_id, at)`,
  `CREATE INDEX IF NOT EXISTS attendance_student ON attendance(student_id)`, // неделя «4 из 7» и уведомления: дни уроков ученика (30.11)
  // сеть класса (Wi-Fi): адреса, с которых пульт преподавателя вёл занятия. Доверенная — пульт был в ней на 2+ занятиях
  // (или преподаватель подтвердил: status = 'yes'; 'no' — не сеть класса, например раздача с телефона)
  `CREATE TABLE IF NOT EXISTS class_networks (
    net TEXT PRIMARY KEY,
    meetings INTEGER NOT NULL DEFAULT 0,
    first_seen ${big} NOT NULL,
    last_seen ${big} NOT NULL,
    status TEXT NOT NULL DEFAULT 'auto'
  )`,
  // гости урока (пришли посмотреть): имя и, по желанию, контакт; в статистику группы не входят; student_id — если записали в группу
  `CREATE TABLE IF NOT EXISTS lesson_guests (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    device TEXT NOT NULL,
    name TEXT NOT NULL,
    contact TEXT,
    created_at ${big} NOT NULL,
    student_id TEXT
  )`,
  `CREATE INDEX IF NOT EXISTS lesson_guests_device ON lesson_guests(group_id, device)`,
  // гость не в сети класса (24.12): «Попросить учителя впустить» — просьба на занятие; answer: NULL (ждёт), 'let' (впустил), 'no' (не впустил)
  `CREATE TABLE IF NOT EXISTS guest_knocks (
    meeting_id TEXT NOT NULL,
    guest_id TEXT NOT NULL,
    name TEXT NOT NULL,
    asked_at ${big} NOT NULL,
    answer TEXT,
    PRIMARY KEY (meeting_id, guest_id)
  )`,
  // попытки в режиме «сам» (SPEC.md, модуль 7): свой вариант до ответа — «Как думаете», «Заполните пропуски», «Почему не так»
  `CREATE TABLE IF NOT EXISTS self_answers (
    id TEXT PRIMARY KEY,
    room_code TEXT NOT NULL,
    student_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    slide INTEGER NOT NULL,
    kind TEXT NOT NULL,
    item TEXT NOT NULL,
    text TEXT NOT NULL,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS self_answers_student ON self_answers(student_id, lesson_id)`,
  // голосование с устройств на слайдах-вопросах (SPEC.md, модуль 3): одно голосование — занятие + слайд + круг (1 — первое, 2 — повторное)
  `CREATE TABLE IF NOT EXISTS polls (
    meeting_id TEXT NOT NULL,
    slide INTEGER NOT NULL,
    round INTEGER NOT NULL,
    started_at ${big} NOT NULL,
    ends_at ${big} NOT NULL,
    closed_at ${big},
    close_reason TEXT,
    correct INTEGER,
    skill TEXT,
    PRIMARY KEY (meeting_id, slide, round)
  )`,
  // ответ ученика: последний до закрытия; «нет ответа» у присутствующих пишется при закрытии (choice = -1, неверно)
  `CREATE TABLE IF NOT EXISTS poll_answers (
    meeting_id TEXT NOT NULL,
    slide INTEGER NOT NULL,
    round INTEGER NOT NULL,
    student_id TEXT NOT NULL,
    choice INTEGER NOT NULL,
    correct INTEGER,
    skill TEXT,
    device TEXT,
    at ${big} NOT NULL,
    PRIMARY KEY (meeting_id, slide, round, student_id)
  )`,
  `CREATE INDEX IF NOT EXISTS poll_answers_student ON poll_answers(student_id, at)`,
  // каждое нажатие ученика на вариант во время голосования (15.11): путь «B → A → C», время от начала, сколько раз менял.
  // Итог — в poll_answers; здесь — история (только добавляется)
  `CREATE TABLE IF NOT EXISTS poll_events (
    meeting_id TEXT NOT NULL,
    slide INTEGER NOT NULL,
    round INTEGER NOT NULL,
    student_id TEXT NOT NULL,
    choice INTEGER NOT NULL,
    ms INTEGER NOT NULL,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS poll_events_meeting ON poll_events(meeting_id, slide, round)`,
  `CREATE INDEX IF NOT EXISTS poll_events_student ON poll_events(student_id, at)`,
  // разминка под группу (SPEC.md, модуль 3): черновик на группу и урок (meeting_id NULL) и набор, закреплённый за занятием
  `CREATE TABLE IF NOT EXISTS warmup_picks (
    group_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    meeting_id TEXT,
    picks TEXT NOT NULL,
    created_at ${big} NOT NULL,
    locked_at ${big},
    PRIMARY KEY (group_id, lesson_id, created_at)
  )`,
  `CREATE INDEX IF NOT EXISTS warmup_picks_meeting ON warmup_picks(meeting_id)`,
  // подготовка к уроку (SPEC.md, модуль 9): ученик подтвердил «всё готово» до урока
  `CREATE TABLE IF NOT EXISTS lesson_prep (
    group_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    at ${big} NOT NULL,
    PRIMARY KEY (group_id, lesson_id, student_id)
  )`,
  // вопросы учеников на уроке (14.11, решение Кирилла): «У меня вопрос» → очередь у преподавателя; wait → now («Слушаю») → done
  `CREATE TABLE IF NOT EXISTS lesson_questions (
    id TEXT PRIMARY KEY,
    meeting_id TEXT NOT NULL,
    name_key TEXT NOT NULL,
    full_name TEXT NOT NULL,
    student_id TEXT,
    text TEXT,
    status TEXT NOT NULL,
    created_at ${big} NOT NULL,
    called_at ${big},
    done_at ${big}
  )`,
  // ссылка для саппорта (19.11–28.11; с 28.11 её нет — посещаемость CRM забирает сама, docs/UX.md §5з25): таблица только хранится
  `CREATE TABLE IF NOT EXISTS share_links (
    token TEXT PRIMARY KEY,
    meeting_id TEXT NOT NULL,
    created_at ${big} NOT NULL,
    expires_at ${big} NOT NULL
  )`,
  // анкета ученика (рассылка по WhatsApp, 15.11): личная ссылка на номер из контактов преподавателя → ученик сам заполняет
  // ФИО, формат, дату рождения, WhatsApp (свой и родителя) — и сразу становится учеником группы с кодом
  `CREATE TABLE IF NOT EXISTS enroll_invites (
    token TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    hint_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at ${big} NOT NULL,
    sent_at ${big},
    reminded_at ${big},
    opened_at ${big},
    done_at ${big},
    updated_at ${big},
    student_id TEXT,
    revoked INTEGER NOT NULL DEFAULT 0
  )`,
  `CREATE INDEX IF NOT EXISTS enroll_invites_group ON enroll_invites(group_id)`,
  // объединение групп: группа from влита в into (её ученики, устройства и ссылки уроков — в into; from — в архиве). Можно отменить
  `CREATE TABLE IF NOT EXISTS group_merges (
    id TEXT PRIMARY KEY,
    from_group TEXT NOT NULL,
    into_group TEXT NOT NULL,
    at ${big} NOT NULL,
    students TEXT NOT NULL,
    rooms TEXT NOT NULL,
    undone_at ${big}
  )`,
  `CREATE INDEX IF NOT EXISTS group_merges_groups ON group_merges(from_group, into_group)`,
  // переход ученика между группами: в from_group он был с from_since до at (для истории занятий старой группы)
  `CREATE TABLE IF NOT EXISTS student_moves (
    student_id TEXT NOT NULL,
    from_group TEXT NOT NULL,
    to_group TEXT NOT NULL,
    from_since ${big} NOT NULL,
    at ${big} NOT NULL,
    PRIMARY KEY (student_id, at)
  )`,
  `CREATE INDEX IF NOT EXISTS student_moves_from ON student_moves(from_group)`,
  // «Группа месяца» (02.01.2027, server/services/contest.js): счёт групп за месяц; строка с пустым group_id — когда считали и окончателен ли итог
  `CREATE TABLE IF NOT EXISTS group_months (
    month TEXT NOT NULL,
    group_id TEXT NOT NULL,
    title TEXT NOT NULL,
    score REAL NOT NULL,
    people INTEGER NOT NULL,
    at ${big} NOT NULL,
    final INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (month, group_id)
  )`,
  // наблюдения преподавателя о группе (SPEC.md, модуль 13) — с датой, профиль не меняют
  `CREATE TABLE IF NOT EXISTS group_notes (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    text TEXT NOT NULL,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS group_notes_group ON group_notes(group_id, at)`,
  // автопроверка практики по архиву (SPEC.md, модуль 12): одна попытка — одна проверка; who — ученик или устройство+адрес (лимит раз в 30 с)
  `CREATE TABLE IF NOT EXISTS practice_attempts (
    id TEXT PRIMARY KEY,
    who TEXT NOT NULL,
    group_id TEXT,
    meeting_id TEXT,
    student_id TEXT,
    lesson_id TEXT NOT NULL,
    part TEXT NOT NULL,
    done INTEGER NOT NULL,
    total INTEGER NOT NULL,
    ok_steps TEXT NOT NULL,
    first_bad INTEGER,
    notes INTEGER NOT NULL,
    files_hash TEXT NOT NULL,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS practice_attempts_who ON practice_attempts(who, at)`,
  `CREATE INDEX IF NOT EXISTS practice_attempts_group ON practice_attempts(group_id, lesson_id, at)`,
  `CREATE INDEX IF NOT EXISTS practice_attempts_student ON practice_attempts(student_id, lesson_id)`,
  // ответы учеников на упражнения тренировки (движок-конструктор, docs/ENGINE-TZ.md): строка на ответ; retry — повтор того же упражнения в тот же день
  `CREATE TABLE IF NOT EXISTS kit_answers (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    item_id TEXT NOT NULL,
    skill TEXT NOT NULL,
    ok INTEGER NOT NULL,
    how TEXT NOT NULL,
    retry INTEGER NOT NULL DEFAULT 0,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS kit_answers_student ON kit_answers(student_id, at)`,
  // дополнительные навыки, которые учитель поставил группе в уроке (docs/STANDARD.md, 2.9): тренажёр даёт их ученикам этой группы
  `CREATE TABLE IF NOT EXISTS kit_group_extras (
    group_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    skills TEXT NOT NULL,
    updated_at ${big} NOT NULL,
    PRIMARY KEY (group_id, lesson_id)
  )`,
  // неудачные входы преподавателя по адресу — защита от подбора пароля (общая для всех копий сервера)
  `CREATE TABLE IF NOT EXISTS login_attempts (
    ip TEXT PRIMARY KEY,
    fails INTEGER NOT NULL,
    window_start ${big} NOT NULL,
    locked_until ${big} NOT NULL
  )`,
  // уведомления преподавателя (21.11, колокольчик): id — ключ события (одно событие — одно уведомление); read_at — открыл колокольчик
  // сотрудники (23.11): свой логин и роль; pass_hash — 'scrypt$соль$отпечаток', самого пароля нет нигде
  `CREATE TABLE IF NOT EXISTS staff (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    login TEXT NOT NULL UNIQUE,
    role TEXT NOT NULL,
    pass_hash TEXT NOT NULL,
    active INTEGER NOT NULL DEFAULT 1,
    created_at ${big} NOT NULL,
    last_login_at ${big}
  )`,
  // поправки расписания группы (22.11): slot_at — начало пары по расписанию; kind: cancel | move (to_at — новое начало)
  `CREATE TABLE IF NOT EXISTS session_changes (
    group_id TEXT NOT NULL,
    slot_at ${big} NOT NULL,
    kind TEXT NOT NULL,
    to_at ${big},
    created_at ${big} NOT NULL,
    PRIMARY KEY (group_id, slot_at)
  )`,
  // запись урока группы (22.11): часть 1, 2… — id видео YouTube; kind none — «записи нет»; from_group — взята у другой группы (копия)
  `CREATE TABLE IF NOT EXISTS lesson_recordings (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    part INTEGER NOT NULL,
    kind TEXT NOT NULL,
    video_id TEXT,
    from_group TEXT,
    created_at ${big} NOT NULL,
    UNIQUE (group_id, lesson_id, part)
  )`,
  `CREATE INDEX IF NOT EXISTS lesson_recordings_lesson ON lesson_recordings(lesson_id)`,
  `CREATE TABLE IF NOT EXISTS notices (
    id TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    title TEXT NOT NULL,
    text TEXT NOT NULL,
    href TEXT,
    at ${big} NOT NULL,
    read_at ${big}
  )`,
  `CREATE INDEX IF NOT EXISTS notices_at ON notices(at)`,
  // «прочитано» у каждого своё (08.12): раньше read_at в notices было одно на всех: открыл колокольчик один, прочитано у всех.
  // Старое read_at остаётся в силе для уведомлений, прочитанных до 08.12
  `CREATE TABLE IF NOT EXISTS notice_reads (
    notice_id TEXT NOT NULL,
    uid TEXT NOT NULL,
    at ${big} NOT NULL,
    PRIMARY KEY (notice_id, uid)
  )`,
  // подмена учителя (08.12, docs/TZ.md §3.2 п. 5): менеджер просит учителя (asked_to) или всех (asked_to пусто) провести занятие
  // группы (slot_at — пара по расписанию, at — когда она идёт). status: asked | accepted | declined | cancelled.
  // Согласился — teacher_id; группа открыта ему с начала дня занятия до until_at (конец этого дня по Бишкеку). Строки не удаляются: это журнал
  `CREATE TABLE IF NOT EXISTS substitutions (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    slot_at ${big} NOT NULL,
    at ${big} NOT NULL,
    lesson_id TEXT,
    from_teacher TEXT,
    asked_to TEXT,
    teacher_id TEXT,
    status TEXT NOT NULL,
    asked_by TEXT NOT NULL,
    asked_by_name TEXT,
    until_at ${big} NOT NULL,
    created_at ${big} NOT NULL,
    answered_at ${big},
    cancelled_at ${big}
  )`,
  `CREATE INDEX IF NOT EXISTS substitutions_group ON substitutions(group_id, slot_at)`,
  `CREATE INDEX IF NOT EXISTS substitutions_teacher ON substitutions(teacher_id, until_at)`,
  // доп. занятие ученика (24.12): назначил менеджер (created_by), ведёт teacher_id, place: room | online, topic: что отработать.
  // status: planned | done | absent | moved | cancelled; перенос: новая строка, её id и время в moved_to и moved_to_at. Строки не удаляются
  `CREATE TABLE IF NOT EXISTS extra_lessons (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    at ${big} NOT NULL,
    teacher_id TEXT NOT NULL,
    place TEXT NOT NULL,
    topic TEXT NOT NULL,
    note TEXT,
    status TEXT NOT NULL,
    moved_to TEXT,
    moved_to_at ${big},
    created_by TEXT NOT NULL,
    created_by_name TEXT,
    created_at ${big} NOT NULL,
    marked_by_name TEXT,
    marked_at ${big}
  )`,
  `CREATE INDEX IF NOT EXISTS extra_lessons_student ON extra_lessons(student_id, at)`,
  `CREATE INDEX IF NOT EXISTS extra_lessons_at ON extra_lessons(at)`,
  // пробный урок (23.11, менеджер): человек записан на занятие группы (группа + начало пары); пришёл — гость урока с тем же телефоном
  `CREATE TABLE IF NOT EXISTS trials (
    id TEXT PRIMARY KEY,
    full_name TEXT NOT NULL,
    phone TEXT NOT NULL,
    group_id TEXT NOT NULL,
    at ${big} NOT NULL,
    lesson_id TEXT,
    note TEXT,
    created_by TEXT,
    created_at ${big} NOT NULL,
    cancelled_at ${big}
  )`,
  `CREATE INDEX IF NOT EXISTS trials_at ON trials(at)`,
  // пробный урок (28.11, docs/UX.md §5з22): показ — ссылка трансляции урока free/01; пришёл — отсканировал QR «Для гостей» и вписал
  // фамилию, имя и телефон (одна строка на устройство; людей считаем по телефону)
  `CREATE TABLE IF NOT EXISTS trial_guests (
    id TEXT PRIMARY KEY,
    room_code TEXT NOT NULL,
    device TEXT NOT NULL,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    created_at ${big} NOT NULL,
    last_seen ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS trial_guests_room ON trial_guests(room_code, device)`,
  // записанные на пробный урок — присылает CRM (29.11, docs/CRM-API.md раздел 5): id записи в CRM, имя, телефон (цифры), когда пробный.
  // Пришёл ли — по телефону среди гостей показов того же дня (server/services/trials.js signupsWithResult)
  `CREATE TABLE IF NOT EXISTS trial_signups (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    phone TEXT NOT NULL,
    at ${big} NOT NULL,
    teacher TEXT,
    created_at ${big} NOT NULL,
    updated_at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS trial_signups_at ON trial_signups(at)`,
  // кто проводит пробный урок (26.12, Кирилл: «Создают его в CRM и приходит он из CRM. В LMS просто надо выбрать, кто его проведёт»):
  // пробный — время из записей CRM (trial_signups.at); выбирает руководитель, владелец или менеджер
  `CREATE TABLE IF NOT EXISTS trial_teachers (
    at ${big} PRIMARY KEY,
    teacher_id TEXT NOT NULL,
    set_by TEXT,
    updated_at ${big} NOT NULL
  )`,
  // «Печатаем код» (29.11, course/engine/engine.js typeView): результат набора кода ученика — знаков верно, из скольких, ошибки, время
  `CREATE TABLE IF NOT EXISTS typing_results (
    id TEXT PRIMARY KEY,
    room_code TEXT NOT NULL,
    meeting_id TEXT,
    lesson_id TEXT NOT NULL,
    student_id TEXT,
    name_key TEXT NOT NULL,
    item INTEGER NOT NULL,
    code_hash TEXT NOT NULL,
    chars INTEGER NOT NULL,
    total INTEGER NOT NULL,
    errors INTEGER NOT NULL,
    ms INTEGER NOT NULL,
    cpm INTEGER NOT NULL,
    done INTEGER NOT NULL,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS typing_results_student ON typing_results(student_id, at)`,
  `CREATE INDEX IF NOT EXISTS typing_results_room ON typing_results(room_code, item, at)`,
  // «Печатаем код» на трансляции (30.11, Кирилл: «учителю надо показывать прогресс учеников на этом слайде»): ход набора каждого
  // ученика — раз в 2 секунды, пока печатает; одна строка на ученика, запуск и код (run — «Старт» преподавателя)
  `CREATE TABLE IF NOT EXISTS typing_live (
    id TEXT PRIMARY KEY,
    room_code TEXT NOT NULL,
    run TEXT NOT NULL,
    item INTEGER NOT NULL,
    name_key TEXT NOT NULL,
    name TEXT NOT NULL,
    student_id TEXT,
    chars INTEGER NOT NULL,
    total INTEGER NOT NULL,
    errors INTEGER NOT NULL,
    cpm INTEGER NOT NULL,
    done INTEGER NOT NULL,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS typing_live_room ON typing_live(room_code, run, item)`,
  // перерыв ученика (кнопка «Перерыв» на уроке, 29.11): каждый отдельно — после урока по ним видно, какие слайды прошли без него
  // (server/services/pace.js missedWhileAway → кабинет ученика: «Повторить, что прошло без вас»)
  `CREATE TABLE IF NOT EXISTS away_log (
    meeting_id TEXT NOT NULL,
    name_key TEXT NOT NULL,
    student_id TEXT,
    started_at ${big} NOT NULL,
    ended_at ${big}
  )`,
  `CREATE INDEX IF NOT EXISTS away_log_student ON away_log(student_id, started_at)`,
  // тренажёр Git (29.11, web/gitsim): сколько шагов задания сделал ученик; строка на ученика и задание, обновляется
  `CREATE TABLE IF NOT EXISTS gitsim_progress (
    student_id TEXT NOT NULL,
    mission TEXT NOT NULL,
    done INTEGER NOT NULL,
    total INTEGER NOT NULL,
    completed_at ${big},
    updated_at ${big} NOT NULL,
    PRIMARY KEY (student_id, mission)
  )`,
  // батлы учеников (30.11, server/services/battles.js): дуэль за сутки — кто вызвал, кого, какие вопросы; игра каждого — по вопросу,
  // время с показа вопроса считает сервер (shown_at), ответы с отметкой «быстрее секунды на коде» для преподавателя
  `CREATE TABLE IF NOT EXISTS battle_duels (
    id TEXT PRIMARY KEY,
    group_id TEXT NOT NULL,
    a_id TEXT NOT NULL,
    b_id TEXT NOT NULL,
    items TEXT NOT NULL,
    status TEXT NOT NULL,
    created_at ${big} NOT NULL,
    expires_at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS battle_duels_a ON battle_duels(a_id, created_at)`,
  `CREATE INDEX IF NOT EXISTS battle_duels_b ON battle_duels(b_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS battle_plays (
    duel_id TEXT NOT NULL,
    student_id TEXT NOT NULL,
    cur INTEGER NOT NULL,
    shown_at ${big},
    answers TEXT NOT NULL,
    right_n INTEGER NOT NULL,
    ms_total ${big} NOT NULL,
    started_at ${big} NOT NULL,
    finished_at ${big},
    PRIMARY KEY (duel_id, student_id)
  )`,
  // батл группы на уроке (30.11, server/services/classbattle.js): вопросы, текущий, фаза (вопрос / ответ / итог); ответы учеников
  `CREATE TABLE IF NOT EXISTS class_battles (
    id TEXT PRIMARY KEY,
    meeting_id TEXT NOT NULL,
    items TEXT NOT NULL,
    seconds INTEGER NOT NULL,
    cur INTEGER NOT NULL,
    phase TEXT NOT NULL,
    shown_at ${big} NOT NULL,
    created_at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS class_battles_meeting ON class_battles(meeting_id, created_at)`,
  `CREATE TABLE IF NOT EXISTS class_battle_answers (
    battle_id TEXT NOT NULL,
    q INTEGER NOT NULL,
    voter TEXT NOT NULL,
    ok INTEGER NOT NULL,
    ms ${big} NOT NULL,
    points INTEGER NOT NULL,
    at ${big} NOT NULL,
    PRIMARY KEY (battle_id, q, voter)
  )`,
  // «Скорость кода» в приложении (30.11, server/services/speed.js): набор куска кода из пройденного; свой рекорд, телефон и ноутбук отдельно
  `CREATE TABLE IF NOT EXISTS speed_results (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    device TEXT NOT NULL,
    snippet TEXT NOT NULL,
    wpm INTEGER NOT NULL,
    accuracy REAL NOT NULL,
    ms ${big} NOT NULL,
    counted INTEGER NOT NULL,
    flagged INTEGER NOT NULL,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS speed_results_student ON speed_results(student_id, at)`,
  // уведомления на телефон (30.11, server/services/push.js): ключ устройства от сервиса Expo, настройки ученика, что и когда отправили
  `CREATE TABLE IF NOT EXISTS push_tokens (
    token TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    platform TEXT NOT NULL,
    created_at ${big} NOT NULL,
    updated_at ${big} NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS push_prefs (
    student_id TEXT PRIMARY KEY,
    remind_at TEXT,
    battles INTEGER NOT NULL DEFAULT 0,
    paused_until ${big},
    updated_at ${big} NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS push_log (
    student_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    text TEXT NOT NULL,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS push_log_student ON push_log(student_id, at)`,
  // просьба ученика удалить его данные (кнопка в приложении; магазины ждут такой путь). Сервер ничего не удаляет сам:
  // просьба приходит сотрудникам в «Дела», решает школа (данные учеников без решения не удаляются — CLAUDE.md)
  `CREATE TABLE IF NOT EXISTS data_requests (
    student_id TEXT PRIMARY KEY,
    created_at ${big} NOT NULL,
    done_at ${big}
  )`,
  // сайт гостя с практики пробного (ИИ сделал index.html → гость опубликовал): отдаётся в песочнице 14 дней; ключ удаления — только отпечаток
  `CREATE TABLE IF NOT EXISTS trial_sites (
    id TEXT PRIMARY KEY,
    html TEXT NOT NULL,
    file_name TEXT,
    token_hash TEXT NOT NULL,
    created_at ${big} NOT NULL,
    deleted_at ${big}
  )`,
  // входы приложений и устройств (24.11, docs/APP-API.md): ключ устройства — только отпечатком; kind: staff | student;
  // subject — «id~версия» пароля сотрудника или личной ссылки ученика (сменили — вход закрывается сам). Истёкшие строки удаляются
  `CREATE TABLE IF NOT EXISTS app_sessions (
    token_hash TEXT PRIMARY KEY,
    kind TEXT NOT NULL,
    subject TEXT NOT NULL,
    device TEXT,
    label TEXT,
    created_at ${big} NOT NULL,
    last_seen ${big} NOT NULL,
    expires_at ${big} NOT NULL
  )`,
  // события CRM (21.12, ТЗ CRM «Коды студентов, доступ и напоминания», docs/code/06b-lyudi-kabinety.md §6б.9а): код ученика из CRM — шесть латинских букв и цифр,
  // регистр важен (TEXT сравнивается с учётом регистра и в SQLite, и в Postgres). stage: prepayment | paid; blocked — блокировка со стороны CRM
  `CREATE TABLE IF NOT EXISTS crm_codes (
    code TEXT PRIMARY KEY,
    name TEXT,
    phone TEXT,
    stage TEXT NOT NULL,
    blocked INTEGER NOT NULL DEFAULT 0,
    reason TEXT,
    updated_at ${big} NOT NULL
  )`,
  // каждое принятое событие один раз (id из CRM — защита от повторов); напоминания об оплате живут здесь же (channel = payments)
  `CREATE TABLE IF NOT EXISTS crm_events (
    id ${big} PRIMARY KEY,
    channel TEXT NOT NULL,
    type TEXT NOT NULL,
    code TEXT NOT NULL,
    at TEXT NOT NULL,
    body TEXT NOT NULL,
    got_at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS crm_events_code ON crm_events(code, id)`,
  // позиция чтения каждого канала (students, payments) и замок синхронизации (lock: since = до какого времени занято)
  // состав групп CRM (24.12): в какой группе CRM код ученика; ученика может ещё не быть (код придёт позже) — связь ждёт (crm-groups.js seat)
  `CREATE TABLE IF NOT EXISTS crm_members (
    code TEXT PRIMARY KEY,
    group_crm TEXT NOT NULL,
    at ${big} NOT NULL
  )`,
  `CREATE TABLE IF NOT EXISTS crm_cursor (
    channel TEXT PRIMARY KEY,
    since ${big} NOT NULL
  )`,
  // аккаунт ученика (21.12, Кирилл: «регистрируются через lms, а статусы оплат только по коду, чтобы аккаунт могли активировать»):
  // вход по почте и паролю (пароль только отпечатком scrypt, как у сотрудников); crm_code — активация, один код на один аккаунт;
  // student_id — ученик в группе (пусто, пока менеджер не поставил в группу); token — ключ входа на устройстве; reset — ссылка сброса пароля от менеджера
  `CREATE TABLE IF NOT EXISTS student_accounts (
    id TEXT PRIMARY KEY,
    email TEXT NOT NULL UNIQUE,
    name TEXT NOT NULL,
    pass_hash TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    crm_code TEXT UNIQUE,
    student_id TEXT UNIQUE,
    reset_token TEXT,
    reset_until ${big},
    created_at ${big} NOT NULL,
    last_login_at ${big}
  )`,
  // аккаунт родителя (24.12, Кирилл: «Акк для родителя. Там должно быть - посещения, оплата, успеваемость»): логин — номер телефона
  // 996XXXXXXXXX, как у ученика; дети — ученики, у которых этот номер записан телефоном родителя (students.parent_phone), отдельной связи нет.
  // pass_default = 1 — ещё пароль 0000, кабинет просит свой (server/services/parents.js)
  `CREATE TABLE IF NOT EXISTS parent_accounts (
    id TEXT PRIMARY KEY,
    phone TEXT NOT NULL UNIQUE,
    pass_hash TEXT NOT NULL,
    token TEXT NOT NULL UNIQUE,
    pass_default INTEGER NOT NULL DEFAULT 1,
    created_at ${big} NOT NULL,
    last_login_at ${big}
  )`,
  // сданные работы (22.12, SPEC.md §7.35): самостоятельное задание с урока (part joint) и домашнее (homework) — архив .zip
  // как прислал ученик (data: base64; отдельного хранилища файлов нет). Каждая сдача — новая строка, старые не переписываются:
  // действует последняя. Оценка 2–5 и комментарий — у той сдачи, которую проверили (graded_by: имя сотрудника или «авто»)
  `CREATE TABLE IF NOT EXISTS work_submissions (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    group_id TEXT,
    lesson_id TEXT NOT NULL,
    part TEXT NOT NULL,
    files TEXT NOT NULL,
    size INTEGER NOT NULL,
    hash TEXT NOT NULL,
    data TEXT NOT NULL,
    auto TEXT,
    status TEXT NOT NULL,
    grade INTEGER,
    comment TEXT,
    graded_by TEXT,
    graded_role TEXT,
    graded_at ${big},
    created_at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS work_submissions_student ON work_submissions(student_id, lesson_id, part, created_at)`,
  `CREATE INDEX IF NOT EXISTS work_submissions_status ON work_submissions(status, created_at)`,
  // «Связался» (22.12, SPEC.md §7.35): кто из сотрудников (саппорт, учитель, менеджер) связался с учеником или родителем и когда —
  // чтобы второй не звонил о том же. Строки не удаляются: это журнал
  `CREATE TABLE IF NOT EXISTS student_contacts (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    by_uid TEXT NOT NULL,
    by_name TEXT NOT NULL,
    by_role TEXT NOT NULL,
    note TEXT,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS student_contacts_student ON student_contacts(student_id, at)`,
  // проверка посещаемости саппортом (22.12, SPEC.md §7.35): «Всё верно» по уроку — кто и когда. Строки не удаляются: действует
  // последняя. Исправления — обычные ручные отметки (attendance_marks) с автором и тем, что было до исправления (was)
  `CREATE TABLE IF NOT EXISTS attendance_checks (
    id TEXT PRIMARY KEY,
    meeting_id TEXT NOT NULL,
    by_uid TEXT NOT NULL,
    by_name TEXT NOT NULL,
    by_role TEXT NOT NULL,
    fixes INTEGER NOT NULL DEFAULT 0,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS attendance_checks_meeting ON attendance_checks(meeting_id, at)`,
  // история обучения ученика (24.12, Кирилл: «История обучения ученика должна быть»): перевод, повторное обучение, заморозка
  // (причина и срок since..until), разморозка, отчислен, пропал, возвращён. other_student — прежняя запись при повторном обучении.
  // by_* — сотрудник или CRM. Строки не удаляются и не правятся: это журнал (server/services/history.js)
  `CREATE TABLE IF NOT EXISTS study_events (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    kind TEXT NOT NULL,
    from_group TEXT,
    to_group TEXT,
    reason TEXT,
    note TEXT,
    since ${big},
    until ${big},
    other_student TEXT,
    by_uid TEXT,
    by_name TEXT,
    by_role TEXT,
    at ${big} NOT NULL
  )`,
  `CREATE INDEX IF NOT EXISTS study_events_student ON study_events(student_id, at)`,
  // отзывы учеников (26.12, server/services/reviews.js): оценка 1–5 и текст; группа и учитель — на момент отзыва. read_at — открыл
  // кто-то из менеджеров; reply* — ответ менеджера, reply_seen_at — ученик его увидел. Строки не удаляются
  `CREATE TABLE IF NOT EXISTS student_reviews (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    group_id TEXT,
    teacher_id TEXT,
    rating INTEGER NOT NULL,
    text TEXT NOT NULL,
    at ${big} NOT NULL,
    read_at ${big},
    reply TEXT,
    reply_by TEXT,
    reply_by_name TEXT,
    reply_at ${big},
    reply_seen_at ${big}
  )`,
  `CREATE INDEX IF NOT EXISTS student_reviews_student ON student_reviews(student_id, at)`,
  `CREATE INDEX IF NOT EXISTS student_reviews_at ON student_reviews(at)`,
  // вопрос ученика к заданию (27.12, server/services/work-questions.js): part — joint или homework; reply* — ответ саппорта или учителя,
  // reply_seen_at — ученик его увидел. Строки не удаляются
  `CREATE TABLE IF NOT EXISTS work_questions (
    id TEXT PRIMARY KEY,
    student_id TEXT NOT NULL,
    lesson_id TEXT NOT NULL,
    part TEXT NOT NULL,
    text TEXT NOT NULL,
    at ${big} NOT NULL,
    reply TEXT,
    reply_by TEXT,
    reply_by_name TEXT,
    reply_at ${big},
    reply_seen_at ${big}
  )`,
  `CREATE INDEX IF NOT EXISTS work_questions_student ON work_questions(student_id, lesson_id, at)`,
];

// Безопасные миграции: только добавляют колонки, существующие данные не трогают
const MIGRATIONS = [
  // «Группа месяца» (02.01.2027): среднее группы до поправки на размер; в строке-отметке среднее всех групп (services/contest.js)
  ['group_months', 'avg', 'REAL'],
  // учитель группы (23.11, docs/TZ.md §1): id сотрудника; пусто — группа без учителя (видит руководитель)
  ['study_groups', 'teacher_id', 'TEXT'],
  ['exam_sessions', 'review_open', 'INTEGER NOT NULL DEFAULT 0'],
  ['exam_sessions', 'review_answers', 'INTEGER NOT NULL DEFAULT 1'],
  // какой блок курса проверяет тест; старые сессии ml-program — блок 1
  ['exam_sessions', 'block', "TEXT NOT NULL DEFAULT 'b1'"],
  // разные вопросы у соседей: варианты из запасных вопросов банка
  ['exam_sessions', 'variants', 'INTEGER NOT NULL DEFAULT 0'],
  // тест урока: номер браузера ученика — видно, если под одним именем проходят с разных устройств
  ['quiz_attempts', 'device', 'TEXT'],
  // группа: у ссылки урока, попытки теста урока (пришёл по ссылке группы) и итогового тестирования
  ['live_rooms', 'group_id', 'TEXT'],
  ['quiz_attempts', 'group_id', 'TEXT'],
  ['exam_sessions', 'group_id', 'TEXT'],
  // ученик (запись в students): тест урока, итоговый, посещаемость
  ['quiz_attempts', 'student_id', 'TEXT'],
  ['exam_attempts', 'student_id', 'TEXT'],
  ['attendance', 'student_id', 'TEXT'],
  // отметка в классе по QR с экрана преподавателя: когда и с какого телефона
  ['attendance', 'checkin_at', 'BIGINT'],
  ['attendance', 'checkin_device', 'TEXT'],
  // личный код ученика (6 цифр): им ученик один раз подтверждает себя на новом устройстве
  ['students', 'pin', 'TEXT'],
  // дни подряд в кабинете ученика (docs/UX.md §5а2): номер последнего дня входа по времени Бишкека и длина цепочки
  ['students', 'visit_day', 'INTEGER'],
  ['students', 'visit_streak', 'INTEGER'],
  // «отпросился» — к записи ученика (раньше только по фамилии и имени)
  ['attendance_excuses', 'student_id', 'TEXT'],
  ['attendance_checks', 'group_id', 'TEXT'], // 27.12: урок двух групп — чей список проверен; NULL — весь урок, как раньше
  ['attendance_excuses', 'for_at', 'BIGINT'], // 27.12: на какое занятие отпросился (время по расписанию); NULL — по ссылке урока, как раньше
  // занятие: сети пульта преподавателя (до 5 адресов), почему закончилось (stop / idle), сколько стояло на паузе
  ['class_meetings', 'teacher_ips', 'TEXT'],
  ['class_meetings', 'end_reason', 'TEXT'],
  ['class_meetings', 'paused_ms', 'BIGINT NOT NULL DEFAULT 0'],
  // итоговое тестирование группы: список учеников закрепляется при закрытии (пока открыто — берётся из группы)
  ['exam_sessions', 'roster_frozen', 'INTEGER NOT NULL DEFAULT 0'],
  // итоговый тест можно сдать позже (онлайн, 20.11): вход сам закрывается в этот момент (null — только вручную, старые тестирования)
  ['exam_sessions', 'open_until', 'BIGINT'],
  // когда задано место группы в программе (пока не задано — уроки группе вести нельзя: сначала указать, где группа)
  ['study_groups', 'program_at', 'BIGINT'],
  // посещаемость v2 (SPEC.md, модуль 14): как отметился «в классе» (qr / code), из какой сети; вторая отметка; расписание группы
  ['attendance', 'checkin_way', 'TEXT'],
  ['attendance', 'checkin_net', 'TEXT'],
  ['attendance', 'check2_at', 'BIGINT'],
  ['class_meetings', 'check2_at', 'BIGINT'],
  ['study_groups', 'schedule', 'TEXT'],
  // гость на занятии (строка посещаемости гостя — отдельно от учеников)
  ['attendance', 'guest_id', 'TEXT'],
  // обязательная часть занятия (решение преподавателя 13.11): до «Отпустить на практику» или слайда «Сам»;
  // онлайн-присутствие считается по ней (main_ms — минуты онлайн в обязательной части), практика — необязательна
  ['class_meetings', 'practice_at', 'BIGINT'],
  ['attendance', 'main_ms', 'BIGINT NOT NULL DEFAULT 0'],
  // последний сигнал — страница в фоне (ученик ушёл в приложение Meet); сеть последнего сигнала — у Wi-Fi школы бывает несколько адресов
  ['attendance', 'last_hidden', 'INTEGER'],
  ['attendance', 'last_net', 'TEXT'],
  // с какого момента ученик в текущей группе (объединение групп); пусто — с created_at
  ['students', 'joined_at', 'BIGINT'],
  ['student_accounts', 'verify_token', 'TEXT'], // 22.12: почта не подтверждена (ссылка из письма); NULL — подтверждена или почта выключена
  ['student_accounts', 'mail_at', 'BIGINT'], // когда ушло последнее письмо: не чаще раза в минуту
  // итоговые тестирования влитой группы (незакреплённые), перешедшие в объединённую
  ['group_merges', 'sessions', 'TEXT'],
  // объединение: у обеих групп была ссылка на один урок — ссылка влитой группы ведёт в ссылку объединённой (одна трансляция)
  ['live_rooms', 'alias_of', 'TEXT'],
  // собранная движком презентация, по которой идёт трансляция (26.11): у учителя и учеников один набор слайдов; пусто — обычная презентация урока
  ['live_rooms', 'deck', 'TEXT'],
  // растяжка группы (27.11, docs/STANDARD.md §2.9): после каких уроков у неё второй месяц, JSON-список ['html/13']; пусто — обычный путь
  ['study_groups', 'stretch', 'TEXT'],
  ['study_groups', 'plus', 'TEXT'], // 02.01: уроки по выбору группы, список по порядку (program.js setPlus)
  ['group_merges', 'aliases', 'TEXT'],
  // ученик с VPN (14.11, решение преподавателя): VPN подменяет адрес — распознаём по стране запроса и часовому поясу телефона;
  // подтверждение «в классе» местоположением: точка класса — где ноутбук преподавателя на этом занятии; у ученика храним только расстояние
  ['attendance', 'last_vpn', 'INTEGER'],
  // подготовка к уроку в группе без списка: ученик — по вписанным фамилии и имени (student_id «n:…»), имя — для преподавателя
  ['lesson_prep', 'full_name', 'TEXT'],
  ['attendance', 'geo_m', 'INTEGER'],
  ['class_meetings', 'place', 'TEXT'],
  // голосование: первоначальный конец таймера (продлевать — не больше чем на 2 минуты сверх него)
  ['polls', 'base_ends', 'BIGINT'],
  // анкета ученика (рассылка по WhatsApp, 15.11): номера — цифрами с кодом страны; дата рождения — ГГГГ-ММ-ДД
  ['students', 'phone', 'TEXT'],
  ['students', 'birth_date', 'TEXT'],
  ['students', 'parent_name', 'TEXT'],
  ['students', 'parent_phone', 'TEXT'],
  ['students', 'enrolled_at', 'BIGINT'],
  // личная страница ученика и родителя (/me/?k=…): секретный код ссылки; новая ссылка — старая перестаёт работать
  ['students', 'report_token', 'TEXT'],
  // «Нужно внимание» (19.11): заметка преподавателя об ученике («улетел в Россию…») и «не беспокоить до» (мс; далёкое будущее — убран из списка)
  ['students', 'care_note', 'TEXT'],
  ['students', 'care_until', 'BIGINT'],
  ['students', 'care_at', 'BIGINT'],
  // кабинет менеджера (24.11, docs/UX.md §5ц): откуда запись ('self' — сам по ссылке /trial/, иначе менеджер) и дела менеджера:
  // подтвердил запись, напомнил накануне, написал после урока; гостю без записи — написал после урока
  ['trials', 'source', 'TEXT'],
  ['trials', 'confirmed_at', 'BIGINT'],
  ['trials', 'reminded_at', 'BIGINT'],
  ['trials', 'followed_at', 'BIGINT'],
  ['lesson_guests', 'followed_at', 'BIGINT'],
  // дом ученика (24.11, docs/UX.md §5ч): своя цель словами ученика; наибольший этап дома, который он уже видел (дом не уменьшается)
  ['students', 'goal', 'TEXT'],
  ['students', 'house_stage', 'INTEGER'],
  ['students', 'goal_kind', 'TEXT'], // картинка цели: house (или пусто) / car / peak — server/services/house.js KINDS
  // рейтинг недели (25.11, docs/ENGINE-TZ.md, раздел 11): 1 — ученик отказался участвовать
  ['students', 'rating_out', 'INTEGER NOT NULL DEFAULT 0'],
  // кто ведёт трансляцию (28.11): показ пробного урока — чей (слайд «о преподавателе», «Пробный урок» в кабинете)
  ['live_rooms', 'teacher_id', 'TEXT'],
  // анкета (29.11): главная цель и почему MetaLabs (коды через запятую, web/app/validate.js AIMS, CHOSE)
  ['students', 'aim', 'TEXT'],
  ['students', 'chose', 'TEXT'],
  ['students', 'chose_note', 'TEXT'],
  // почему ушёл (29.11, LEAVE): со слов преподавателя при «Убрать из группы» и от самого ученика в кабинете
  ['students', 'left_reason', 'TEXT'],
  ['students', 'left_note', 'TEXT'],
  ['students', 'left_at', 'BIGINT'],
  ['students', 'exit_reason', 'TEXT'],
  ['students', 'exit_note', 'TEXT'],
  ['students', 'exit_at', 'BIGINT'],
  // старт группы (29.11, удержание для оплаты учителя: server/services/retention.js); пусто — первое занятие на платформе
  ['study_groups', 'started_at', 'BIGINT'],
  ['study_groups', 'is_test', 'INTEGER'], // 1: группа тестового ученика преподавателя (server/services/groups.js testStudent)
  // «Отошёл» на уроке (29.11, server/services/attendance.js away): с какого времени отошёл сейчас, сколько всего и сколько раз
  ['attendance', 'away_at', 'BIGINT'],
  ['attendance', 'away_ms', 'BIGINT NOT NULL DEFAULT 0'],
  ['attendance', 'away_n', 'INTEGER NOT NULL DEFAULT 0'],
  // «Печатаем код» на трансляции (01.12, server/services/typing.js board): прошлый результат ученика на момент итога —
  // у преподавателя итог класса «быстрее прошлого раза: 7 из 10» без запроса на каждого ученика раз в две секунды
  ['typing_live', 'prev', 'INTEGER'],
  // начало урока по этой ссылке: минута первого «Начать урок» (02.12, server/services/live.js go). У показа пробного урока это его
  // время в «Кто пришёл» (trials.js): Кирилл: «не по нажатию на провести пробный начало фиксировалось, а когда начата трансляция»
  ['live_rooms', 'started_at', 'BIGINT'],
  // уведомление адресное (08.12): to_uid — кому (id сотрудника или root; пусто — всем, кто видит группу group_id);
  // sub_id — просьба о подмене, к которой у уведомления кнопки (server/services/substitutions.js)
  ['notices', 'to_uid', 'TEXT'],
  ['notices', 'group_id', 'TEXT'],
  ['notices', 'sub_id', 'TEXT'],
  // саппорт группы (22.12, SPEC.md §7.35): второй учитель — проверяет работы и связывается с теми, кому нужно внимание; пусто — саппорта нет
  ['study_groups', 'support_id', 'TEXT'],
  // ручная отметка посещаемости: кто поставил и что было до неё (22.12, SPEC.md §7.35: где система ошибается — по исправлениям саппорта)
  ['attendance_marks', 'by_uid', 'TEXT'],
  ['attendance_marks', 'by_name', 'TEXT'],
  ['attendance_marks', 'by_role', 'TEXT'],
  ['attendance_marks', 'was', 'TEXT'],
  // ученик, которого менеджер поставил в группу по коду CRM ещё до регистрации (24.12, Кирилл: «учеников из crm распределить по группам в lms»):
  // аккаунт, активированный этим кодом, сразу связывается с этой записью (server/services/accounts.js placeCode, activate)
  ['crm_codes', 'student_id', 'TEXT'],
  // 24.12: аккаунт создан первым входом по телефону с паролем 0000 — пока 1, ученик сначала придумывает свой пароль
  ['student_accounts', 'pass_default', 'INTEGER NOT NULL DEFAULT 0'],
  ['parent_accounts', 'reset_token', 'TEXT'], // 27.12: ссылка нового пароля для родителя, как у ученика
  ['parent_accounts', 'reset_until', 'BIGINT'],
  // 24.12, группы из CRM (server/services/crm-groups.js): UUID группы CRM, её версия, учитель и саппорт CRM ({id, name}); сотрудник CRM
  ['study_groups', 'crm_id', 'TEXT'],
  ['study_groups', 'crm_revision', 'INTEGER'],
  ['study_groups', 'crm_mentor', 'TEXT'],
  ['study_groups', 'crm_support', 'TEXT'],
  ['staff', 'crm_id', 'TEXT'],
  // 24.12: формат обучения указан (учеником в кабинете или анкете, менеджером); 0 — кабинет при входе спросит ученика: очно, онлайн или гибрид
  ['students', 'mode_set', 'INTEGER NOT NULL DEFAULT 0'],
  // 24.12, менеджер по работе с клиентами (server/services/clients.js): чем закончилась связь (contacts.OUTCOMES; пусто — отметка без итога, как до 24.12)
  ['student_contacts', 'outcome', 'TEXT'],
  // договор подписан по данным CRM: 1 да, 0 нет, пусто — CRM ещё не сообщала (причина «договор» в «С кем связаться» только при 0).
  // Событие CRM о договоре ещё не согласовано: пишет в столбец только будущий приём события (docs/STATUS.md)
  ['crm_codes', 'contract_signed', 'INTEGER'],
  // 25.12, совместные занятия (Кирилл: Fullstack-14 с двумя месяцами HTML&CSS и Fullstack-15 с одним учатся вместе): группа-партнёр
  // (связь в обе стороны) и у занятия вторая группа — одна трансляция и одно занятие на две группы, каждая видит его в своём журнале
  ['study_groups', 'joint_with', 'TEXT'],
  ['class_meetings', 'joint_group', 'TEXT'],
  // 26.12, Кирилл: «Надо фактически указать, в какой аудитории занимается группа вместе с графиком»: номер аудитории (groups.ROOM_NAMES)
  ['study_groups', 'room', 'TEXT'],
  // новое расписание или старт (02.01): ближайшее занятие { slot: было, to: стало, at: когда сменили } — ученик видит это в «Уведомлениях»
  ['study_groups', 'next_moved', 'TEXT'],
  // 26.12, история обучения: названия групп в момент события (группу потом переименовывают CRM или «Связать с прежней группой»)
  ['study_events', 'from_title', 'TEXT'],
  ['study_events', 'to_title', 'TEXT'],
  // домашнее сдано позже срока (27.12, server/services/deadlines.js): 1 — после начала следующего урока, оценка автопроверки на балл ниже
  ['work_submissions', 'late', 'INTEGER'],
];

// Имена всех таблиц схемы, в порядке создания. По этому списку собирается копия базы (server/services/admin.js):
// новая таблица в SCHEMA попадает в копию сама, отдельно её нигде вписывать не нужно
export const TABLES = SCHEMA('X').map((sql) => /^CREATE TABLE IF NOT EXISTS (\w+)/.exec(sql)?.[1]).filter(Boolean);

// Версия схемы: если в базе та же — при запуске сервера ничего не создаём и не проверяем (один запрос вместо десятков)
const VERSION = crypto.createHash('sha1').update(JSON.stringify([SCHEMA('X'), MIGRATIONS])).digest('hex').slice(0, 16);

let dbPromise = null;

export function getDb() {
  if (!dbPromise) {
    // На Vercel диск только для чтения — без Postgres хранить нечего
    if (!process.env.DATABASE_URL && process.env.VERCEL) return Promise.reject(Object.assign(new Error('На сервере не задан DATABASE_URL — подключите Postgres (Neon).'), { status: 503 }));
    dbPromise = process.env.DATABASE_URL ? openPostgres(process.env.DATABASE_URL) : openSqlite();
    dbPromise.catch(() => { dbPromise = null; }); // не запоминать неудачное подключение
  }
  return dbPromise;
}

async function openSqlite() {
  const { DatabaseSync } = await import('node:sqlite');
  const file = process.env.SQLITE_PATH || path.resolve('data', 'metalabs.sqlite');
  if (file !== ':memory:') fs.mkdirSync(path.dirname(file), { recursive: true });
  const db = new DatabaseSync(file);
  if (file !== ':memory:') db.exec('PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;');
  db.exec('CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  if (db.prepare("SELECT value FROM schema_meta WHERE key = 'version'").get()?.value !== VERSION) {
    for (const sql of SCHEMA('INTEGER')) {
      try { db.exec(sql); } catch (e) { if (!/no such column/.test(e.message)) throw e; } // индекс на колонку из миграции — после неё
    }
    for (const [table, col, type] of MIGRATIONS) {
      const cols = db.prepare(`PRAGMA table_info(${table})`).all().map((c) => c.name);
      if (!cols.includes(col)) db.exec(`ALTER TABLE ${table} ADD COLUMN ${col} ${type.replace('BIGINT', 'INTEGER')}`);
    }
    for (const sql of SCHEMA('INTEGER')) db.exec(sql);
    db.prepare("INSERT INTO schema_meta (key, value) VALUES ('version', ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value").run(VERSION);
  }
  const clean = (params) => params.map((p) => (p === undefined ? null : typeof p === 'boolean' ? Number(p) : p));
  // shortcut: одно подключение — запросы других запросов, пришедшие во время транзакции, попадут в неё; SQLite только локально и в тестах
  let chain = Promise.resolve();
  return counted({
    kind: 'sqlite',
    file,
    async all(sql, params = []) { return db.prepare(sql).all(...clean(params)).map((r) => ({ ...r })); },
    async get(sql, params = []) { const r = db.prepare(sql).get(...clean(params)); return r ? { ...r } : undefined; },
    async run(sql, params = []) { const r = db.prepare(sql).run(...clean(params)); return { changes: Number(r.changes) }; },
    tx(fn) {
      if (txStore.getStore()) return fn();
      const run = chain.then(async () => {
        db.exec('BEGIN');
        try { const r = await txStore.run(true, fn); db.exec('COMMIT'); return r; } catch (e) { db.exec('ROLLBACK'); throw e; }
      });
      chain = run.catch(() => {});
      return run;
    },
  });
}

// Счёт запросов к базе на один запрос к серверу (15.11, «проект лагает»): заголовок Server-Timing — видно, какая страница
// делает много запросов (каждый запрос к базе — сетевая задержка до Neon)
export const dbStats = new AsyncLocalStorage();
// Транзакция (28.11): db.tx(async () => …) — всё, что сделано с базой внутри, сохраняется целиком или никак
// (объединение групп: ошибка или обрыв функции посередине оставляли учеников наполовину в двух группах).
// Запросы внутри идут через одно подключение — его несёт txStore; вложенный tx — часть внешнего
const txStore = new AsyncLocalStorage();
function counted(api) {
  const wrap = (fn) => async (...a) => { const st = dbStats.getStore(); const t = st ? performance.now() : 0; try { return await fn(...a); } finally { if (st) { st.n++; st.ms += performance.now() - t; } } };
  return { ...api, all: wrap(api.all), get: wrap(api.get), run: wrap(api.run) };
}
// регион базы — из адреса (ep-….eu-central-1.aws.neon.tech → eu-central-1); сам адрес и пароль не раскрываются
export function dbRegion() { try { const h = new URL(process.env.DATABASE_URL || '').hostname; return (h.match(/\.([a-z]{2}-[a-z]+-\d)\./) || [])[1] || null; } catch { return null; } }

async function openPostgres(url) {
  const pg = (await import('pg')).default;
  pg.types.setTypeParser(20, (v) => Number(v)); // BIGINT → number
  pg.types.setTypeParser(1700, (v) => Number(v)); // NUMERIC → number
  const pool = new pg.Pool({
    connectionString: url,
    max: Number(process.env.PG_POOL_MAX || 3),
    connectionTimeoutMillis: 20_000, // база не отвечает — ошибка, пока Vercel не оборвал запрос сам (30 секунд, vercel.json)
    ssl: /sslmode=disable|localhost|127\.0\.0\.1/.test(url) ? false : { rejectUnauthorized: false },
  });
  // База закрыла подключение (Neon засыпает, обновляется): без этой строки падал весь сервер вместе с чужими запросами (27.12). Пул откроет новое сам
  const lost = (e) => console.warn('база закрыла подключение:', e.message);
  pool.on('error', lost);
  await pool.query('CREATE TABLE IF NOT EXISTS schema_meta (key TEXT PRIMARY KEY, value TEXT NOT NULL)');
  const ver = (await pool.query("SELECT value FROM schema_meta WHERE key = 'version'")).rows[0]?.value;
  if (ver !== VERSION) {
    // порядок: таблицы → новые колонки → индексы (индекс может ссылаться на колонку из миграции)
    for (const sql of SCHEMA('BIGINT')) if (!/^CREATE INDEX/.test(sql)) await pool.query(sql);
    for (const [table, col, type] of MIGRATIONS) await pool.query(`ALTER TABLE ${table} ADD COLUMN IF NOT EXISTS ${col} ${type}`);
    for (const sql of SCHEMA('BIGINT')) if (/^CREATE INDEX/.test(sql)) await pool.query(sql);
    await pool.query("INSERT INTO schema_meta (key, value) VALUES ('version', $1) ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value", [VERSION]);
  }
  const conv = (sql) => { let i = 0; return sql.replace(/\?/g, () => `$${++i}`); };
  const query = (sql, params) => (txStore.getStore() || pool).query(conv(sql), params); // в транзакции — её подключение
  return counted({
    kind: 'postgres',
    async all(sql, params = []) { return (await query(sql, params)).rows; },
    async get(sql, params = []) { return (await query(sql, params)).rows[0]; },
    async run(sql, params = []) { const r = await query(sql, params); return { changes: r.rowCount }; },
    async tx(fn) {
      if (txStore.getStore()) return fn();
      const client = await pool.connect();
      let broken; // подключение оборвалось посреди транзакции: в пул не возвращаем
      const drop = (e) => { broken = e; lost(e); };
      client.on('error', drop);
      try {
        await client.query('BEGIN');
        const r = await txStore.run(client, fn);
        await client.query('COMMIT');
        return r;
      } catch (e) { await client.query('ROLLBACK').catch(() => {}); throw e; } finally { client.off('error', drop); client.release(broken); }
    },
  });
}
