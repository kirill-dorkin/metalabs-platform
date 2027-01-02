// Аналитика групп для преподавателя: где группа в программе, с каким темпом идёт, когда закончит блок,
// как ходят и как сдают тесты, кому нужно внимание. Всё считается из тех же данных, что журнал и посещаемость.
import * as groups from './groups.js';
import * as program from './program.js';
import * as settings from './settings.js';
import { groupAttendance, LESSON_MIN, isLesson, tally } from './attendance.js';
import { studentsTable } from './students.js';
import { lessons as quizLessons } from './lesson.js';
import { available as practiceOf_ } from './practice.js';
import { partsOf, stateOf, submissionsOf, WORK_SINCE } from './work.js';
import { DUE_DAYS } from './grades.js';
import { canon } from '../../engine/lessons.js';
import * as contacts from './contacts.js';
import { getDb } from '../db.js';
import * as sessions from './sessions.js';
import * as recordings from './recordings.js';

const DAY = 24 * 3600_000;
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
const plural = (n, one, few, many) => (n % 10 === 1 && n % 100 !== 11 ? one : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? few : many);
const DATE = (ms) => new Date(ms).toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', timeZone: process.env.APP_TZ || 'Asia/Bishkek' });

// Урок проведён на платформе (трансляцией, «провели без трансляции» или вместе с прошлым уроком) — по нему ждём тест от учеников.
// Уроки «до платформы» (стартовая точка группы) в долги и проценты тестов не входят.
const onPlatform = (l) => l.done && (l.source === 'meeting' || l.source === 'nobroadcast' || l.source === 'joined');

// pre: уже посчитанные программа, посещаемость и журнал группы ({ p, att, journal }) — чтобы не считать их второй раз за один ответ
export async function groupAnalytics(group, now = Date.now(), pre = {}) {
  const [p, att, journal, cfg, recs] = await Promise.all([pre.p || program.program(group.id, now), pre.att || groupAttendance(group, now), pre.journal || studentsTable(0, group), settings.attendance(), recordings.byGroup(group.id)]);
  const roster = group.students;
  const withTest = new Set(quizLessons().map((l) => l.id));
  const all = p.tracks.flatMap((t) => t.lessons);

  // темп: уроки, проведённые на платформе за последние 4 недели → уроков в неделю. 15.11 («Темп 0,5, закончим к 21 марта»):
  // делили на 4 недели, хотя платформой пользуются несколько дней. Теперь — за то время, что есть данные; данных меньше
  // 2 недель — темп по расписанию группы (пар в неделю), прогноз — по ближайшим парам расписания
  const dates = all.filter((l) => onPlatform(l) && l.date).map((l) => l.date);
  const recent = dates.filter((d) => now - d <= 28 * DAY).length;
  const planned = (group.schedule || []).length || null;
  const since = Math.max(now - 28 * DAY, dates.length ? Math.min(...dates) : now);
  const weeks = (now - since) / (7 * DAY);
  const round1 = (x) => Math.round(x * 10) / 10;
  const basis = weeks >= 2 || !planned ? 'fact' : 'schedule';
  const perWeek = basis === 'schedule' ? planned : recent ? round1(recent / Math.min(4, Math.max(1, weeks))) : 0;
  const block = p.blocks.find((b) => !b.complete) || null;
  const left = block ? block.total - block.done : 0;
  let date = null;
  if (block && basis === 'schedule') date = (await sessions.plan(group, p, now, 366))[left - 1]?.at || null; // с каникулами (26.12), отменами и переносами (27.12)
  else if (block && perWeek > 0) date = now + Math.ceil((left / perWeek) * 7) * DAY;
  const forecast = block ? { block: block.n, title: block.title, left, weeks: date ? Math.ceil((date - now) / (7 * DAY)) : null, date } : null;

  // присутствие по занятиям (последние 12): пришли из ожидаемых (отпросившиеся не ожидаются)
  const meetings = att.meetings.filter((m) => !m.live && m.minutes >= LESSON_MIN).slice(-12).map((m) => { // короткие трансляции — не занятия
    const cells = roster.map((s) => m.cells['s:' + s.id]).filter(Boolean);
    const here = cells.filter((c) => c.status === 'present' || c.status === 'partial').length;
    const excused = cells.filter((c) => c.status === 'excused').length;
    const expected = Math.max(0, cells.length - excused); // кто был в списке группы на момент занятия
    return { id: m.id, date: m.startedAt, lesson: m.lessonId, name: program.lessonName(m.lessonId), here, expected, percent: pct(here, expected), minutes: m.minutes };
  });
  // занятия, где никого не ждали (список группы ещё пустой, пробная трансляция), — в среднее не входят
  const counted = meetings.filter((m) => m.expected > 0);
  const presence = counted.length ? Math.round(counted.reduce((s, m) => s + (m.percent ?? 0), 0) / counted.length) : null;

  // тесты уроков, проведённых на платформе: кто прошёл урок (лучший результат не ниже порога)
  const rows = new Map(journal.rows.filter((r) => r.studentId).map((r) => [r.studentId, r]));
  const testLessons = all.filter((l) => onPlatform(l) && withTest.has(l.id)).sort((a, b) => (a.date || 0) - (b.date || 0));
  // урок — «его», если ученик тогда уже был в группе или тест урока проходил. 15.11: ученикам, вписанным по анкете сегодня,
  // засчитывались долги за уроки до них («нужно внимание — 26», «уроки пройдены — 0%»)
  const his = (st, l) => groups.wasIn(st, l.date); // практика и ДЗ — только так: новичок, сдавший тест старого урока сам, должником не становится (27.12)
  const owes = (st, l) => !!rows.get(st.id)?.cells[l.id] || his(st, l);
  const lessonsStat = testLessons.slice(-12).map((l) => {
    const who = roster.filter((s) => owes(s, l));
    const cells = who.map((s) => rows.get(s.id)?.cells[l.id]).filter(Boolean);
    const passed = cells.filter((c) => c.passed).length;
    return { id: l.id, name: program.lessonName(l.id), title: l.title, tried: cells.length, passed, total: who.length, percent: pct(passed, who.length), avg: cells.length ? Math.round(cells.reduce((s, c) => s + c.best, 0) / cells.length) : null };
  });
  const due = testLessons.reduce((n, l) => n + roster.filter((st) => owes(st, l)).length, 0);
  const passRate = due ? pct(testLessons.reduce((n, l) => n + roster.filter((st) => owes(st, l) && rows.get(st.id)?.cells[l.id]?.passed).length, 0), due) : null;
  const weak = lessonsStat.filter((l) => l.total).sort((a, b) => a.percent - b.percent).slice(0, 3).filter((l) => l.percent < 80);

  // кому нужно внимание (19.11, Кирилл: «не объясняет, в чём проблема у каждого»): пропуски подряд, низкое присутствие,
  // тесты уроков (не начат / низкий балл), практика без единой попытки, анкета. Слова — без рода («пропущено», «не пройден»):
  // в группах и девочки, и мальчики. Заметка преподавателя и «не беспокоить до» — из students (care_*): отложенные — отдельно
  const pracLessons = all.filter((l) => onPlatform(l) && !program.freeWeek(l.id) && Object.keys(practiceOf_(l.id)).length).sort((a, b) => (a.date || 0) - (b.date || 0)).slice(-6);
  const tried = new Set();
  if (pracLessons.length && roster.length) {
    const db = await getDb();
    const rows2 = await db.all(`SELECT DISTINCT student_id, lesson_id FROM practice_attempts WHERE student_id IN (${roster.map(() => '?').join(', ')})`, roster.map((x) => x.id)).catch(() => []);
    for (const r of rows2) tried.add(r.student_id + '|' + canon(r.lesson_id));
    // сдал архивом или файлами — тоже практика, а не только кнопка «Проверить» (27.12)
    for (const k of Object.keys(await stateOf(roster.map((x) => x.id)))) tried.add(k.split('|').slice(0, 2).join('|'));
  }
  // домашнее задание (22.12, SPEC.md §7.35; Кирилл: «кто требует внимания. Типо не ходят или не сдают дз»): уроки на платформе после
  // начала сдачи в LMS, у которых есть ДЗ и прошла неделя (grades.DUE_DAYS), — без единой сдачи
  const hwLessons = all.filter((l) => onPlatform(l) && l.date && l.date >= WORK_SINCE && now - l.date > DUE_DAYS * DAY && partsOf(l.id).homework && !program.freeWeek(l.id)).sort((a, b) => a.date - b.date);
  const work = hwLessons.length && roster.length ? await stateOf(roster.map((x) => x.id)) : {};
  const contactOf = roster.length ? await contacts.latest(roster.map((x) => x.id), now) : {};
  const anketaUsed = roster.some((x) => x.enrolledAt);
  const attention = [], snoozed = [], watch = [];
  for (const s of roster) {
    const a = att.perStudent['s:' + s.id];
    const reasons = [];
    let level = 0;
    if (a?.streak >= 2) { reasons.push(`пропущено ${a.streak} ${plural(a.streak, 'занятие', 'занятия', 'занятий')} подряд`); level += a.streak; }
    if (a && a.percent !== null && a.percent < cfg.presentPercent) { reasons.push(`присутствие ${a.percent}%`); level += 2; }
    const debt = testLessons.filter((l) => !program.freeWeek(l.id) && owes(s, l) && !rows.get(s.id)?.cells[l.id]?.passed);
    if (debt.length >= 2) {
      const one = (l) => { const c = rows.get(s.id)?.cells[l.id]; return program.lessonName(l.id) + (c ? ` — ${c.best}%` : ' — не начат'); };
      reasons.push(`не пройдены тесты ${debt.length} ${plural(debt.length, 'урока', 'уроков', 'уроков')}: ${debt.slice(-3).map(one).join(', ')}${debt.length > 3 ? '…' : ''} (нужно от ${cfg.passPercent}%)`);
      level += debt.length;
    }
    const noPrac = pracLessons.filter((l) => his(s, l) && !tried.has(s.id + '|' + canon(l.id)));
    if (noPrac.length >= 2) { reasons.push(`не сдана практика ${noPrac.length} ${plural(noPrac.length, 'урока', 'уроков', 'уроков')}: ${noPrac.slice(-3).map((l) => program.lessonName(l.id)).join(', ')}`); level += 1; }
    const noHw = hwLessons.filter((l) => his(s, l) && !work[`${s.id}|${l.id}|homework`]);
    if (noHw.length >= 2) { reasons.push(`не сдано домашнее задание ${noHw.length} ${plural(noHw.length, 'урока', 'уроков', 'уроков')}: ${noHw.slice(-3).map((l) => program.lessonName(l.id)).join(', ')}`); level += noHw.length; }
    if (!reasons.length) continue;
    // 20.11 (Кирилл: «Нужно внимание: 34 из 35» — сигнал перестал что-то значить; «усталость от тревог»): в список — только
    // серьёзное: пропуски подряд, присутствие ниже 60% или две разные проблемы сразу (ранние сигналы отсева — посещаемость
    // и неуспеваемость вместе: Balfanz и др., 2007). Одна слабая причина — только в карточке ученика («на заметке»)
    // 21.11: «две проблемы» — посещаемость и учёба вместе; тесты и практика — обе учёба (было: тесты + практика = «серьёзно» у всех без ДЗ)
    const attendProblem = !!(a && a.percent !== null && a.percent < cfg.presentPercent);
    const studyProblem = debt.length >= 2 || noPrac.length >= 2 || noHw.length >= 2;
    // ДЗ не сдано за 2 урока и больше — само по себе повод (Кирилл 22.12: «не ходят или не сдают дз»)
    const serious = a?.streak >= 2 || (a && a.percent !== null && a.percent < 60) || (attendProblem && studyProblem) || noHw.length >= 2;
    // анкета — только дополнением (сама по себе не повод): без неё нет номеров для WhatsApp
    if (anketaUsed && !s.enrolledAt) reasons.push('анкета не заполнена — номеров WhatsApp нет');
    const item = {
      studentId: s.id, name: s.fullName, mode: s.mode, reasons, level, debt: debt.map((l) => l.id),
      phone: s.phone || '', parentPhone: s.parentPhone || '', parentName: s.parentName || '',
      note: s.careNote || '', until: s.careUntil || 0, noteAt: s.careAt || 0,
      contact: contactOf[s.id] || null, // «связался»: кто и когда (server/services/contacts.js), чтобы второй не звонил о том же
    };
    item.texts = careTexts(s, reasons.filter((x) => !x.startsWith('анкета')));
    if (!serious) { watch.push(item); continue; }
    (item.until > now ? snoozed : attention).push(item);
  }
  attention.sort((a, b) => b.level - a.level || a.name.localeCompare(b.name, 'ru'));
  snoozed.sort((a, b) => a.until - b.until);

  const lm = att.meetings.findLast(isLesson) || att.meetings.at(-1) || null; // открыл следующий урок на две минуты — последнее занятие всё ещё прошедшее (27.12)
  const lastMeeting = lm ? lm.startedAt : null;
  // последнее занятие (идёт или прошло) — для «Посещаемость» в один клик с главной и страницы группы
  // minutes — короткая трансляция (проверка) не урок; here / expected — «были 21 из 24» в «Парах сегодня» (21.11)
  const lmStat = lm ? meetings.find((x) => x.id === lm.id) : null;
  const last = lm ? { id: lm.id, lessonId: lm.lessonId, name: program.lessonName(lm.lessonId), title: program.lessonTitle(lm.lessonId), startedAt: lm.startedAt, endedAt: lm.endedAt, live: lm.live, minutes: lm.minutes, here: lmStat ? lmStat.here : null, expected: lmStat ? lmStat.expected : null } : null;
  return {
    group: { id: group.id, title: group.title, count: roster.length, online: roster.filter((s) => s.mode === 'online').length },
    program: p, recordings: recs, sessions: await sessions.plan(group, p, now), pace: { perWeek, recent, basis, planned, weeks: round1(weeks) }, forecast,
    attendance: { presence, meetings, lastMeeting, last, threshold: cfg.presentPercent },
    tests: { passRate, lessons: lessonsStat, weak, passPercent: cfg.passPercent },
    attention, snoozed, watch,
  };
}

// Готовые сообщения в WhatsApp под причины ученика (преподаватель правит перед отправкой): ученику — на «вы», по имени;
// родителю — с фамилией и именем. Без рода и без оценок «плохо учится»: что видно по платформе и вопрос «всё ли в порядке»
export function careTexts(s, reasons) {
  const list = reasons.join('; ');
  return {
    student: `${groups.callName(s.fullName) || s.firstName}, здравствуйте! Это MetaLabs. По платформе вижу: ${list}. Всё в порядке? Если что-то мешает — напишите, вместе решим, как догнать.`,
    parent: `Здравствуйте${s.parentName ? ', ' + s.parentName : ''}! Это MetaLabs, пишу про учёбу: ${[s.lastName, s.firstName].filter(Boolean).join(' ')}. По платформе: ${list}. Подскажите, всё ли в порядке? Если что-то мешает — напишите, вместе решим, как догнать.`,
  };
}

// Все группы на одном экране: где каждая, как идёт, сколько требуют внимания
// programs: { группа: программа }, если уже посчитаны (страница «Сегодня» считает их, чтобы заранее создать ссылки уроков)
export async function overview(now = Date.now(), programs = {}) {
  const list = (await groups.list()).filter((g) => !g.planned); // запланированная (25.12) — до старта не на доске учителя
  // 22.11 скорость: группы — параллельно (на Postgres каждый запрос — круг до базы; по очереди они складывались)
  return Promise.all(list.map(async (g) => {
    const a = await groupAnalytics(g, now, { p: programs[g.id] });
    const m = a.attendance.last;
    // занятия на 2 недели и поправки расписания (docs/TZ.md 3.2): «Сегодня» убирает отменённые пары, переносит перенесённые
    const [sess, changes] = await Promise.all([sessions.plan(g, a.program, now), sessions.changesWithHolidays(g, now)]);
    return {
      id: g.id, title: g.title, count: a.group.count, online: a.group.online, sessions: sess, changes,
      set: a.program.set, current: a.program.current, done: a.program.done, total: a.program.total,
      // последний пройденный урок по каждому направлению — к нему относятся сегодняшние тесты группы
      last: a.program.tracks.filter((t) => t.last && t.status !== 'locked').map((t) => t.last.id),
      tracks: a.program.tracks.map((t) => ({ id: t.id, short: t.short, name: t.name, color: t.color, done: t.done, total: t.total, status: t.status })),
      blocks: a.program.blocks, pace: a.pace, forecast: a.forecast,
      presence: a.attendance.presence, passRate: a.tests.passRate, attention: a.attention.length, lastMeeting: a.attendance.lastMeeting, meeting: m, schedule: g.schedule,
    };
  }));
}

// Урок глазами каждой группы — для страницы урока: кому он следующий, у кого пройден, кому рано
export async function lessonForGroups(lessonId, now = Date.now()) {
  const list = await groups.list();
  const out = [];
  for (const g of list) {
    const p = await program.program(g.id, now);
    const s = program.lessonStatus(p, g, lessonId, now);
    const t = p.tracks.flatMap((x) => x.lessons).find((l) => l.id === lessonId);
    out.push({ id: g.id, title: g.title, count: g.students.length, ...s, current: p.current, date: t?.date || null, dateText: t?.date ? DATE(t.date) : null });
  }
  return out;
}

// Страница ученика: присутствие по каждому занятию (с объяснением), уроки и тесты, итоговые, на что обратить внимание
export async function studentReport(studentId, now = Date.now()) {
  const db = await (await import('../db.js')).getDb();
  const r = await db.get('SELECT id, group_id FROM students WHERE id = ?', [String(studentId)]);
  if (!r) throw Object.assign(new Error('Ученик не найден'), { status: 404 });
  const group = await groups.get(r.group_id, { withArchived: true, withDevices: true });
  const st = [...group.students, ...(group.archivedStudents || [])].find((x) => x.id === r.id);
  // ушёл или заморожен: его занятия и тесты до ухода остаются в карточке (27.12: она пустела). После ухода — как заморозка, не прогул
  let whole = group;
  if (st.archived) {
    const gone = Object.defineProperty({ ...st }, 'away', { value: [...((await (await import('./history.js')).awayOf(db, [st.id])).get(st.id) || []), [st.leftAt || 0, Infinity]] });
    whole = Object.defineProperties({ ...group, students: [...group.students, gone] }, { movedOut: { value: group.movedOut }, sharedKeys: { value: group.sharedKeys } });
  }
  const [att, journal] = await Promise.all([groupAttendance(whole, now), studentsTable(0, whole)]);
  const a = await groupAnalytics(group, now, { att, journal });
  const key = 's:' + st.id;
  // занятия прежних групп ученика (объединение групп): тогда он был в другой группе
  let before = [];
  try {
    const moves = await db.all('SELECT * FROM student_moves WHERE student_id = ? ORDER BY at', [st.id]);
    for (const mv of moves) {
      const g0 = await groups.get(mv.from_group, { withArchived: true }).catch(() => null);
      if (!g0) continue;
      const a0 = await groupAttendance(g0, now);
      before = before.concat(a0.meetings.filter((m) => m.startedAt >= Number(mv.from_since) - 60_000 && m.startedAt < Number(mv.at) && m.cells[key])
        .map((m) => ({ id: m.id, lessonId: m.lessonId, name: program.lessonName(m.lessonId), startedAt: m.startedAt, endedAt: m.endedAt, endReason: m.endReason, scheduledAt: m.scheduledAt, live: m.live, minutes: m.minutes, cell: m.cells[key], groupTitle: g0.title })));
    }
  } catch { before = []; }
  before = before.filter((x, i, a) => a.findIndex((y) => y.id === x.id) === i && !att.meetings.some((m) => m.id === x.id && m.cells[key])); // перевели туда и обратно
  const meetings = att.meetings.filter((m) => !before.some((x) => x.id === m.id)).map((m) => ({ id: m.id, lessonId: m.lessonId, name: program.lessonName(m.lessonId), startedAt: m.startedAt, endedAt: m.endedAt, endReason: m.endReason, scheduledAt: m.scheduledAt, live: m.live, minutes: m.minutes, cell: m.cells[key] || null }))
    .concat(before)
    .concat((att.nodata || []).map((x) => ({ id: x.id, nodata: true, startedAt: x.startedAt })))
    .sort((x, y) => y.startedAt - x.startedAt);
  const row = journal.rows.find((x) => x.key === key) || { cells: {}, passed: 0, lessons: 0, avg: null };
  const lessons = journal.columns.filter((c) => !row.due || row.due.includes(c.id)) // уроки до прихода в группу — не его (22.12)
    .map((c) => ({ id: c.id, title: c.exam ? c.title : program.lessonName(c.id), exam: !!c.exam, cell: row.cells[c.id] || null }));
  // процент и пропуски — по всем занятиям, что ниже в карточке, вместе с прежними группами (27.12)
  const mine = meetings.filter((m) => m.cell && !m.live && isLesson(m)).map((m) => m.cell).reverse();
  const per = mine.length ? tally(mine) : null;
  const out = {
    student: { id: st.id, fullName: st.fullName, mode: st.mode, archived: st.archived, devices: st.devices || 0, phone: st.phone || '', parentPhone: st.parentPhone || '',
      aim: st.aim, chose: st.chose, choseNote: st.choseNote, leftReason: st.leftReason, leftNote: st.leftNote, leftAt: st.leftAt, exitReason: st.exitReason, exitNote: st.exitNote, exitAt: st.exitAt },
    group: { id: group.id, title: group.title },
    attendance: { summary: per, meetings },
    lessons, passed: row.passed, lessonsTotal: row.lessons, avg: row.avg, passPercent: journal.passPercent,
    attention: ([...a.attention, ...a.snoozed, ...a.watch].find((x) => x.studentId === st.id) || { reasons: [] }).reasons,
    skills: await (await import('./skills.js')).studentSkills(st.id, now),
    practice: await practiceOf(db, st.id),
    sent: await sentOf(st.id), // сданные работы, в том числе без автопроверки: { joint: [уроки], homework: [уроки] }
    polls: await (await import('./pollstats.js')).studentPolls(st.id).catch(() => []),
    gitsim: await (await import('./gitsim.js')).ofStudent(db, st.id).catch(() => []), // тренажёр Git (29.11)
    app: await (await import('./battles.js')).ofStudent(db, st.id).catch(() => null), // приложение: батлы, «Скорость кода» (30.11)
  };
  out.byLesson = await (await import('./summary.js')).studentLessons(out); // сводка «ученик на уроке» по всем урокам
  return out;
}

async function sentOf(studentId) {
  const out = { joint: [], homework: [] };
  for (const x of await submissionsOf(studentId)) if (!out[x.part].includes(x.lessonId)) out[x.part].push(x.lessonId);
  return out;
}
// Автопроверка практики (модуль 12): по уроку и части — последняя попытка, лучший результат, число попыток
async function practiceOf(db, studentId) {
  let rows = [];
  try { rows = await db.all('SELECT lesson_id, part, done, total, first_bad, at FROM practice_attempts WHERE student_id = ? ORDER BY at', [studentId]); } catch { return []; }
  // сданные архивом или файлами: их проверила та же автопроверка (27.12: они не считались, и отлично сданное стояло «не сдано»)
  for (const x of await submissionsOf(studentId)) if (x.auto) rows.push({ lesson_id: x.lessonId, part: x.part, done: x.auto.done, total: x.auto.total, first_bad: null, at: x.at });
  rows.sort((a, b) => Number(a.at) - Number(b.at));
  const by = new Map();
  for (const r of rows) {
    const k = r.lesson_id;
    const l = by.get(k) || { lesson: k, name: program.lessonName(k), parts: {}, last: 0 };
    const p = l.parts[r.part] || { tries: 0, best: 0 };
    Object.assign(p, { tries: p.tries + 1, done: Number(r.done), total: Number(r.total), firstBad: r.first_bad === null ? null : Number(r.first_bad), best: Math.max(p.best, Number(r.done)), at: Number(r.at) });
    l.parts[r.part] = p; l.last = Number(r.at);
    by.set(k, l);
  }
  return [...by.values()].sort((a, b) => b.last - a.last);
}
