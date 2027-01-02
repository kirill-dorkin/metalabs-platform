// Итоговые тесты блоков: сессия по 6-значному коду, вход по ФИО, таймер, контроль ухода со вкладки,
// ручная оценка учителя. Вопросы и проверка — движок (engine/exam.js) с банком блока сессии.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError, parseJson as parse } from '../http.js';
import { buildLayout, sampleLayout, gradeAttempt, prepareAttempt, publicItem, pointsOf, gradeFor, bankStats, uniqueChoices, matchPairs } from '../../engine/exam.js';
import { EXAMS, examBank, DEFAULT_EXAM } from '../../engine/banks/index.js';
import { runSandboxAsync } from '../../engine/sandbox/index.js';
import * as groups from './groups.js';
import * as scope from '../scope.js';
import { nameError, rosterErrors, titleError, durationError, pointsError } from '../../web/app/validate.js';

export const GRACE_MS = 20_000; // запас на сеть: последние ответы, отправленные до дедлайна, ещё принимаются
const MAX_EVENTS = 400;

const now = () => Date.now();
const id = (n = 16) => crypto.randomBytes(n).toString('base64url');

// Банк попытки: записан в раскладке; у попыток, перенесённых из ml-program, — блок 1
export const bankOf = (a) => examBank(parse(a.layout, {}).bank || DEFAULT_EXAM);
function bankById(blockId) {
  const bank = examBank(blockId);
  if (!bank) throw new HttpError(400, 'Нет такого итогового теста', { field: 'block' });
  return bank;
}
// kit: тестирование курса (server/services/kit-exams.js); needs: сколько уроков каждого направления должно быть пройдено
export const examList = () => EXAMS.map((b) => ({ id: b.id, block: b.block, title: b.title, lessons: b.lessons, tracks: b.tracks, legacy: !!b.legacy, kit: !!b.kit, needs: b.needs || null, stats: bankStats(b),
  // тестирование из тестов уроков (SPEC.md §7.25): сколько вопросов и задач у каждого ученика и из скольких выбирается
  sample: b.sample ? { questions: b.sample.questions, tasks: b.sample.tasks, pool: b.active.length, taskPool: b.practice.length } : null, duration: defaultDuration(b) }));

// ─────────────── ФИО
export function cleanNamePart(s) {
  return String(s || '').replace(/\s+/g, ' ').trim().replace(/(^|[\s-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
}

export function nameKey(...parts) {
  return parts.join(' ').toLowerCase().replace(/ё/g, 'е').replace(/[^\p{L}\s-]/gu, '').replace(/\s+/g, ' ').trim();
}

export function validateName({ lastName, firstName, middleName }) {
  const l = cleanNamePart(lastName), f = cleanNamePart(firstName), m = cleanNamePart(middleName);
  const checks = [['lastName', l, 'фамилию', true], ['firstName', f, 'имя', true], ['middleName', m, 'отчество', false]];
  for (const [field, value, label, required] of checks) {
    const err = nameError(value, { label, required });
    if (err) throw new HttpError(400, err, { field });
  }
  return { lastName: l, firstName: f, middleName: m, fullName: [l, f, m].filter(Boolean).join(' ') };
}

export function parseRoster(text) {
  const lines = Array.isArray(text) ? text : String(text || '').split(/\r?\n/);
  const seen = new Set();
  const out = [];
  for (const raw of lines) {
    const name = String(raw).replace(/^\s*\d+[.)]\s*/, '').replace(/\s+/g, ' ').trim();
    if (!name) continue;
    const pretty = name.split(' ').map(cleanNamePart).join(' ');
    const key = nameKey(pretty);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(pretty);
  }
  return out;
}

// Ищем ученика в списке группы: точное совпадение ФИО, затем — без отчества (если однозначно).
export function matchRoster(roster, attemptKey) {
  const exact = roster.find((r) => nameKey(r) === attemptKey);
  if (exact) return exact;
  const [l, f] = attemptKey.split(' ');
  const short = roster.filter((r) => { const [rl, rf] = nameKey(r).split(' '); return rl === l && rf === f; });
  return short.length === 1 ? short[0] : null;
}

// ─────────────── Тестирования (сессии)
async function uniqueCode(db) {
  for (let i = 0; i < 50; i++) {
    const code = String(crypto.randomInt(100000, 1000000));
    const exists = await db.get('SELECT id FROM exam_sessions WHERE code = ?', [code]);
    if (!exists) return code;
  }
  throw new HttpError(500, 'Не удалось создать код');
}

export function sessionView(s) {
  return {
    id: s.id, title: s.title, code: s.code, status: s.status, durationMin: s.duration_min,
    roster: parse(s.roster, []), createdAt: s.created_at, closedAt: s.closed_at, openUntil: s.open_until ? Number(s.open_until) : null,
    reviewOpen: !!s.review_open, reviewAnswers: s.review_answers === undefined || s.review_answers === null ? true : !!s.review_answers,
    block: s.block || DEFAULT_EXAM, blockTitle: examBank(s.block || DEFAULT_EXAM)?.title || '', variants: !!s.variants, groupId: s.group_id || null,
  };
}

function checkSessionFields({ title, durationMin, roster }) {
  if (title !== undefined) { const e = titleError(title); if (e) throw new HttpError(400, e, { field: 'title' }); }
  if (durationMin !== undefined) { const e = durationError(durationMin); if (e) throw new HttpError(400, e, { field: 'durationMin' }); }
  if (roster !== undefined) {
    const bad = rosterErrors(roster);
    if (bad.length) throw new HttpError(400, `Проверьте список группы: ${bad.slice(0, 3).map((b) => `строка ${b.n} — ${b.error}`).join('; ')}${bad.length > 3 ? ` и ещё ${bad.length - 3}` : ''}.`, { field: 'roster', lines: bad });
  }
}

// Время теста по умолчанию — сколько занимает банк блока (кратно 5 минутам)
// у тестирования курса время задано окном урока (bank.duration: 80 минут); у полного теста раздела считается по заданиям
export const defaultDuration = (bank) => bank.duration || Math.min(240, Math.max(10, Math.ceil(bankStats(bank).minutes / 5) * 5));
const TZ = () => process.env.APP_TZ || 'Asia/Bishkek';
const DATE = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: TZ() });
const DAY = 86_400_000;
const dayOf = (ms) => new Date(ms).toLocaleDateString('en-CA', { timeZone: TZ() }); // 2026-11-20 по местному времени
const tzOffset = (ms) => Date.parse(new Date(ms).toLocaleString('sv-SE', { timeZone: TZ() }).replace(' ', 'T') + 'Z') - Math.floor(ms / 1000) * 1000;
// Сколько дней на тест после урока (20.11, Кирилл: «2 дня хватит»): вход открыт до конца дня через 2 дня — создан в пт, до вс 23:59
export const OPEN_DAYS = 2;
export function openUntilFrom(ms, days = OPEN_DAYS) {
  const off = tzOffset(ms);
  return Math.floor((ms + off) / DAY) * DAY + (days + 1) * DAY - 1000 - off; // 23:59:59 местного дня
}
// «Сдал позже»: начал не в день, когда тест открыли на уроке
export const lateOf = (startedAt, sessionCreated) => (startedAt && sessionCreated && dayOf(startedAt) !== dayOf(sessionCreated) ? startedAt : null);
// Вход сам закрывается, когда вышло время (ленивый «будильник», как expireDue). Начатые попытки идут до конца своего таймера.
export async function closeDue() {
  const db = await getDb();
  // список группы закрепляется нынешний, а не тот, что был в день создания (27.12)
  for (const s of await db.all("SELECT * FROM exam_sessions WHERE status = 'open' AND open_until IS NOT NULL AND open_until < ?", [now()])) {
    await db.run("UPDATE exam_sessions SET status = 'closed', closed_at = open_until, roster = ?, roster_frozen = ? WHERE id = ? AND status = 'open'", [(await liveRoster(s)).roster, s.group_id ? 1 : Number(s.roster_frozen) || 0, s.id]);
  }
}

// groupId — тестирование группы: название, список учеников и время подставляются сами (достаточно группы и блока);
// результат попадёт в журнал группы, список учеников обновляется вместе с группой, пока тестирование открыто
export async function createSession({ title, durationMin, roster, block = 'html', variants = false, groupId = '' }) {
  const db = await getDb();
  const group = groupId ? await groups.get(groupId) : null;
  const bank = bankById(block);
  // старый общий тест (b1 «Вёрстка и Git») — только для уже сданных попыток; новые — html и git
  if (bank.legacy) throw new HttpError(400, `Тест «${bank.title}» заменён отдельными тестами — выберите другой`, { field: 'block' });
  if (group && !String(title || '').trim()) title = `${group.title} · ${bank.title} · ${DATE(now())}`;
  const explicit = roster !== undefined && roster !== null && !!String(roster).trim(); // список вручную у тестирования группы — закреплён
  if (group && (roster === undefined || roster === null || !String(roster).trim())) roster = group.roster.join('\n');
  if (durationMin === undefined || durationMin === null || durationMin === '') durationMin = defaultDuration(bank);
  roster ??= '';
  const t = String(title || '').trim();
  // список из группы — уже её ученики (бывают записанные до 16.11 латиницей или одним словом): правила ввода — только для списка вручную.
  // 24.11: иначе один такой ученик ронял создание любого теста группы (400)
  checkSessionFields({ title: t, durationMin, roster: group && !explicit ? undefined : roster });
  const d = Number(durationMin);
  const v = variants === true || variants === 'on' || variants === '1' || variants === 1 ? 1 : 0;
  const row = { id: id(9), title: t, code: await uniqueCode(db), status: 'open', duration_min: d, roster: JSON.stringify(parseRoster(roster)), created_at: now(), block: bank.id, variants: v, group_id: group?.id ?? null, open_until: openUntilFrom(now()) };
  await db.run('INSERT INTO exam_sessions (id, title, code, status, duration_min, roster, created_at, block, variants, group_id, roster_frozen, open_until) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [row.id, row.title, row.code, row.status, row.duration_min, row.roster, row.created_at, row.block, row.variants, row.group_id, group && explicit ? 1 : 0, row.open_until]);
  return sessionView(row);
}

// Список учеников тестирования группы — один источник: пока тестирование не закрыто, он берётся из группы;
// при закрытии закрепляется (roster_frozen), чтобы отчёт не менялся от правок группы задним числом
async function liveRoster(s) {
  if (!s || !s.group_id || Number(s.roster_frozen)) return s;
  const g = await scope.run({ groupIds: null }, () => groups.find(s.group_id, { cached: true }));
  if (!g) return s;
  // группы учатся вместе и пишут вместе: в списке обе, если второй группе не открыли свой такой же тест (27.12)
  const mate = g.jointWith && !(await (await getDb()).get('SELECT id FROM exam_sessions WHERE group_id = ? AND block = ?', [g.jointWith, s.block])) ? await scope.run({ groupIds: null }, () => groups.find(g.jointWith, { cached: true })) : null;
  return { ...s, roster: JSON.stringify([...g.roster, ...(mate && !mate.archived ? mate.roster : [])]) };
}

export async function getSession(sessionId) {
  const db = await getDb();
  const s = await db.get('SELECT * FROM exam_sessions WHERE id = ?', [sessionId]);
  if (!s) throw new HttpError(404, 'Тестирование не найдено');
  return liveRoster(s);
}

export async function listSessions() {
  await closeDue();
  const db = await getDb();
  const rows = [];
  for (const s of await db.all('SELECT * FROM exam_sessions ORDER BY created_at DESC')) if (!s.group_id || scope.allowed(s.group_id)) rows.push(await liveRoster(s)); // учителю — только свои группы
  const counts = await db.all("SELECT session_id, COUNT(*) AS n, SUM(CASE WHEN status IN ('submitted') THEN 1 ELSE 0 END) AS done, SUM(CASE WHEN status = 'in_progress' THEN 1 ELSE 0 END) AS active FROM exam_attempts GROUP BY session_id");
  const by = Object.fromEntries(counts.map((c) => [c.session_id, c]));
  return rows.map((s) => ({ ...sessionView(s), attempts: Number(by[s.id]?.n || 0), finished: Number(by[s.id]?.done || 0), active: Number(by[s.id]?.active || 0) }));
}

export async function updateSession(sessionId, patch) {
  const db = await getDb();
  const s = await getSession(sessionId);
  if (patch.extendDay && patch.from && Number(patch.from) !== Number(s.open_until)) return sessionView(s); // ответ прошлого «+1 день» потерялся: день уже добавлен
  checkSessionFields({ title: patch.title, durationMin: patch.durationMin, roster: patch.roster });
  const title = patch.title !== undefined ? String(patch.title).trim() : s.title;
  const roster = patch.roster !== undefined ? JSON.stringify(parseRoster(patch.roster)) : s.roster;
  let status = s.status, closedAt = s.closed_at;
  if (patch.status === 'closed' && s.status !== 'closed') { status = 'closed'; closedAt = now(); }
  let openUntil = s.open_until;
  if (patch.status === 'open') { status = 'open'; closedAt = null; if (openUntil) openUntil = Math.max(Number(openUntil), openUntilFrom(now())); }
  // «+1 день»: ещё день на тест тем, кто не успел (и снова открыть, если время вышло)
  if (patch.extendDay) { status = 'open'; closedAt = null; openUntil = Math.max(Number(openUntil) || 0, openUntilFrom(now(), 0)) + DAY; }
  const duration = patch.durationMin !== undefined ? Number(patch.durationMin) : s.duration_min;
  // тестирование группы: закрыто — список закреплён (как был на момент закрытия); открыто — снова живой из группы;
  // список вручную у тестирования группы — тоже закрепляет его
  // другие правки (название, время, разбор) закрепление не снимают (27.12)
  const touched = patch.roster !== undefined || patch.status !== undefined || patch.extendDay;
  const frozen = !s.group_id ? 0 : !touched ? Number(s.roster_frozen) || 0 : patch.roster !== undefined || status === 'closed' ? 1 : 0;
  await db.run('UPDATE exam_sessions SET title = ?, roster = ?, status = ?, closed_at = ?, duration_min = ?, roster_frozen = ?, open_until = ? WHERE id = ?', [title, roster, status, closedAt, duration, frozen, openUntil, sessionId]);
  // Разбор ошибок для учеников: только флаги показа, результаты не меняются
  if (patch.reviewOpen !== undefined) await db.run('UPDATE exam_sessions SET review_open = ? WHERE id = ?', [patch.reviewOpen ? 1 : 0, sessionId]);
  if (patch.reviewAnswers !== undefined) await db.run('UPDATE exam_sessions SET review_answers = ? WHERE id = ?', [patch.reviewAnswers ? 1 : 0, sessionId]);
  if (patch.roster !== undefined) await relinkRoster(sessionId);
  return sessionView(await getSession(sessionId));
}

export async function deleteSession(sessionId) {
  const db = await getDb();
  await getSession(sessionId);
  await db.run('DELETE FROM exam_attempts WHERE session_id = ?', [sessionId]);
  await db.run('DELETE FROM exam_sessions WHERE id = ?', [sessionId]);
}

// После изменения списка группы заново сопоставляем автоматические привязки.
async function relinkRoster(sessionId) {
  const db = await getDb();
  const s = await getSession(sessionId);
  const roster = parse(s.roster, []);
  const attempts = await db.all('SELECT id, name_key, roster_name, events FROM exam_attempts WHERE session_id = ?', [sessionId]);
  for (const a of attempts) {
    const manual = parse(a.events, []).some((e) => e.type === 'teacher-link');
    if (manual && a.roster_name && roster.includes(a.roster_name)) continue;
    const m = matchRoster(roster, a.name_key);
    if (m !== a.roster_name) await db.run('UPDATE exam_attempts SET roster_name = ? WHERE id = ?', [m, a.id]);
  }
}

// ─────────────── Попытки
async function getAttemptByToken(token) {
  const db = await getDb();
  if (!token) throw new HttpError(401, 'Нет доступа. Войдите по коду заново.');
  const a = await db.get('SELECT * FROM exam_attempts WHERE token = ?', [String(token)]);
  if (!a) throw new HttpError(401, 'Сессия не найдена. Войдите по коду заново.');
  return a;
}

export async function getAttempt(attemptId) {
  const db = await getDb();
  const a = await db.get('SELECT * FROM exam_attempts WHERE id = ?', [attemptId]);
  if (!a) throw new HttpError(404, 'Попытка не найдена');
  return a;
}

function pushEvent(a, ev) {
  const events = parse(a.events, []);
  events.push({ t: now(), ...ev });
  return JSON.stringify(events.slice(-MAX_EVENTS));
}

// Ученика перевели в другую группу, а тест он начал в этой: узнаём по его устройству среди тех, кто уже пишет этот тест (27.12)
async function movedStudent(sessionId, device) {
  if (!device) return null;
  const r = await (await getDb()).get('SELECT s.id, s.last_name, s.first_name, s.middle_name, s.full_name FROM student_devices d JOIN exam_attempts a ON a.student_id = d.student_id JOIN students s ON s.id = d.student_id WHERE d.device = ? AND a.session_id = ?', [String(device).slice(0, 80), sessionId]);
  return r ? { id: r.id, lastName: r.last_name, firstName: r.first_name, middleName: r.middle_name, fullName: r.full_name } : null;
}

// ключи попыток, начатых в этом браузере (02.01): ученик вышел и вошёл снова, номер устройства новый, а компьютер тот же
const keysOf = (had) => (Array.isArray(had) ? had.filter((x) => typeof x === 'string' && x).slice(0, 20) : []);

export async function checkCode(code, device, had) {
  const db = await getDb();
  const clean = String(code || '').replace(/\D/g, '');
  if (clean.length !== 6) throw new HttpError(400, 'Код состоит из 6 цифр.', { field: 'code' });
  await closeDue();
  const s = await db.get('SELECT id, title, status, duration_min, group_id, open_until, closed_at, review_open FROM exam_sessions WHERE code = ?', [clean]);
  if (!s) throw new HttpError(404, 'Такого кода нет. Проверьте цифры на экране преподавателя.', { field: 'code' });
  // тестирование группы — ученик подтверждает себя кодом ученика (или устройство уже привязано); список ФИО не показываем
  const g = s.group_id ? await groups.find(s.group_id, { cached: true }) : null;
  let me = null, sid = null;
  if (g && g.students.length && device) { try { const st = await groups.identify(g, { device }, null); me = { name: st.fullName }; sid = st.id; } catch { const m = await movedStudent(s.id, device); me = m ? { name: m.fullName } : null; sid = m?.id; } }
  // вход закрыт для новых, но разбор открыт, или тест у ученика ещё идёт (то же устройство, либо учитель разрешил другое): дальше решает join (02.01)
  const keys = keysOf(had), going = s.status !== 'open' && !!(await db.get(`SELECT id FROM exam_attempts WHERE session_id = ? AND status <> 'submitted' AND (allow_relogin = 1 OR device = ?${keys.map(() => ' OR token = ?').join('')})`, [s.id, String(device || '-').slice(0, 80), ...keys]));
  const back = going || s.status !== 'open' && !!s.review_open;
  // вход ещё открыт, а узнанный ученик уже сдал: join откроет разбор, и страница зовёт туда же (02.01)
  const done = s.status === 'open' && !!s.review_open && !!sid && !!(await db.get("SELECT id FROM exam_attempts WHERE session_id = ? AND student_id = ? AND status = 'submitted'", [s.id, sid]));
  return { title: s.title, open: s.status === 'open', back, review: back && !going || done, // откроется разбор, а не тест (02.01)
    openUntil: s.status === 'open' && s.open_until ? Number(s.open_until) : null, timeUp: s.status !== 'open' && !!s.open_until && Number(s.closed_at) === Number(s.open_until), durationMin: s.duration_min, group: g && !groups.namesAllowed(g) ? groups.publicInfo(g) : null, me };
}

// Тестирование группы: ученик подтверждает себя (устройство привязано или pin — код ученика), ФИО берётся из его записи.
// manual — ученик сам ввёл ФИО (его нет в группе): так можно, но в отчёте он будет «не из списка».
export async function join({ code, lastName, firstName, middleName, device, had, confirm, pin, manual, ip, ua }) {
  const db = await getDb();
  const cleanCode = String(code || '').replace(/\D/g, '');
  if (cleanCode.length !== 6) throw new HttpError(400, 'Код состоит из 6 цифр.', { field: 'code' });
  await closeDue();
  const s = await db.get('SELECT * FROM exam_sessions WHERE code = ?', [cleanCode]);
  if (!s) throw new HttpError(404, 'Неверный код. Проверьте цифры на экране преподавателя.', { field: 'code' });
  const sess = await liveRoster(s);
  s.roster = sess.roster;
  const g = s.group_id ? await groups.find(s.group_id, { cached: true }) : null;
  let student = null;
  if (g && g.students.length && !manual) {
    try { student = await groups.identify(g, { device, pin }, ip); }
    catch (e) { student = await movedStudent(s.id, device); if (!student && (pin || !groups.namesAllowed(g))) throw e; } // переходный режим (анкета ещё не у всех): по ФИО, как «не из списка»
  }
  if (student) ({ lastName, firstName, middleName } = student);
  // ученик узнан: имя из его записи (фамилии может ещё не быть, если в CRM одно имя, 25.12)
  const name = student ? { lastName: lastName || '', firstName, middleName: middleName || '', fullName: student.fullName } : validateName({ lastName, firstName, middleName });
  if (!confirm && !student) throw new HttpError(400, 'Подтвердите, что ФИО введено как в паспорте.', { field: 'confirm' });
  const key = nameKey(name.lastName, name.firstName, name.middleName);
  const dev = String(device || '').slice(0, 80);

  // назвался учеником группы, а не вошёл (27.12): по имени одноклассника тест не начать и чужой разбор не открыть
  const LOGIN = () => new HttpError(409, 'Такой ученик есть в группе: войдите номером телефона и паролем. Забыли пароль: новый даст менеджер.', { field: 'lastName' });
  if (g && manual && matchRoster((await groups.withMate(g)).students.map((x) => x.fullName), key)) throw LOGIN();
  const existing = await db.all('SELECT * FROM exam_attempts WHERE session_id = ? ORDER BY created_at DESC', [s.id]);
  // узнанный ученик: его попытка по записи, а не по имени (дописал фамилию в кабинете; тёзка из второй группы) (27.12)
  const other = (a) => student && a.student_id && a.student_id !== student.id;
  const same = (student && existing.find((a) => a.student_id === student.id)) || existing.find((a) => !other(a) && a.name_key === key)
    || existing.find((a) => { if (other(a)) return false; const [l, f] = a.name_key.split(' '); const [l2, f2] = key.split(' '); return l === l2 && f === f2 && (!a.middle_name || !name.middleName); });
  if (same) {
    if (same.student_id && !student) throw LOGIN();
    if (same.status === 'submitted') {
      if (!s.review_open) throw new HttpError(409, 'Вы уже завершили этот тест. Разбор ошибок станет доступен, когда его откроет преподаватель.');
      // Режим разбора: только просмотр, ответы и результат не меняются
      await db.run('UPDATE exam_attempts SET events = ?, last_seen = ? WHERE id = ?', [pushEvent(same, { type: 'review', ip }), now(), same.id]);
      return { token: same.token, review: true };
    }
    const here = same.device === dev || keysOf(had).includes(same.token);
    if (here || same.allow_relogin) {
      // другое устройство — новый ключ: открытая страница прежнего больше не отправит свои старые ответы поверх новых (27.12)
      const token = here ? same.token : id(24);
      await db.run('UPDATE exam_attempts SET device = ?, token = ?, allow_relogin = 0, events = ?, last_seen = ? WHERE id = ?',
        [dev, token, pushEvent(same, { type: 'relogin', device: dev.slice(0, 8), ip }), now(), same.id]);
      return { token };
    }
    throw new HttpError(409, 'Тест на это ФИО уже открыт на другом устройстве. Попросите преподавателя разрешить повторный вход.');
  }
  if (s.status !== 'open') throw new HttpError(403, s.open_until && Number(s.closed_at) === Number(s.open_until) ? `Время на этот тест вышло (до ${DATE(Number(s.open_until))}, 23:59). Напишите преподавателю.` : 'Вход в это тестирование закрыт преподавателем.');

  const attemptId = id(9);
  const row = {
    id: attemptId, session_id: s.id, token: id(24), device: dev,
    last_name: name.lastName, first_name: name.firstName, middle_name: name.middleName || null,
    full_name: name.fullName, name_key: key, roster_name: matchRoster(parse(s.roster, []), key), student_id: student?.id ?? null,
    status: 'ready', created_at: now(), layout: JSON.stringify(await layoutFor(s, attemptId)),
    answers: '{}', overrides: '{}', events: JSON.stringify([{ t: now(), type: 'join', ip }]), ip: ip || null, ua: String(ua || '').slice(0, 200),
  };
  await db.run(`INSERT INTO exam_attempts (id, session_id, token, device, last_name, first_name, middle_name, full_name, name_key, roster_name, status, created_at, layout, answers, overrides, events, ip, ua, last_seen, student_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  [row.id, row.session_id, row.token, row.device, row.last_name, row.first_name, row.middle_name, row.full_name, row.name_key, row.roster_name, row.status, row.created_at, row.layout, row.answers, row.overrides, row.events, row.ip, row.ua, row.created_at, row.student_id]);
  return { token: row.token };
}

// Раскладка новой попытки. Тестирование из тестов уроков (bank.sample, SPEC.md §7.25): у каждого ученика свой набор, и только
// из уроков, которые его группа прошла (нет группы — из всех уроков тестирования); остальные тесты — как раньше
async function layoutFor(s, attemptId) {
  const bank = bankById(s.block || DEFAULT_EXAM);
  if (!bank.sample) return buildLayout(bank, attemptId, { variants: !!s.variants });
  return sampleLayout(bank, attemptId, { passed: s.group_id ? await passedLessons(s.group_id) : null });
}
// уроки, которые группа прошла (включая второй месяц растянутой группы); группы нет или место в программе не задано — null
export async function passedLessons(groupId) {
  const { program } = await import('./program.js'); // программа группы тянет за собой трансляции: подключаем по месту
  const p = await program(groupId).catch(() => null);
  return p?.set ? new Set(p.tracks.flatMap((t) => t.lessons).filter((l) => l.done).map((l) => l.id)) : null;
}

export async function startAttempt(token) {
  const db = await getDb();
  const a = await getAttemptByToken(token);
  if (a.status !== 'ready') return studentState(token);
  const s = await getSession(a.session_id);
  if (s.open_until && now() > Number(s.open_until)) throw new HttpError(403, `Время на этот тест вышло (до ${DATE(Number(s.open_until))}, 23:59). Напишите преподавателю.`);
  const started = now();
  const deadline = started + s.duration_min * 60_000;
  await db.run("UPDATE exam_attempts SET status = 'in_progress', started_at = ?, deadline_at = ?, events = ?, last_seen = ? WHERE id = ? AND status = 'ready'",
    [started, deadline, pushEvent(a, { type: 'start' }), started, a.id]);
  return studentState(token);
}

// Балл считается по ответам, которые лежат в базе в момент завершения: пока проверяли, ученик мог прислать новые — тогда ещё раз (27.12)
export async function finalize(was, reason) {
  for (let i = 0; i < 5; i++) {
    const a = await getAttempt(was.id);
    if (a.status === 'submitted') return false;
    if (await finalizeOnce(a, reason, i === 4)) return true;
  }
  return false;
}
async function finalizeOnce(a, reason, last) {
  const db = await getDb();
  if (a.status === 'ready') reason = 'not_started';
  await prepareAttempt(bankOf(a), parse(a.layout, { items: [] }), parse(a.answers, {}));
  const result = gradeAttempt(bankOf(a), parse(a.layout, { items: [] }), parse(a.answers, {}), parse(a.overrides, {}));
  const finishedAt = reason === 'timeout' ? Math.max(a.started_at || 0, Math.min(now(), a.deadline_at || now())) : now();
  const r = await db.run("UPDATE exam_attempts SET status = 'submitted', finished_at = ?, finish_reason = ?, result = ?, percent = ?, events = ? WHERE id = ? AND status IN ('in_progress', 'ready')" + (last ? '' : ' AND answers_rev = ?'),
    [finishedAt, reason, JSON.stringify(result), result.percent, pushEvent(a, { type: 'finish', reason }), a.id, ...(last ? [] : [a.answers_rev])]);
  return r.changes > 0;
}

export async function regrade(attemptId) {
  const db = await getDb();
  const a = await getAttempt(attemptId);
  if (a.status !== 'submitted') return;
  await prepareAttempt(bankOf(a), parse(a.layout, { items: [] }), parse(a.answers, {}));
  const result = gradeAttempt(bankOf(a), parse(a.layout, { items: [] }), parse(a.answers, {}), parse(a.overrides, {}));
  await db.run('UPDATE exam_attempts SET result = ?, percent = ? WHERE id = ?', [JSON.stringify(result), result.percent, a.id]);
}

// Завершаем все попытки с истёкшим временем (ленивый «будильник»: вызывается при любом чтении).
export async function expireDue(sessionId) {
  const db = await getDb();
  const sql = sessionId
    ? "SELECT * FROM exam_attempts WHERE status = 'in_progress' AND deadline_at < ? AND session_id = ?"
    : "SELECT * FROM exam_attempts WHERE status = 'in_progress' AND deadline_at < ?";
  const due = await db.all(sql, sessionId ? [now() - GRACE_MS, sessionId] : [now() - GRACE_MS]);
  for (const a of due) await finalize(a, 'timeout');
  return due.length;
}

function answeredCount(answers) {
  return Object.values(answers).filter((v) => !(v === undefined || v === null || v === '' || (Array.isArray(v) && !v.length) || (typeof v === 'object' && !Array.isArray(v) && !Object.keys(v).length))).length;
}

export async function studentState(token) {
  let a = await getAttemptByToken(token);
  if (a.status === 'in_progress' && a.deadline_at < now() - GRACE_MS) {
    await finalize(a, 'timeout');
    a = await getAttemptByToken(token);
  }
  const s = await getSession(a.session_id);
  const bank = bankOf(a);
  const base = {
    code: s.code, status: a.status, fullName: a.full_name, callName: groups.callName(a.full_name), sessionTitle: s.title, durationMin: s.duration_min, block: bank.block, blockTitle: bank.title,
    serverNow: now(), startedAt: a.started_at, deadlineAt: a.deadline_at, finishedAt: a.finished_at, finishReason: a.finish_reason,
    // тестирование из тестов уроков (SPEC.md §7.25): две части — вопросы тестов уроков и задачи на код
    ...(bank.sample ? { parts: SAMPLE_PARTS } : {}),
  };
  const layout = parse(a.layout, { items: [] });
  if (a.status === 'ready') {
    return { ...base, overview: overview(bank, layout) };
  }
  if (a.status === 'submitted') {
    const answers = parse(a.answers, {});
    const out = { ...base, answered: answeredCount(answers), total: layout.items.length, rev: a.answers_rev }; // rev: страница видит, что её ответы новее (27.12)
    if (s.review_open) out.review = buildReview(bank, a, layout, answers, s.review_answers === undefined || s.review_answers === null || !!s.review_answers);
    return out;
  }
  return { ...base, items: layout.items.map((e, i) => publicItem(bank, e, i)), answers: parse(a.answers, {}), rev: a.answers_rev, blurCount: a.blur_count, blurMs: a.blur_ms };
}

// Разбор для ученика: собирается из сохранённого результата, ничего не пересчитывает и не записывает
function buildReview(bank, a, layout, answers, showAnswers) {
  const result = parse(a.result, null);
  if (!result) return null;
  const has = (val, i) => (Array.isArray(val) ? val.includes(i) : val === i);
  const items = layout.items.map((e, i) => {
    const q = bank.itemById[e.id];
    const g = result.items?.[e.id] || { points: 0, max: pointsOf(q), status: 'empty' };
    const it = {
      n: i + 1, id: q.id, type: q.type, level: q.level, topicTitle: bank.topicById[q.topic]?.title, lesson: bank.topicById[q.topic]?.lesson,
      text: q.type === 'code' ? q.title : q.text, code: q.code || null, codeLang: q.codeLang || bank.codeLang || null,
      points: g.points, max: g.max, status: g.status,
      explain: showAnswers ? q.explain || null : null,
    };
    if (q.type === 'single' || q.type === 'multi') {
      it.options = (e.perm || q.options.map((_, k) => k)).map((orig) => ({
        text: q.options[orig], picked: (g.picked || []).includes(orig), correct: showAnswers ? has(q.correct, orig) : null,
      }));
    } else if (q.type === 'code') {
      it.mode = q.mode;
      it.studentCode = typeof answers[e.id] === 'string' ? answers[e.id] : '';
      it.checks = (g.checks || []).map((c) => ({ label: c.label, ok: !!c.ok }));
      it.solution = showAnswers ? bank.solutions[q.id] || null : null;
    } else {
      if (q.type === 'match') it.pairs = matchPairs(q, e, answers[e.id]).map((p) => ({ left: p.left, given: p.given, ok: showAnswers ? p.given === p.right : null, right: showAnswers && p.given !== p.right ? p.right : null }));
      it.given = g.given || '';
      it.expected = showAnswers ? g.expected || '' : null;
    }
    return it;
  });
  const weak = Object.entries(result.bySkill || {}).filter(([k, v]) => bank.skills[k] && v.percent < 60)
    .map(([k, v]) => ({ title: bank.skills[k].title, advice: bank.skills[k].advice, percent: v.percent, lost: Math.round((v.max - v.earned) * 10) / 10 }))
    .sort((x, y) => y.lost - x.lost);
  const topics = Object.entries(result.byTopic || {}).filter(([, v]) => v.max > 0)
    .map(([t, v]) => ({ lesson: bank.topicById[t]?.lesson, title: bank.topicById[t]?.title, percent: v.percent }));
  return { showAnswers, percent: result.percent, total: result.total, max: result.max, grade: gradeFor(result.percent).label, topics, weak, items };
}

const SAMPLE_PARTS = {
  1: { title: 'Вопросы', long: 'Часть 1 · Вопросы по урокам', hint: 'из тестов уроков и тренажёра' },
  4: { title: 'Задачи', long: 'Часть 2 · Задачи на код', hint: 'пишем код сами' },
};
function overview(bank, layout) {
  const parts = {};
  for (const e of layout.items) {
    const q = bank.itemById[e.id];
    parts[q.level] ??= { level: q.level, count: 0, points: 0 };
    parts[q.level].count++;
  }
  return Object.values(parts);
}

function sanitizeAnswers(bank, layout, input) {
  const allowed = new Set(layout.items.map((e) => e.id));
  const out = {};
  for (const [k, v] of Object.entries(input || {})) {
    if (!allowed.has(k)) continue;
    const q = bank.itemById[k];
    if (q.type === 'code') out[k] = String(v ?? '').slice(0, 20000);
    else if (q.type === 'text') out[k] = String(v ?? '').slice(0, 200);
    else if (q.type === 'single') out[k] = v === null || v === '' ? null : Number(v);
    else if (q.type === 'multi' || q.type === 'order') out[k] = Array.isArray(v) ? v.slice(0, 20).map(Number) : [];
    else if (q.type === 'match') out[k] = v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).slice(0, 20).map(([kk, vv]) => [kk, vv === null || vv === '' ? null : Number(vv)])) : {};
  }
  return out;
}

// patch (02.01): страница шлёт только ответы, которых сервер ещё не подтвердил, и они вливаются в сохранённые. Раньше приходил весь набор,
// и старая вкладка стирала ответы новой. rev: счётчик правок этого браузера (не часы телефона), опоздавший запрос ничего не меняет
export async function saveAnswers(token, { answers, rev, patch }, tries = 0) {
  const db = await getDb();
  const a = await getAttemptByToken(token);
  if (a.status === 'submitted') throw new HttpError(409, 'Тест уже завершён. Ответы больше не принимаются.', { finished: true });
  if (a.status !== 'in_progress') throw new HttpError(409, 'Тест ещё не начат.');
  if (now() > a.deadline_at + GRACE_MS) {
    await finalize(a, 'timeout');
    throw new HttpError(409, 'Время вышло. Сохранены ответы, отправленные до окончания времени.', { finished: true });
  }
  const layout = parse(a.layout, { items: [] });
  const clean = sanitizeAnswers(bankOf(a), layout, answers);
  const r = Math.floor(Number(rev) || 0);
  if (r <= a.answers_rev) return { ok: true, rev: a.answers_rev, stale: true, answers: patch ? parse(a.answers, {}) : undefined };
  const next = patch ? { ...parse(a.answers, {}), ...clean } : clean;
  const ch = await db.run(`UPDATE exam_attempts SET answers = ?, answers_rev = ?, last_seen = ? WHERE id = ? AND answers_rev ${patch ? '=' : '<'} ? AND status = 'in_progress'`, [JSON.stringify(next), r, now(), a.id, patch ? a.answers_rev : r]);
  if (!ch.changes && (await getAttempt(a.id)).status === 'submitted') throw new HttpError(409, 'Тест уже завершён. Ответы больше не принимаются.', { finished: true }); // закрыли, пока ответ шёл
  if (!ch.changes && patch) { // между чтением и записью пришёл другой запрос: вливаем уже в его ответы
    if (tries > 4) throw new HttpError(503, 'Сервер занят: ответ сохранится через несколько секунд.');
    return saveAnswers(token, { answers, rev, patch }, tries + 1);
  }
  return { ok: true, rev: r, serverNow: now(), deadlineAt: a.deadline_at };
}

export const RELOAD_GRACE_MS = 10_000; // перезагрузка/переподключение быстрее этого — не уход

// Время вне вкладки меряет сервер: от события «ушёл» (или закрытия страницы) до «вернулся».
function openAway(events) {
  for (let i = events.length - 1; i >= 0; i--) {
    const t = events[i].type;
    if (t === 'back') return null;
    if (t === 'away' || t === 'leave') return events[i];
  }
  return null;
}

export async function logEvent(token, ev) {
  const db = await getDb();
  const a = await getAttemptByToken(token);
  if (a.status !== 'in_progress') return { ok: true, finished: a.status === 'submitted', blurCount: a.blur_count, blurMs: a.blur_ms }; // finished: учитель завершил тест, страница узнаёт об этом сама (02.01)
  const type = String(ev.type || '');
  const events = parse(a.events, []);
  const open = openAway(events);
  let blurCount = a.blur_count;
  let blurMs = a.blur_ms;
  // событие могло ждать связи: ago говорит, как давно оно было, иначе время без связи стало бы временем вне теста (02.01)
  const at = Math.max(open?.t || 0, a.started_at || 0, now() - Math.max(0, Number(ev.ago) || 0));
  if (type === 'away') {
    if (!open || open.type === 'leave') {
      blurCount++;
      await db.run('UPDATE exam_attempts SET blur_count = ?, events = ?, last_seen = ? WHERE id = ?', [blurCount, pushEvent(a, { type: 'away', t: at }), now(), a.id]);
    }
  } else if (type === 'leave') {
    // страница закрывается или перезагружается — решим при возвращении
    if (!open) await db.run('UPDATE exam_attempts SET events = ?, last_seen = ? WHERE id = ?', [pushEvent(a, { type: 'leave' }), now(), a.id]);
  } else if (type === 'back') {
    if (open) {
      const ms = Math.max(0, Math.min(at - open.t, 3 * 3600_000));
      if (open.type === 'leave' && ms < RELOAD_GRACE_MS) {
        await db.run('UPDATE exam_attempts SET events = ?, last_seen = ? WHERE id = ?', [pushEvent(a, { type: 'back', t: at, ms: 0, reload: true }), now(), a.id]);
      } else {
        if (open.type === 'leave') blurCount++;
        blurMs += ms;
        await db.run('UPDATE exam_attempts SET blur_count = ?, blur_ms = ?, events = ?, last_seen = ? WHERE id = ?', [blurCount, blurMs, pushEvent(a, { type: 'back', t: at, ms, closed: open.type === 'leave' || undefined }), now(), a.id]);
      }
    }
  } else if (type === 'paste') {
    const len = Math.min(Number(ev.length) || 0, 100000);
    await db.run('UPDATE exam_attempts SET paste_count = paste_count + 1, events = ?, last_seen = ? WHERE id = ?', [pushEvent(a, { type: 'paste', length: len, q: String(ev.q || '').slice(0, 40) }), now(), a.id]);
  } else if (type === 'ping') {
    // ученик на странице теста, а уход открыт: «закрыл» дошло позже, чем «вернулся». Работу в тесте уходом не считаем (02.01)
    await db.run('UPDATE exam_attempts SET events = ?, last_seen = ? WHERE id = ?', [ev.here && open ? pushEvent(a, { type: 'back', ms: 0, reload: true }) : a.events, now(), a.id]);
  }
  return { ok: true, serverNow: now(), deadlineAt: a.deadline_at, blurCount, blurMs };
}

// «▶ Запустить» в практике JS/TS: вывод консоли, ошибка и страница после запуска — без результатов критериев.
const runHits = new Map();
export async function runCode(token, { itemId, code }) {
  const a = await getAttemptByToken(token);
  if (a.status !== 'in_progress') throw new HttpError(409, 'Тест не идёт — запуск недоступен.', { finished: a.status === 'submitted' });
  const bank = bankOf(a);
  const item = bank.itemById[itemId];
  const inLayout = parse(a.layout, { items: [] }).items.some((e) => e.id === itemId);
  if (!item || !inLayout || item.type !== 'code' || !(item.mode === 'js' || item.mode === 'ts')) throw new HttpError(400, 'Это задание не запускается.');
  const rec = runHits.get(a.id) || { n: 0, at: now() };
  if (now() - rec.at > 60_000) Object.assign(rec, { n: 0, at: now() });
  runHits.set(a.id, rec);
  if (++rec.n > 20) throw new HttpError(429, 'Слишком часто. Подождите минуту.');
  const out = await runSandboxAsync({ key: 'run:' + item.id, lang: item.mode, code: String(code ?? '').slice(0, 20000), page: item.page, fetch: item.fetch, checks: [], snapshot: !!item.page });
  return { logs: out.logs || [], error: /timed out/i.test(out.error || '') ? 'Код выполнялся слишком долго (возможно, бесконечный цикл).' : out.error || null, html: out.html ?? null };
}

export async function finishByStudent(token) {
  const a = await getAttemptByToken(token);
  if (a.status === 'in_progress') await finalize(a, now() > a.deadline_at ? 'timeout' : 'student');
  return studentState(token);
}

// ─────────────── Учитель: управление попытками
export async function attemptsOfSession(sessionId) {
  await closeDue();
  await expireDue(sessionId);
  const db = await getDb();
  return db.all('SELECT * FROM exam_attempts WHERE session_id = ? ORDER BY created_at ASC', [sessionId]);
}

export function attemptSummary(a, s) {
  const answers = parse(a.answers, {});
  const layout = parse(a.layout, { items: [] });
  const result = parse(a.result, null);
  return {
    id: a.id, fullName: a.full_name, rosterName: a.roster_name, status: a.status, finishReason: a.finish_reason,
    createdAt: a.created_at, startedAt: a.started_at, deadlineAt: a.deadline_at, finishedAt: a.finished_at, lastSeen: a.last_seen,
    answered: answeredCount(answers), total: layout.items.length,
    percent: result ? result.percent : null, points: result ? result.total : null, maxPoints: result ? result.max : null,
    blurCount: a.blur_count, blurMs: a.blur_ms, pasteCount: a.paste_count, allowRelogin: !!a.allow_relogin,
    overrides: Object.keys(parse(a.overrides, {})).length,
    late: s ? lateOf(a.started_at, s.createdAt ?? s.created_at) : null,
  };
}

export async function teacherAction(attemptId, action, body = {}) {
  const db = await getDb();
  const a = await getAttempt(attemptId);
  switch (action) {
    case 'allow-relogin':
      await db.run('UPDATE exam_attempts SET allow_relogin = 1, events = ? WHERE id = ?', [pushEvent(a, { type: 'teacher-allow-relogin' }), a.id]);
      break;
    case 'extend': {
      const minutes = Math.max(1, Math.min(120, Math.round(Number(body.minutes) || 10)));
      if (a.status === 'submitted' && a.finish_reason !== 'timeout') throw new HttpError(409, 'Ученик сам завершил тест — продлить нельзя.');
      if (a.status === 'ready') throw new HttpError(409, 'Ученик ещё не начал тест.');
      if (body.from && Number(body.from) !== Number(a.deadline_at)) break; // ответ прошлого нажатия потерялся: время уже добавлено
      const base = Math.max(a.deadline_at, now());
      const deadline = base + minutes * 60_000;
      // Если попытка закрылась по времени — открываем её снова до нового дедлайна.
      await db.run("UPDATE exam_attempts SET deadline_at = ?, status = 'in_progress', finished_at = NULL, finish_reason = NULL, result = NULL, percent = NULL, events = ? WHERE id = ?",
        [deadline, pushEvent(a, { type: 'teacher-extend', minutes }), a.id]);
      break;
    }
    case 'finish':
      if (a.status === 'in_progress' || a.status === 'ready') await finalize(a, 'teacher');
      break;
    case 'link': {
      const s = await getSession(a.session_id);
      const roster = parse(s.roster, []);
      const target = body.rosterName ? String(body.rosterName) : null;
      if (target && !roster.includes(target)) throw new HttpError(400, 'Такого ученика нет в списке группы.');
      await db.run('UPDATE exam_attempts SET roster_name = ?, events = ? WHERE id = ?', [target, pushEvent(a, { type: 'teacher-link', to: target }), a.id]);
      break;
    }
    case 'override': {
      const item = bankOf(a).itemById[body.itemId];
      if (!item) throw new HttpError(400, 'Неизвестное задание');
      const overrides = parse(a.overrides, {});
      if (body.points === null || body.points === '' || body.points === undefined) delete overrides[item.id];
      else {
        const err = pointsError(body.points, pointsOf(item));
        if (err) throw new HttpError(400, err, { field: 'points' });
        const p = Number(String(body.points).replace(',', '.'));
        overrides[item.id] = { points: p, comment: String(body.comment || '').slice(0, 300), at: now() };
      }
      await db.run('UPDATE exam_attempts SET overrides = ?, events = ? WHERE id = ?', [JSON.stringify(overrides), pushEvent(a, { type: 'teacher-override', item: item.id, points: body.points ?? null }), a.id]);
      await regrade(a.id);
      break;
    }
    case 'delete':
      await db.run('DELETE FROM exam_attempts WHERE id = ?', [a.id]);
      return { deleted: true };
    default:
      throw new HttpError(400, 'Неизвестное действие');
  }
  return { ok: true };
}

export async function finishAll(sessionId) {
  const list = await attemptsOfSession(sessionId);
  let n = 0;
  for (const a of list) if (a.status === 'in_progress' || a.status === 'ready') { if (await finalize(a, 'teacher')) n++; }
  return n;
}

// Карточка попытки для учителя: каждое задание с ответом, проверкой и эталоном, навыки, журнал
export async function attemptDetail(attemptId) {
  const a = await getAttempt(attemptId);
  await expireDue(a.session_id);
  const fresh = await getAttempt(a.id);
  const bank = bankOf(fresh);
  const layout = parse(fresh.layout, { items: [] });
  const answers = parse(fresh.answers, {});
  let result = parse(fresh.result, null);
  const live = !result;
  if (!result) { await prepareAttempt(bank, layout, answers); result = gradeAttempt(bank, layout, answers, parse(fresh.overrides, {})); }
  const items = layout.items.map((e, i) => {
    const q = bank.itemById[e.id];
    return { ...publicItem(bank, e, i), answer: answers[e.id] ?? null, grade: result.items[e.id], solution: q.type === 'code' ? bank.solutions[q.id] : null };
  });
  const skills = Object.entries(result.bySkill || {}).filter(([k]) => bank.skills[k]).map(([k, v]) => ({
    id: k, title: bank.skills[k].title, advice: bank.skills[k].advice, topic: bank.skills[k].topic,
    percent: v.percent ?? 0, theory: v.theory, practice: v.practice, lost: Math.round((v.max - v.earned) * 10) / 10,
  }));
  return { attempt: attemptSummary(fresh, await getSession(fresh.session_id)), block: bank.id, live, result: { ...result, items: undefined, bySkill: undefined }, skills, items, events: parse(fresh.events, []).slice(-150) };
}

// Весь банк блока с ответами — чтобы учитель мог проверить тест заранее
export function bankView(blockId) {
  const bank = bankById(blockId);
  const view = (q) => ({
    id: q.id, type: q.type, level: q.level, topic: q.topic, points: pointsOf(q), reserve: !!q.reserve, retired: !!q.retired,
    text: q.text, code: q.code || null, explain: q.explain || null,
    options: q.options || null, correct: q.correct ?? null, accept: q.accept || null, items: q.items || null,
    pairs: q.pairs || null, choices: q.pairs ? uniqueChoices(q) : null,
  });
  return {
    id: bank.id, block: bank.block, title: bank.title, topics: bank.topics, levels: bank.levels, stats: bankStats(bank),
    ...(bank.sample ? { sample: { questions: bank.sample.questions, tasks: bank.sample.tasks } } : {}), // тестирование из тестов уроков: сколько из запаса получает ученик
    questions: bank.questions.map(view),
    practice: bank.practice.map((p) => ({ id: p.id, title: p.title, text: p.text, mode: p.mode, topic: p.topic, minutes: p.minutes, points: pointsOf(p), givenHtml: p.givenHtml || null, page: p.page || null, starter: p.starter, requirements: p.checks.map((c) => ({ label: c.label, topic: c.topic })), solution: bank.solutions[p.id] })),
  };
}

export { parse };

// Список группы изменился — открытые тестирования этой группы получают новый список (кто сдавал — пересопоставляется)
// Список группы изменился — у её незакреплённых тестирований заново сопоставить «кто из списка сдавал»
// (сам список они берут из группы — копий нет)
export async function syncGroupRoster(group) {
  const db = await getDb();
  const rows = await db.all('SELECT id FROM exam_sessions WHERE group_id = ? AND roster_frozen = 0', [group.id]);
  for (const r of rows) await relinkRoster(r.id);
  return rows.length;
}
