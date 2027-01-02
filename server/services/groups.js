// Группы и ученики. Ученик — запись: фамилия, имя, отчество, формат обучения (очно / онлайн), группа, личный код.
// К ученику привязаны его попытки тестов уроков (quiz_attempts.student_id), итоговых (exam_attempts.student_id)
// и посещаемость (attendance.student_id). К группе — ссылки уроков, занятия и итоговые тестирования.
//
// Кто есть кто: ученик один раз на новом устройстве вводит свой код (6 цифр, выдаёт преподаватель) — устройство
// привязывается к нему (student_devices), дальше код не спрашивается. Список ФИО группы ученикам не показывается.
// Подбор кода ограничен (rate_limits): с одного адреса и с одного устройства.
//
// Удаления учеников нет — только архив: результаты не теряются. Старые записи без student_id относятся к ученику
// по фамилии и имени — если такие фамилия и имя есть только в одной группе (однофамильцы в разных группах не смешиваются).
import crypto from 'node:crypto';
import { getDb, dbStats } from '../db.js';
import * as scope from '../scope.js';
import { HttpError } from '../http.js';
import { limit, clear, exhausted } from '../limits.js';
import { capitalize, nameKey } from './lesson.js';
import { checkLeave, checkWhy, BACK, phoneDigits } from '../../web/app/validate.js';
import * as history from './history.js';

const MAX_STUDENTS = 80;
// гибрид (24.12): то в классе, то из дома; отметка по факту, без вопроса «где вы» (attendance.js)
export const MODES = { class: 'очно', online: 'онлайн', hybrid: 'гибрид' };
export const modeOf = (m) => (Object.hasOwn(MODES, m) ? m : 'class');
export const uid = () => crypto.randomBytes(6).toString('base64url');
// имя черновиков практики в браузере ученика (web/practice/practice.js): одно и то же при любом пароле, сам номер ученика не виден
export const draftKey = (id) => crypto.createHash('sha256').update('ml-practice:' + id).digest('hex').slice(0, 16);
export const newPin = () => String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

// «иванова айпери бакытовна» → { lastName: 'Иванова', firstName: 'Айпери', middleName: 'Бакытовна' }
export function parseName(raw) {
  const words = capitalize(raw).split(' ').filter(Boolean);
  if (words.length < 2) return null;
  const [lastName, firstName, ...rest] = words;
  return { lastName, firstName, middleName: rest.join(' ') || '' };
}
export const fullOf = (p) => [p.lastName, p.firstName, p.middleName].filter(Boolean).join(' ');

// Как обращаться к ученику (25.12). CRM пишет имя первым («Бермет Асанова»), список группы — фамилию, и кабинет здоровался по фамилии.
// Порядок меняем, только когда он ясен: одно из двух слов оканчивается на -ов/-ев (Асанова, Беков), другое нет; «Нурбек уулу Азамат» — Азамат.
// Неясно («Ким Анна») — как в списке: второе слово. Сами записи не переписываем: по ним сверяют тесты, посещаемость и CRM
const PATRO = /^(уулу|кызы|улы|кизи)$/i, SURNAME = /^(?!яков$).{2,}(ов|ев|ёв)а?$/i;
export function callName(full) {
  const w = String(full || '').trim().split(/\s+/).filter(Boolean);
  if (w.length < 2) return w[0] || '';
  const k = w.findIndex((x) => PATRO.test(x));
  if (k === 1) return w[2] || w[0];
  if (k > 1) return w[0];
  return SURNAME.test(w[1]) && !SURNAME.test(w[0]) ? w[0] : w[1];
}
// «Бермет А.»: имя и первая буква фамилии — батлы и рейтинг
export function shortName(full) {
  const w = String(full || '').trim().split(/\s+/).filter(Boolean), name = callName(full), k = w.findIndex((x) => PATRO.test(x));
  const last = k > 0 ? w[k - 1] : w.slice(0, 2).find((x) => x !== name);
  return last ? `${name} ${last[0]}.` : name;
}

// Строки списка → ученики; ошибки — с номерами строк
export function parseList(input) {
  const lines = Array.isArray(input) ? input : String(input || '').split(/\r?\n/);
  const out = [], seen = new Set(), bad = [];
  lines.forEach((raw, i) => {
    if (!String(raw).trim()) return;
    const p = parseName(raw);
    if (!p) { bad.push(`строка ${i + 1}: «${String(raw).trim()}» — нужны фамилия и имя`); return; }
    const k = nameKey(fullOf(p));
    if (seen.has(k)) return;
    seen.add(k);
    out.push(p);
  });
  if (bad.length) throw new HttpError(400, 'Проверьте список: ' + bad.slice(0, 3).join('; '), { field: 'students' });
  return out;
}
// для итоговых тестов: список ФИО строками
export const parseRoster = (input) => parseList(input).map(fullOf);

const cleanTitle = (t) => {
  const s = String(t ?? '').replace(/\s+/g, ' ').trim();
  if (s.length < 2 || s.length > 60) throw new HttpError(400, 'Название группы — от 2 до 60 символов', { field: 'title' });
  return s;
};

const studentView = (r, devices = 0) => ({
  id: r.id, groupId: r.group_id, lastName: r.last_name, firstName: r.first_name, middleName: r.middle_name || '',
  fullName: r.full_name, key: r.name_key, mode: modeOf(r.study_mode), modeSet: !!Number(r.mode_set), archived: !!Number(r.archived),
  pin: r.pin, devices, createdAt: Number(r.created_at) || 0, joinedAt: Number(r.joined_at) || 0,
  // из анкеты ученика (только для преподавателя): WhatsApp, дата рождения, родитель
  // номера — цифрами с кодом страны (для wa.me и поиска), хотя из CRM они пришли как записаны (0555 …, +7 …); не номер — как есть
  phone: phoneDigits(r.phone) || r.phone || '', birthDate: r.birth_date || '', parentName: r.parent_name || '', parentPhone: phoneDigits(r.parent_phone) || r.parent_phone || '', enrolledAt: Number(r.enrolled_at) || 0,
  aim: r.aim || '', chose: r.chose ? r.chose.split(',') : [], choseNote: r.chose_note || '',
  // почему ушёл: со слов преподавателя (left*) и самого ученика (exit*)
  leftReason: r.left_reason || '', leftNote: r.left_note || '', leftAt: Number(r.left_at) || 0, exitReason: r.exit_reason || '', exitNote: r.exit_note || '', exitAt: Number(r.exit_at) || 0,
  // «Нужно внимание»: заметка преподавателя и «не беспокоить до»
  careNote: r.care_note || '', careUntil: Number(r.care_until) || 0, careAt: Number(r.care_at) || 0,
});
// урок «его»: ученик уже был в группе (порог «день после урока») и не был тогда в заморозке. Одно правило для журнала, оценок и «Требует внимания»
export const wasIn = (st, at) => {
  const joined = st.joinedAt || st.createdAt || 0;
  // stays — прежние дни в этой же группе: перевели и вернули (02.01)
  return !at || !joined || ((joined <= at + 864e5 || (st.stays || []).some(([a, b]) => a <= at + 864e5 && at < b)) && !isAway(st, at));
};
export const isAway = (st, at) => !!at && (st.away || []).some(([a, b]) => at > a && at < b);
// сколько из времени a…b ученик был на заморозке или не в группе
export const awayMs = (st, a, b) => (st.away || []).reduce((s, [x, y]) => s + Math.max(0, Math.min(b, y) - Math.max(a, x)), 0);
const byName = (a, b) => a.fullName.localeCompare(b.fullName, 'ru');

async function insertStudent(db, groupId, p, mode, taken = new Set()) {
  const full = fullOf(p), id = uid();
  let pin; do pin = newPin(); while (taken.has(pin));
  taken.add(pin);
  await db.run(`INSERT INTO students (id, group_id, last_name, first_name, middle_name, full_name, name_key, study_mode, archived, created_at, pin)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)`, [id, groupId, p.lastName, p.firstName, p.middleName || null, full, nameKey(full), modeOf(mode), Date.now(), pin]);
  return id;
}

// Одно имя без фамилии (25.12): так пишет CRM. Ученик встаёт в группу сразу, фамилию кабинет спросит у него самого (accounts.js state needName)
export async function addSingle(groupId, name) {
  const g = await get(groupId, { withArchived: true });
  const first = capitalize(name).split(' ')[0] || '', keys = new Set([...g.students, ...g.archivedStudents].map((s) => s.key));
  if (!first) throw new HttpError(400, 'В CRM нет имени ученика', { field: 'name' });
  // второй «Адилет» в группе — «Адилет-Б» (26.12): посещаемость и тесты различают учеников группы по имени
  const p = { lastName: '', firstName: ['', '-Б', '-В', '-Г', '-Д', '-Е', '-Ж'].map((l) => first + l).find((n) => !keys.has(nameKey(n))), middleName: '' };
  if (!p.firstName) throw new HttpError(409, `В группе слишком много учеников «${first}»`);
  if (g.count >= MAX_STUDENTS) throw new HttpError(400, `В группе не больше ${MAX_STUDENTS} учеников`, { field: 'students' });
  const id = await insertStudent(await getDb(), g.id, p, 'class', new Set([...g.students, ...g.archivedStudents].map((s) => s.pin).filter(Boolean)));
  forget(g.id);
  return { id, fullName: p.firstName };
}

// Группы с учениками — одним набором запросов (а не по запросу на группу).
// Заодно: группа со списком строками (до учеников-записей) становится учениками, ученикам без кода выдаётся код.
async function load(db, rows, { withArchived = false, withDevices = false } = {}) {
  if (!rows.length) return [];
  const ids = rows.map((r) => r.id), q = ids.map(() => '?').join(', ');
  let students = await db.all(`SELECT * FROM students WHERE group_id IN (${q})`, ids);
  let changed = false;
  for (const r of rows) {
    const roster = JSON.parse(r.roster || '[]');
    if (roster.length && !students.some((s) => s.group_id === r.id)) {
      for (const name of roster) { const p = parseName(name); if (p) await insertStudent(db, r.id, p, 'class'); }
      changed = true;
    }
  }
  for (const s of students) {
    if (s.pin) continue;
    const taken = new Set(students.filter((x) => x.group_id === s.group_id && x.pin).map((x) => x.pin));
    let pin; do pin = newPin(); while (taken.has(pin));
    await db.run('UPDATE students SET pin = ? WHERE id = ?', [pin, s.id]);
    s.pin = pin;
  }
  if (changed) students = await db.all(`SELECT * FROM students WHERE group_id IN (${q})`, ids);
  // анкета ученика: сколько ссылок группы ещё не заполнено (переходный режим — см. namesAllowed)
  const sharedP = sharedKeys(db), movesP = db.all(`SELECT * FROM student_moves WHERE from_group IN (${q})`, ids), invP = db.all(`SELECT group_id, COUNT(*) AS n FROM enroll_invites WHERE group_id IN (${q}) AND revoked = 0 AND student_id IS NULL GROUP BY group_id`, ids);
  for (const p of [sharedP, movesP, invP]) p.catch(() => {});
  let pending = {};
  try { pending = Object.fromEntries((await invP).map((x) => [x.group_id, Number(x.n)])); } catch { pending = {}; } // таблицы ещё нет
  const devices = withDevices
    ? Object.fromEntries((await db.all(`SELECT student_id, COUNT(*) AS n FROM student_devices WHERE group_id IN (${q}) GROUP BY student_id`, ids)).map((x) => [x.student_id, Number(x.n)]))
    : {};
  // дни, когда ученика не было в группе (заморозка и возврат): служебное, в ответы не уходит
  let movedOut = [], awayMap = new Map();
  // и тот, кто заморожен или ушёл сейчас: с этого дня и дальше (02.01: пока стояла заморозка, копились долги)
  const withAway = (v) => Object.defineProperties(v, { away: { value: [...(awayMap.get(v.id) || []), ...(v.archived && v.leftAt ? [[v.leftAt, Infinity]] : [])] },
    stays: { value: movedOut.filter((m) => m.id === v.id && m.fromGroup === v.groupId).map((m) => [m.since, m.movedAt]) } });
  try {
    const mv = await movesP;
    if (mv.length) {
      const st = await db.all(`SELECT * FROM students WHERE id IN (${mv.map(() => '?').join(', ')})`, mv.map((x) => x.student_id));
      const byId = Object.fromEntries(st.map((x) => [x.id, x]));
      movedOut = mv.filter((x) => byId[x.student_id]).map((x) => ({ ...studentView(byId[x.student_id]), fromGroup: x.from_group, since: Number(x.from_since), movedAt: Number(x.at) }));
    }
  } catch { movedOut = []; } // таблицы ещё нет
  // дни, когда ученика не было в группе (заморозка и возврат): и у тех, кого потом перевели (27.12). Служебное, в ответы не уходит
  awayMap = await history.awayOf(db, [...new Set([...students.map((s) => s.id), ...movedOut.map((s) => s.id)])]);
  movedOut.forEach(withAway);
  // фамилия и имя, которые есть у действующих учеников в нескольких группах: старые записи по ним не относим ни к одной
  const shared = await sharedP;
  return rows.map((r) => {
    const all = students.filter((s) => s.group_id === r.id).map((s) => withAway(studentView(s, devices[s.id] || 0))).sort(byName);
    const active = all.filter((s) => !s.archived);
    const g = {
      // 25.12: старт группы (из CRM startsOn) ещё впереди — группа запланирована: учителю не показывать, менеджеру с пометкой
      planned: Number(r.started_at) > Date.now(), startsAt: Number(r.started_at) || null, jointWith: r.joint_with || null, room: r.room || null,
      id: r.id, title: r.title, createdAt: Number(r.created_at), archived: !!Number(r.archived), schedule: scheduleOf(r.schedule), teacherId: r.teacher_id || null, supportId: r.support_id || null,
      // группа из CRM (24.12): UUID и кто там учитель и саппорт по CRM — видно, если в LMS такой сотрудник ещё не связан
      crmId: r.crm_id || null, crmMentor: r.crm_mentor ? JSON.parse(r.crm_mentor).name : null, crmSupport: r.crm_support ? JSON.parse(r.crm_support).name : null,
      students: active, count: active.length, roster: active.map((s) => s.fullName), pendingInvites: pending[r.id] || 0,
      ...(withArchived ? { archivedStudents: all.filter((s) => s.archived) } : {}),
    };
    Object.defineProperty(g, 'news', { value: r.next_moved ? JSON.parse(r.next_moved) : null, enumerable: false }); // sessions.js keepNews: для кабинета ученика
    Object.defineProperty(g, 'sharedKeys', { value: shared, enumerable: false }); // служебное, в ответы не уходит
    // ушедшие из группы (объединение): для прошлых занятий этой группы — они тогда были в ней
    Object.defineProperty(g, 'movedOut', { value: movedOut.filter((x) => x.fromGroup === r.id), enumerable: false });
    return g;
  });
}

// noTest: без тестовой группы преподавателя (testStudent) — менеджеру, CRM и «Удержанию» она не нужна (24.12)
export async function list({ archived = false, noTest = false, withArchived = false } = {}) {
  const db = await getDb();
  const rows = (await db.all('SELECT * FROM study_groups')).filter((r) => (archived || !Number(r.archived)) && !(noTest && Number(r.is_test)) && scope.allowed(r.id)); // учитель — только свои (server/scope.js)
  return (await load(db, rows, { withArchived })).sort((a, b) => a.title.localeCompare(b.title, 'ru', { numeric: true }));
}

// Для учеников (сигналы раз в 30 секунд и т. п.) — та же группа из памяти этой копии сервера, не старше 30 секунд
const cache = new Map();
const CACHE_MS = 30_000;
const idCache = new Map(); // «группа:устройство» → ученик: когда эта копия записала last_seen (не чаще раза в 60 секунд). Чьё устройство, спрашиваем у базы
const forget = (id) => cache.delete(String(id));
// фамилии и имена, которые есть в нескольких группах, — одни на всю школу: считаются один раз на ответ сервера, а не на каждую
// группу (28.11: «Сегодня» на 3 группы спрашивало это 8 раз). Между ответами не хранятся: правка в другой копии сервера видна сразу
const SHARED = Symbol('sharedKeys');
export const forgetGroup = (id) => { forget(id); idCache.clear(); const st = dbStats.getStore(); if (st) delete st[SHARED]; };
function sharedKeys(db) {
  const st = dbStats.getStore();
  if (st?.[SHARED]) return st[SHARED];
  const p = db.all('SELECT name_key FROM students WHERE archived = 0 GROUP BY name_key HAVING COUNT(DISTINCT group_id) > 1').then((r) => new Set(r.map((x) => x.name_key)));
  if (st) st[SHARED] = p;
  return p;
}

export async function find(id, opts = {}) {
  if (!id) return null;
  const key = String(id);
  if (!scope.allowed(key)) return null; // чужая группа для учителя — как будто её нет (server/scope.js)
  if (opts.cached) { const c = cache.get(key); if (c && Date.now() - c.at < CACHE_MS) return c.group; }
  const db = await getDb();
  const r = await db.get('SELECT * FROM study_groups WHERE id = ?', [key]);
  const g = r ? (await load(db, [r], opts))[0] : null;
  if (!opts.withArchived && !opts.withDevices) cache.set(key, { group: g, at: Date.now() });
  return g;
}

export async function get(id, opts) {
  const g = await find(id, opts);
  if (!g) throw new HttpError(404, 'Группа не найдена');
  return g;
}

// students — список строками «Фамилия Имя Отчество»; mode — формат для всех добавленных
export async function create({ title, students, roster, mode = 'class' }) {
  const db = await getDb();
  const t = cleanTitle(title);
  const list = parseList(students ?? roster);
  if (list.length > MAX_STUDENTS) throw new HttpError(400, `В группе не больше ${MAX_STUDENTS} учеников`, { field: 'students' });
  // без учёта регистра в JS: LOWER() в SQLite понимает только латиницу (22.12: «группа 30» проходила рядом с «Группа 30»)
  if ((await db.all('SELECT title FROM study_groups WHERE archived = 0')).some((r) => r.title.toLowerCase() === t.toLowerCase())) throw new HttpError(409, 'Группа с таким названием уже есть', { field: 'title' });
  const id = uid();
  await db.run('INSERT INTO study_groups (id, title, roster, created_at, archived) VALUES (?, ?, ?, ?, 0)', [id, t, '[]', Date.now()]);
  const taken = new Set();
  for (const p of list) await insertStudent(db, id, p, mode, taken);
  return get(id);
}

// Тестовые ученики для преподавателя (02.12, Кирилл: «нужен код ученика для меня… Что бы я мог заходить и смотреть как всё у ученика
// выглядит. Пусть код будет 000000 тестового профиля для меня»; позже: «Тестовые ученики тоже нужны для проверки работы батлов»).
// Своя группа, чтобы пробы не попадали в посещаемость и результаты настоящих групп. В ней четверо с кодами подряд:
// батл проверяют, войдя за обоих соперников, а рейтинг недели появляется, когда баллы есть у четверых.
// Такие коды легко угадать, поэтому их получают только эти четверо и только в группе, которую создала эта функция
// (метка study_groups.is_test, а не название: группу с таким же названием и настоящими учениками она не тронет).
// Нет в группе тестового ученика: добавляем его; учеников, добавленных в группу руками, и их коды не трогаем.
// Повторный вызов ничего не создаёт и только возвращает коды на место (если их сменили кнопкой «Выдать новый код»).
// Вошедший по коду видит то же, что любой ученик (уроки без ответов); настоящих учеников в группе нет
export const TEST_GROUP = 'Тестовая группа';
export const TEST_STUDENTS = [['Тестов Ученик', '000000'], ['Тестова Соседка', '000001'], ['Тестов Третий', '000002'], ['Тестова Четвёртая', '000003']];
export async function testStudent() {
  const db = await getDb();
  const had = await db.get('SELECT id FROM study_groups WHERE is_test = 1 AND archived = 0');
  if (!had && await db.get('SELECT id FROM study_groups WHERE LOWER(title) = LOWER(?) AND archived = 0', [TEST_GROUP])) {
    throw new HttpError(409, `Название «${TEST_GROUP}» занято обычной группой. Переименуйте её, и тестовый ученик создастся в своей`);
  }
  let g = had ? await get(had.id) : await create({ title: TEST_GROUP, students: TEST_STUDENTS.map(([name]) => name).join('\n') });
  if (!had) await db.run('UPDATE study_groups SET is_test = 1 WHERE id = ?', [g.id]);
  const students = [];
  for (const [name, pin] of TEST_STUDENTS) {
    const find = () => g.students.find((s) => s.fullName === name);
    if (!find()) { await insertStudent(db, g.id, parseName(name), 'class', new Set(g.students.map((s) => s.pin))); g = await get(g.id); }
    const st = find();
    if (st.pin !== pin) await db.run('UPDATE students SET pin = ? WHERE id = ?', [pin, st.id]);
    students.push({ id: st.id, name, code: pin });
  }
  return { groupId: g.id, studentId: students[0].id, name: students[0].name, created: !had, students };
}

// title, archived — группа; roster — весь список строками (кого нет в нём — в архив, новых — добавить, формат сохраняется)
// Расписание группы: [{ d: 1…7 (пн…вс), t: 'ЧЧ:ММ' }] — по нему опоздание и «пары без трансляции» (посещаемость v2)
const scheduleOf = (v) => { try { const a = JSON.parse(v || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
// расписание: список { d: 1–7, t: 'ЧЧ:ММ' } без повторов, по порядку; ошибка — до записи (менеджер проверяет до создания группы)
export function cleanSchedule(schedule) {
  if (!Array.isArray(schedule)) throw new HttpError(400, 'Расписание — список дней и времени', { field: 'schedule' });
  const clean = [];
  for (const x of schedule) {
    const d = Number(x?.d), t = String(x?.t || '');
    if (!Number.isInteger(d) || d < 1 || d > 7) throw new HttpError(400, 'День недели — от понедельника до воскресенья', { field: 'schedule' });
    if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(t)) throw new HttpError(400, 'Время начала пары — ЧЧ:ММ, например 18:00', { field: 'schedule' });
    if (!clean.some((y) => y.d === d && y.t === t)) clean.push({ d, t });
  }
  if (clean.length > 14) throw new HttpError(400, 'Слишком много пар в неделю', { field: 'schedule' });
  return clean.sort((a, b) => a.d - b.d || a.t.localeCompare(b.t));
}
// 22.12, Кирилл: «У нас только 2 аудитории. И дни только либо пн-ср-пт или вт-чт-сб. Время тоже только либо 17:00-18:30 либо
// 19:00-20:30». Менеджер выбирает одну из 4 смен, где свободна хотя бы одна аудитория; учитель у себя расписание задаёт свободно
export const ROOMS = 2;
export const SLOTS = ['135', '246'].flatMap((days) => ['17:00', '19:00'].map((t) => ({ id: days + '-' + t, days: [...days].map(Number), t })));
const slotOf = (sch) => SLOTS.find((s) => sch.length === 3 && s.days.every((d, i) => sch[i]?.d === d && sch[i].t === s.t)) || null;
// смены и сколько аудиторий занято; группа exceptId (та, что меняет время) себя не считает; группы в архиве аудиторию не занимают
// 26.12: аудитория у группы указана явно (room, номер из ROOM_NAMES). rooms — какие аудитории смены заняты и кем; группа без
// номера (до 26.12) аудиторию занимает, но какую — неизвестно: она только в счёте taken
// shortcut: аудитории названы номерами «1» и «2»; появятся свои названия или третья — список здесь и ROOMS
export const ROOM_NAMES = ['1', '2'];
export async function slots(exceptId = '') {
  const db = await getDb();
  const rows = (await db.all('SELECT id, title, schedule, archived, joint_with, room FROM study_groups')).filter((r) => !Number(r.archived));
  const partner = rows.find((r) => r.id === exceptId)?.joint_with;
  // совместные группы (25.12) в одну смену — одна аудитория: вторую из пары не считаем; партнёр проверяемой группы ей аудиторию не занимает
  const byId = Object.fromEntries(rows.map((r) => [r.id, r]));
  const busy = rows.filter((r) => r.id !== exceptId && r.id !== partner).filter((r) => {
    const p = r.joint_with && byId[r.joint_with];
    return !(p && p.id !== exceptId && p.id !== partner && p.id < r.id && slotOf(scheduleOf(p.schedule))?.id === slotOf(scheduleOf(r.schedule))?.id);
  }).map((r) => ({ slot: slotOf(scheduleOf(r.schedule))?.id, room: r.room, title: r.title }));
  return SLOTS.map((s) => {
    const here = busy.filter((x) => x.slot === s.id), taken = here.length, free = taken < ROOMS;
    return { ...s, taken, free, rooms: ROOM_NAMES.map((n) => { const by = here.find((x) => x.room === n); return { id: n, by: by?.title || null, free: free && !by }; }) };
  });
}
// проверка менеджера до записи: пусто (расписание не задано) или свободная смена
export async function checkSlot(schedule, exceptId = '', room = null) {
  const clean = cleanSchedule(schedule);
  if (!clean.length) return clean;
  const s = slotOf(clean);
  if (!s) throw new HttpError(400, 'Пары только пн, ср, пт или вт, чт, сб, начало в 17:00 или 19:00', { field: 'schedule' });
  await roomFree(clean, exceptId);
  const x = room && (await slots(exceptId)).find((y) => y.id === s.id).rooms.find((y) => y.id === String(room));
  if (x && !x.free) throw new HttpError(409, `Аудитория ${room} в это время занята${x.by ? `: «${x.by}»` : ''}`, { field: 'room' });
  return clean;
}
// обе аудитории в эту смену заняты — отказ. Расписание вне смен (учитель задал своё время) аудиторию не проверяет: смены нет
async function roomFree(clean, exceptId, text = 'В это время обе аудитории заняты: выберите другое') {
  const s = slotOf(clean);
  if (s && !(await slots(exceptId)).find((x) => x.id === s.id).free) throw new HttpError(409, text, { field: 'schedule' });
}
// 24.12: и у руководителя (кабинет преподавателя), не только у менеджера — иначе третья группа в две аудитории
// 25.12: «Учится вместе с» — связь в обе стороны; null снимает. Прежние связи обеих групп снимаются
export async function setJoint(id, partnerId) {
  const g = await get(id);
  const db = await getDb();
  const p = partnerId ? await get(String(partnerId)) : null;
  if (p && p.id === g.id) throw new HttpError(400, 'Выберите другую группу', { field: 'jointWith' });
  if (p) await apart([{ ...g, jointWith: p.id }, { ...p, jointWith: g.id }], { field: 'jointWith' }); // переносы у пары групп общие
  const ids = [g.id, g.jointWith, p?.id, p?.jointWith].filter(Boolean);
  await db.run(`UPDATE study_groups SET joint_with = NULL WHERE id IN (${ids.map(() => '?').join(', ')}) OR joint_with IN (${ids.map(() => '?').join(', ')})`, [...ids, ...ids]);
  await import('./live.js').then((m) => m.unpairRooms(ids)); // общие ссылки прежних пар; новой паре их склеит group-setup.fill
  if (p) {
    await db.run('UPDATE study_groups SET joint_with = ? WHERE id = ?', [p.id, g.id]);
    await db.run('UPDATE study_groups SET joint_with = ? WHERE id = ?', [g.id, p.id]);
  }
  for (const x of new Set(ids)) forgetGroup(x);
  return get(g.id);
}
export async function setStart(id, at) {
  const db = await getDb(), g = await get(id);
  if (!g.archived) await apart([{ ...g, startsAt: at }], { field: 'date' });
  await (await import('./sessions.js')).withNews([String(id)], () => db.run('UPDATE study_groups SET started_at = ? WHERE id = ?', [at, String(id)]));
  forgetGroup(String(id));
}
// room: undefined — аудиторию не трогать; null — снять; номер — только в смене и только свободный. Связанная группа в той же смене
// сидит в той же аудитории (это не конфликт): номер ставится и ей
export async function setSchedule(id, schedule, room) {
  const g = await get(id);
  const clean = cleanSchedule(schedule);
  const p = !g.archived && g.jointWith ? await find(g.jointWith) : null, pair = p && !p.archived ? p : null;
  if (!g.archived) { await roomFree(clean, g.id); await apart([g, pair].filter(Boolean).map((x) => ({ ...x, schedule: clean })), { field: 'schedule' }); }
  const db = await getDb();
  let r = room === undefined ? g.room : room ? String(room) : null;
  if (!clean.length || (room === undefined && slotOf(g.schedule)?.id !== slotOf(clean)?.id)) r = null; // нет пар или другая смена без выбора — аудитория не указана
  if (r && room !== undefined) {
    if (!ROOM_NAMES.includes(r)) throw new HttpError(400, 'Нет такой аудитории', { field: 'room' });
    const s = slotOf(clean);
    if (!s) throw new HttpError(400, 'Аудиторию выбирают вместе со сменой: пн, ср, пт или вт, чт, сб в 17:00 или 19:00', { field: 'room' });
    const x = (await slots(g.id)).find((y) => y.id === s.id).rooms.find((y) => y.id === r);
    if (!x.free && !g.archived) throw new HttpError(409, x.by ? `Аудитория ${r} в это время занята: «${x.by}»` : 'В это время обе аудитории заняты: выберите другое', { field: 'room' });
  }
  const ses = await import('./sessions.js'), both = [g, pair].filter(Boolean);
  await ses.withNews(both.map((x) => x.id), async () => {
    // группы учатся вместе: занятие одно, поэтому и расписание с аудиторией меняются у обеих (02.01: вторая ждала урок в старое время)
    for (const x of both) {
      const keep = x !== g && room === undefined && slotOf(x.schedule)?.id === slotOf(clean)?.id;
      await db.run('UPDATE study_groups SET schedule = ?, room = ? WHERE id = ?', [JSON.stringify(clean), keep ? x.room : r, x.id]);
      forget(x.id);
    }
    for (const x of both) await ses.rescheduled(await get(x.id)); // отмены и переносы прежнего расписания
  });
  await ses.syncSubs(); // подмены на прежнее время
  return get(g.id);
}
// пара не встаёт на назначенное доп. занятие учеников и учителя группы (extra.js assertApart)
const apart = async (list, opts) => (await import('./extra.js')).assertApart(list, opts);

export async function update(id, { title, roster, archived }) {
  const g = await get(id);
  const db = await getDb();
  const t = title === undefined ? g.title : cleanTitle(title);
  const a = archived === undefined ? g.archived : !!archived;
  const list = roster === undefined ? null : parseList(roster);
  if (list && list.length > MAX_STUDENTS) throw new HttpError(400, `В группе не больше ${MAX_STUDENTS} учеников`, { field: 'students' });
  // из архива — только в свободную смену (24.12: пока группа лежала в архиве, её место заняли)
  if (g.archived && !a) await roomFree(g.schedule, g.id, 'Вернуть нельзя: в это время обе аудитории уже заняты. Сначала смените группе расписание');
  if (g.archived && !a) await apart([g], { field: 'archived' });
  // её аудиторию за это время отдали другой группе: номер снимаем, менеджер выберет свободную
  const s = g.archived && !a && g.room && slotOf(g.schedule), lost = s && !(await slots(g.id)).find((x) => x.id === s.id).rooms.find((x) => x.id === g.room)?.free;
  await db.run('UPDATE study_groups SET title = ?, archived = ?, room = ? WHERE id = ?', [t, a ? 1 : 0, lost ? null : g.room, g.id]);
  if (list) {
    const keep = new Set(list.map((p) => nameKey(fullOf(p))));
    const all = await db.all('SELECT * FROM students WHERE group_id = ?', [g.id]);
    for (const s of all) await db.run('UPDATE students SET archived = ? WHERE id = ?', [keep.has(s.name_key) ? 0 : 1, s.id]);
    const have = new Set(all.map((s) => s.name_key)), taken = new Set(all.map((s) => s.pin).filter(Boolean));
    for (const p of list) if (!have.has(nameKey(fullOf(p)))) await insertStudent(db, g.id, p, 'class', taken);
  }
  forget(g.id);
  return get(g.id);
}

// Добавить учеников (вставкой списка); уже есть в группе (в т. ч. в архиве) — вернуть из архива
export async function addStudents(groupId, { students, mode = 'class' }) {
  const g = await get(groupId, { withArchived: true });
  const db = await getDb();
  const list = parseList(students);
  if (!list.length) throw new HttpError(400, 'Впишите хотя бы одного ученика: Фамилия Имя Отчество', { field: 'students' });
  if (g.count + list.length > MAX_STUDENTS) throw new HttpError(400, `В группе не больше ${MAX_STUDENTS} учеников`, { field: 'students' });
  const taken = new Set([...g.students, ...g.archivedStudents].map((s) => s.pin).filter(Boolean));
  for (const p of list) {
    const had = await db.get('SELECT id FROM students WHERE group_id = ? AND name_key = ?', [g.id, nameKey(fullOf(p))]);
    if (had) { await db.run('UPDATE students SET archived = 0 WHERE id = ?', [had.id]); await (await import('./extra.js')).tellClash(had.id, g); }
    else await insertStudent(db, g.id, p, mode, taken);
  }
  forget(g.id);
  return get(g.id);
}

// Ученик: ФИО, формат обучения, архив (убрать из группы — результаты остаются), новый код, сброс устройств
// «Нужно внимание» (19.11): заметка об ученике и «не беспокоить до» (until — мс, 0 — вернуть в список, FOREVER — убрать из списка)
export const FOREVER = 32503680000000; // 01.01.3000
export async function setCare(studentId, { note, until } = {}) {
  const db = await getDb();
  const r = await db.get('SELECT * FROM students WHERE id = ?', [String(studentId)]);
  if (!r) throw new HttpError(404, 'Ученик не найден');
  const n = note === undefined ? r.care_note || '' : String(note ?? '').replace(/\s+/g, ' ').trim();
  if (n.length > 500) throw new HttpError(400, 'Заметка — не длиннее 500 знаков', { field: 'note' });
  const u = until === undefined ? Number(r.care_until) || 0 : Number(until) || 0;
  if (u < 0 || (u && u !== FOREVER && u > Date.now() + 400 * 864e5)) throw new HttpError(400, 'Отложить можно не больше чем на год', { field: 'until' });
  await db.run('UPDATE students SET care_note = ?, care_until = ?, care_at = ? WHERE id = ?', [n || null, u || null, Date.now(), r.id]);
  forget(r.group_id);
  return studentView(await db.get('SELECT * FROM students WHERE id = ?', [r.id]));
}

// ev — для истории обучения (history.js): by — кто (сотрудник или CRM), why и until — причина и срок заморозки.
// Возврат в группу (26.12): needWhy — менеджер, причина из BACK обязательна (backReason, backNote); иначе backReason ставит сам сервер (SYSTEM: 'crm', 'link')
export async function updateStudent(studentId, { lastName, firstName, middleName, mode, archived, newCode, resetDevices, leftReason, leftNote }, now = Date.now(), ev = {}) {
  const db = await getDb();
  const r = await db.get('SELECT * FROM students WHERE id = ?', [String(studentId)]);
  if (!r) throw new HttpError(404, 'Ученик не найден');
  const p = {
    lastName: lastName === undefined ? r.last_name : capitalize(lastName),
    firstName: firstName === undefined ? r.first_name : capitalize(firstName),
    middleName: middleName === undefined ? r.middle_name || '' : capitalize(middleName),
  };
  // фамилии ещё нет (в CRM одно имя, addSingle): архив, код и формат менять можно, стереть имеющуюся фамилию нельзя
  if ((!p.lastName && (lastName !== undefined || r.last_name)) || !p.firstName) throw new HttpError(400, 'Нужны фамилия и имя', { field: !p.lastName ? 'lastName' : 'firstName' });
  const full = fullOf(p);
  // тёзка мешает, только когда меняют имя или возвращают в группу: прежняя запись после повторного обучения не давала заморозить ученика (27.12)
  const renamed = nameKey(full) !== r.name_key, returned = archived === false && Number(r.archived);
  const clash = (renamed || returned) && await db.get(`SELECT id FROM students WHERE group_id = ? AND name_key = ? AND id <> ?${renamed ? '' : ' AND archived = 0'}`, [r.group_id, nameKey(full), r.id]);
  if (clash) throw new HttpError(409, 'В группе уже есть ученик с такими фамилией и именем', { field: 'lastName' });
  if (mode !== undefined && !Object.hasOwn(MODES, mode)) throw new HttpError(400, 'Неизвестный формат обучения', { field: 'mode' });
  const m = mode === undefined ? r.study_mode : mode;
  const a = archived === undefined ? Number(r.archived) : archived ? 1 : 0;
  // убрать из группы — только с причиной (29.11, Кирилл: «почему ушёл, обязательно узнавать»); у убранного её можно поправить; вернули — причины нет
  let left = a ? { reason: r.left_reason, note: r.left_note, at: r.left_at } : { reason: null, note: null, at: null };
  if (a && (!Number(r.archived) || leftReason !== undefined)) {
    const L = checkLeave({ reason: leftReason, note: leftNote });
    if (L.error) throw new HttpError(400, L.error, { field: 'leftReason' });
    left = { reason: L.reason, note: L.note || null, at: Number(r.archived) ? r.left_at || now : now };
  }
  const back = !a && Number(r.archived) ? (ev.needWhy ? checkWhy(BACK, { reason: ev.backReason, note: ev.backNote }) : { reason: ev.backReason || null, note: null }) : null;
  if (back?.error) throw new HttpError(400, back.error, { field: 'backReason' });
  const into = !a && Number(r.archived) ? await find(r.group_id) : null; // на заморозке доп. занятия назначают без оглядки на пары
  if (into && ev.needWhy) await apart([into], { kids: [r.id], field: 'backReason' });
  let pin = r.pin;
  if (newCode) {
    const taken = new Set((await db.all('SELECT pin FROM students WHERE group_id = ?', [r.group_id])).map((x) => x.pin));
    do pin = newPin(); while (taken.has(pin));
  }
  await db.run('UPDATE students SET last_name = ?, first_name = ?, middle_name = ?, full_name = ?, name_key = ?, study_mode = ?, mode_set = ?, archived = ?, pin = ?, left_reason = ?, left_note = ?, left_at = ? WHERE id = ?',
    [p.lastName, p.firstName, p.middleName || null, full, nameKey(full), m, mode === undefined ? Number(r.mode_set) || 0 : 1, a, pin, left.reason, left.note, left.at, r.id]);
  if (a !== Number(r.archived)) {
    const kind = a ? history.leaveKind(left.reason) : r.left_reason === 'freeze' ? 'unfreeze' : 'return';
    await history.add(db, { studentId: r.id, kind, from: r.group_id, reason: !a ? back.reason : kind === 'freeze' ? ev.why : left.reason, note: a ? left.note : back.note,
      since: kind === 'freeze' && ev.until ? now : null, until: kind === 'freeze' ? ev.until : null, by: ev.by }, now);
    if (a) await (await import('./extra.js')).dropOf(r.id, ev.by, now);
    else if (into && !ev.needWhy) await (await import('./extra.js')).tellClash(r.id, into);
  }
  // новый код или «сбросить устройства» — привязанные телефоны снова спросят код; убранный из группы — тоже отвязывается
  if (newCode || resetDevices || a) await forgetDevices(r.id);
  forget(r.group_id);
  return studentView(await db.get('SELECT * FROM students WHERE id = ?', [r.id]));
}

// ───────── Кто этот ученик (для страниц учеников). device — номер браузера, pin — код ученика (только при первом входе).
// Возвращает ученика группы; у группы без списка — null (там ученик пишет фамилию и имя сам).
// с одного адреса — весь класс в Wi-Fi школы (до 40 человек вводят код впервые, с опечатками); подбор всё равно — сотни часов
const PIN_TRIES = 8, PIN_TRIES_IP = 120, PIN_WINDOW = 15 * 60_000;

// 25.12: список занятия совместных групп — свои ученики и ученики группы-партнёра (сводки «ответили N из M», практика)
export async function withMate(g) {
  const p = g?.jointWith ? await find(g.jointWith, { cached: true }) : null;
  return p && !p.archived ? { ...g, students: [...g.students, ...p.students] } : g;
}
// есть кого узнавать по коду или устройству: свой список или группа-партнёр по совместным занятиям (25.12)
export const hasRoster = (g) => !!g && (g.students.length > 0 || !!g.jointWith);
// 25.12: группа учится вместе с другой (joint_with) — на общем занятии ученик партнёра узнаётся тоже (своя запись, своя группа: st.groupId)
export async function identify(group, who, ip, now = Date.now(), joint = true) {
  const partner = async () => { const p = joint && group?.jointWith ? await find(group.jointWith, { cached: true }) : null; return p && p.students.length && !p.archived ? p : null; };
  let st;
  try { st = await identifyIn(group, who, ip, now); } catch (e) {
    const p = await partner();
    if (!p) throw e;
    try { return await identifyIn(p, who, ip, now); } catch { throw e; }
  }
  if (st) return st;
  const p = await partner(); // своя группа пуста (список ещё не пришёл из CRM), партнёр со списком
  if (p) return identifyIn(p, who, ip, now);
  if (group?.jointWith) throw new HttpError(401, 'Введите свой код ученика — его выдаёт преподаватель', { field: 'pin', needCode: true });
  return st;
}
// fresh — группу только что перечитали: ученика могли поставить в неё через другую копию сервера, а здесь она ещё прежняя (27.12)
async function identifyIn(group, { device, pin }, ip, now, fresh = false) {
  if (!group || !group.students.length) return null;
  const dev = String(device || '').trim().slice(0, 80);
  if (!dev) throw new HttpError(400, 'Нет номера устройства — обновите страницу', { field: 'device' });
  const ck = group.id + ':' + dev;
  const db = await getDb();
  if (!pin) {
    const b = await db.get('SELECT student_id FROM student_devices WHERE device = ? AND group_id = ?', [dev, group.id]);
    const st = b && group.students.find((s) => s.id === b.student_id);
    if (st) {
      // чей телефон, каждый раз из базы (один запрос по индексу): «Не вы?» и вход другого ученика видны всем копиям сразу (27.12)
      const hit = idCache.get(ck);
      if (hit?.id === st.id && now - hit.at < 60_000) return st;
      idCache.set(ck, { id: st.id, at: now });
      await db.run('UPDATE student_devices SET last_seen = ? WHERE student_id = ? AND device = ?', [now, st.id, dev]);
      return st;
    }
    const g = b && !fresh && await find(group.id);
    if (g && g.students.length) return identifyIn(g, { device }, ip, now, true);
    throw new HttpError(401, 'Введите свой код ученика — его выдаёт преподаватель', { field: 'pin', needCode: true });
  }
  const code = String(pin).replace(/\D/g, '');
  // подбор: считаются только неверные коды — 8 с устройства и 120 с адреса (PIN_TRIES, PIN_TRIES_IP) за 15 минут, дальше вход по коду закрыт
  const kDev = `pin:${group.id}:${dev}`, kIp = `pin:${group.id}:ip:${ip || 'x'}`;
  const tooMany = () => new HttpError(429, 'Слишком много неверных кодов. Подождите 15 минут или спросите код у преподавателя.', { field: 'pin' });
  if ((await exhausted(kDev, PIN_TRIES, PIN_WINDOW, now)) || (await exhausted(kIp, PIN_TRIES_IP, PIN_WINDOW, now))) throw tooMany();
  const st = code.length === 6 && group.students.find((s) => s.pin === code);
  if (!st) {
    const g = !fresh && await find(group.id); // новый код или ученик могли появиться через другую копию: это не неверная попытка
    if (g && g.students.some((s) => s.pin === code)) return identifyIn(g, { device, pin }, ip, now, true);
    await limit(kDev, PIN_TRIES, PIN_WINDOW, now);
    await limit(kIp, PIN_TRIES_IP, PIN_WINDOW, now);
    throw new HttpError(400, 'Неверный код. Проверьте его у преподавателя.', { field: 'pin', needCode: true });
  }
  await clear(`pin:${group.id}:${dev}`);
  await bindDevice(st.id, group.id, dev, now);
  return st;
}

// Забыть устройства ученика: новый код, «сбросить устройства», убран из группы, новая личная ссылка (потерянный телефон —
// server/services/summary.js). Телефоны снова спросят код на уроке, а страница входа в кабинет перестанет их узнавать
export async function forgetDevices(studentId) {
  await (await getDb()).run('DELETE FROM student_devices WHERE student_id = ?', [studentId]);
  for (const [k, v] of idCache) if (v.id === studentId) idCache.delete(k); // и в памяти этой копии сервера
}

// Запомнить устройство за учеником (ввёл код на уроке; вошёл в приложение по личной ссылке — server/services/access.js).
// Устройство — одному ученику группы: прежняя привязка этого устройства в группе заменяется
export async function bindDevice(studentId, groupId, device, now = Date.now()) {
  const dev = String(device || '').trim().slice(0, 80);
  if (!dev) return;
  const db = await getDb();
  // сначала записать, потом убрать прежнего: две вкладки сразу не дают ошибку, а сигнал урока в этот миг не остаётся без ученика (27.12)
  await db.run('INSERT INTO student_devices (student_id, device, group_id, created_at, last_seen) VALUES (?, ?, ?, ?, ?) ON CONFLICT (student_id, device) DO UPDATE SET group_id = excluded.group_id, last_seen = excluded.last_seen', [studentId, dev, groupId, now, now]);
  await db.run('DELETE FROM student_devices WHERE device = ? AND group_id = ? AND student_id <> ?', [dev, groupId, studentId]);
  idCache.set(groupId + ':' + dev, { id: studentId, at: now });
}

// «Не вы?» — отвязать это устройство (следующий вход — снова по коду)
export async function unbind(group, device) {
  if (!group) return;
  const dev = String(device || '').trim().slice(0, 80);
  idCache.delete(group.id + ':' + dev);
  await (await getDb()).run('DELETE FROM student_devices WHERE device = ? AND group_id = ?', [dev, group.id]);
}

// Ученик группы по id или по фамилии и имени (старые записи)
export function studentFor(group, studentId, key) {
  if (!group) return null;
  if (studentId) { const s = group.students.find((x) => x.id === studentId); if (s) return s; }
  if (key) {
    const k = nameKey(key);
    if (group.sharedKeys?.has(k)) return null; // однофамильцы в разных группах — по имени не относим
    return group.students.find((x) => x.key === k) || matchName(group.students, k); // другой порядок слов, опечатка в букву
  }
  return null;
}

// Относится ли запись (попытка, отметка) к группе: ученик группы, помечена группой, или старая — по фамилии и имени
export function matcher(group) {
  if (!group) return (groupId) => !groupId || scope.allowed(groupId); // без группы — все, но учителю только свои (server/scope.js)
  const ids = new Set(group.students.map((s) => s.id));
  const keys = new Set(group.students.map((s) => s.key).filter((k) => !group.sharedKeys?.has(k)));
  return (groupId, key, studentId) => (studentId ? ids.has(studentId) : groupId === group.id || (!groupId && keys.has(nameKey(key))));
}

// Вписанные фамилия и имя → ученик из списка (16.11: двое очных вписали «Имя Фамилия», в списке «Фамилия Имя Отчество» —
// и у них «не был»). По очереди, пока не найдётся ровно один: (1) первые два слова те же; (2) оба вписанных слова есть
// у ученика, в любом порядке (имя и фамилия наоборот, с отчеством); (3) то же, но в каждом слове допустима одна буква
// (пропущена, лишняя, другая) — в словах от 4 букв. Подошли двое и больше — не угадываем (null).
const nameWords = (s) => String(s ?? '').replace(/[^\p{L}\s-]/gu, ' ').toLowerCase().replace(/ё/g, 'е').split(/\s+/).filter(Boolean);
function oneEdit(a, b) {
  if (a === b) return true;
  if (Math.min(a.length, b.length) < 4 || Math.abs(a.length - b.length) > 1) return false;
  let i = 0, j = 0, diff = 0;
  while (i < a.length && j < b.length) {
    if (a[i] === b[j]) { i++; j++; continue; }
    if (++diff > 1) return false;
    if (a.length > b.length) i++; else if (b.length > a.length) j++; else { i++; j++; }
  }
  return diff + (a.length - i) + (b.length - j) <= 1;
}
const covers = (typed, words, same) => {
  const used = new Set();
  return typed.every((t) => { const k = words.findIndex((w, n) => !used.has(n) && same(t, w)); if (k < 0) return false; used.add(k); return true; });
};
// «это он»: оба слова имени гостя подходят ученику st (сокращение фамилии и опечатка не мешают) и никому больше в группе (accounts.js)
export function isHim(students, st, name) {
  const typed = nameWords(name).slice(0, 2), near = (a, b) => oneEdit(a, b) || (Math.min(a.length, b.length) >= 4 && (a.startsWith(b) || b.startsWith(a)));
  const hit = typed.length ? students.filter((s) => covers(typed, nameWords(s.fullName), near)) : [];
  return hit.length === 1 && hit[0].id === st.id;
}
export function matchName(students, name) {
  const typed = nameWords(name).slice(0, 2);
  if (typed.length < 2 || !Array.isArray(students)) return null;
  const list = students.map((s) => ({ s, w: nameWords(s.fullName) }));
  const tiers = [
    ({ w }) => w[0] === typed[0] && w[1] === typed[1],
    ({ w }) => covers(typed, w, (a, b) => a === b),
    ({ w }) => covers(typed, w, oneEdit),
  ];
  for (const ok of tiers) {
    const hit = list.filter(ok);
    if (hit.length === 1) return hit[0].s;
    if (hit.length > 1) return null;
  }
  return null;
}

// Переходный режим (анкета по WhatsApp, 15.11): пока у группы есть незаполненные анкеты, ученик без кода может вписать
// фамилию и имя — как в группе без списка (иначе после первой анкеты всех остальных на уроке остановило бы «введите код»).
// Устройство, привязанное к ученику, узнаётся как обычно. Все заполнили или лишние ссылки убраны — только по коду.
export const namesAllowed = (group) => !!group && (!group.students.length || group.pendingInvites > 0);

// Что можно показать ученику о группе: только название и нужен ли код (ФИО одноклассников — нет)
export const publicInfo = (group) => (group ? { title: group.title, needCode: !namesAllowed(group) } : null);

// учитель группы (23.11, docs/TZ.md §1): id сотрудника-учителя или null
export async function setTeacher(id, teacherId, { onlyTeachers = false } = {}) {
  const g = await get(id);
  const db = await getDb();
  if (teacherId) {
    const t = await db.get('SELECT id, role, active FROM staff WHERE id = ?', [String(teacherId)]);
    if (!t || !Number(t.active)) throw new HttpError(400, 'Нет такого сотрудника', { field: 'teacherId' });
    if (onlyTeachers && t.role !== 'teacher' && t.role !== 'support') throw new HttpError(400, 'Вести группу может только преподаватель', { field: 'teacherId' });
    if (g.supportId === String(teacherId)) throw new HttpError(400, 'Этот преподаватель уже саппорт этой группы: один человек не может быть в группе и основным преподавателем, и саппортом', { field: 'teacherId' });
  }
  await setBoth(db, g, 'teacher_id', teacherId);
  return get(g.id);
}
// саппорт группы (22.12, SPEC.md §7.35): второй преподаватель; null — саппорта нет. С 23.12 (SPEC.md §7.36) это любой преподаватель
// (Кирилл: «Пусть будет преподаватель роль, а у группы как основной преподаватель или как саппорт»), но не основной этой же группы
export async function setSupport(id, supportId) {
  const g = await get(id);
  const db = await getDb();
  if (supportId) {
    const t = await db.get('SELECT id, role, active FROM staff WHERE id = ?', [String(supportId)]);
    if (!t || !Number(t.active) || (t.role !== 'teacher' && t.role !== 'support')) throw new HttpError(400, 'Саппортом группы может быть только преподаватель', { field: 'supportId' });
    if (g.teacherId === String(supportId)) throw new HttpError(400, 'Этот преподаватель уже основной в этой группе: один человек не может быть в группе и основным преподавателем, и саппортом', { field: 'supportId' });
  }
  await setBoth(db, g, 'support_id', supportId);
  return get(g.id);
}
// 26.12, Кирилл: «Я поменял саппорта, саппорт и у связанной группы должен был поменяться автоматически»: группы, которые учатся
// вместе (joint_with), это одно занятие — учитель и саппорт у них общие, смена у одной меняет и вторую
// Если у связанной группы этот человек на другом месте (учитель там стал бы и саппортом), её не трогаем: разницу решает менеджер,
// она в его «Сегодня» (todo.manager, «разные саппорты») — ошибки при сохранении нет
async function setBoth(db, g, col, staffId) {
  const other = col === 'teacher_id' ? 'support_id' : 'teacher_id', v = staffId ? String(staffId) : null;
  for (const id of [g.id, g.jointWith].filter(Boolean)) {
    if (id !== g.id && v && (await db.get(`SELECT ${other} AS x FROM study_groups WHERE id = ?`, [id]))?.x === v) continue;
    await db.run(`UPDATE study_groups SET ${col} = ? WHERE id = ?`, [v, id]);
    forgetGroup(id);
  }
}
// группы саппорта: где он стоит саппортом (архивные тоже: их работы ещё можно проверить)
export async function idsOfSupport(staffId) {
  return (await (await getDb()).all('SELECT id FROM study_groups WHERE support_id = ?', [String(staffId)])).map((r) => r.id);
}
// свои группы учителя и те, что он сегодня подменяет (08.12, server/services/substitutions.js): согласился, и сейчас день занятия
export async function idsOfTeacher(staffId, now = Date.now()) {
  const db = await getDb(), id = String(staffId);
  const own = (await db.all('SELECT id FROM study_groups WHERE teacher_id = ?', [id])).map((r) => r.id);
  const subs = (await db.all("SELECT DISTINCT group_id FROM substitutions WHERE teacher_id = ? AND status = 'accepted' AND until_at > ? AND until_at - ? <= ?", [id, now, 86_400_000, now])).map((r) => r.group_id);
  return [...new Set([...own, ...subs])];
}

// ───────── Почему пришли и почему ушли (29.11): по всем группам, которые видит этот сотрудник (server/scope.js), в том числе в архиве.
// Счёт по каждому ответу и слова учеников и преподавателей («Другое», пояснения), свежие сверху
export async function feedback() {
  const db = await getDb();
  const rows = (await db.all('SELECT id, group_id, full_name, archived, aim, chose, chose_note, left_reason, left_note, left_at, exit_reason, exit_note, exit_at FROM students'))
    .filter((r) => scope.allowed(r.group_id));
  const count = (list) => list.reduce((m, k) => ((m[k] = (m[k] || 0) + 1), m), {});
  const left = rows.filter((r) => Number(r.archived) && r.left_reason);
  const words = [
    ...rows.filter((r) => r.chose_note).map((r) => ({ kind: 'chose', text: r.chose_note, at: 0 })),
    ...left.filter((r) => r.left_note).map((r) => ({ kind: 'left', reason: r.left_reason, text: r.left_note, at: Number(r.left_at) || 0 })),
    ...rows.filter((r) => r.exit_note).map((r) => ({ kind: 'exit', reason: r.exit_reason, text: r.exit_note, at: Number(r.exit_at) || 0 })),
  ].sort((a, b) => b.at - a.at);
  return {
    answered: rows.filter((r) => r.aim).length,
    aim: count(rows.map((r) => r.aim).filter(Boolean)),
    chose: count(rows.flatMap((r) => (r.chose ? r.chose.split(',') : []))),
    left: count(left.map((r) => r.left_reason)), leftTotal: left.length,
    exit: count(rows.map((r) => r.exit_reason).filter(Boolean)), asked: left.filter((r) => !['moved', 'mistake', 'done'].includes(r.left_reason)).length,
    words: words.slice(0, 60),
  };
}
