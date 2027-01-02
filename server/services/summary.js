// Сводка «ученик на уроке» (запрос преподавателя 15.11): присутствие, голосования, режим «сам», практика и тест после урока — одной строкой,
// с выводом («всё хорошо» / на что обратить внимание). Две стороны:
//   lessonSummary(урок, группа) — страница урока: строка на ученика;
//   studentLessons(ученик) — все уроки ученика: страница ученика в кабинете и личная страница ученика и родителя (/me/?k=…).
// Личная страница — по секретной ссылке (students.report_token): только этот ученик, без кодов, телефонов, адресов и чужих имён.
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import * as recordings from './recordings.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import { lessonMeetings, isLesson, bestCell } from './attendance.js';
import { hasTest, submissionsOf } from './work.js';
import { lessonPolls, studentPolls } from './pollstats.js';
import { studentsTable } from './students.js';
import { passedBefore } from './program.js';
import { canon } from '../../engine/lessons.js';

const TOKEN_RE = /^[A-Za-z0-9_-]{22}$/;
const PARTS = ['joint', 'solo', 'homework'];

// Вывод по строке: что хорошо и на что обратить внимание (мягко, для преподавателя и родителя)
export function signals(r) {
  const out = [];
  const a = r.att;
  if (a && a.status === 'absent') out.push(r.live ? ['ещё нет на уроке', 'mid'] : r.test && r.test.passed ? ['не был, но прошёл урок сам', 'mid'] : ['не был на уроке', 'bad']);
  else if (a && a.status === 'excused') out.push(['отпросился', 'mid']);
  if (a && a.late) out.push([`опоздал на ${a.lateMin} мин`, 'mid']);
  if (a && a.left) out.push(['ушёл раньше', 'mid']);
  const p = r.polls;
  if (p && p.scored) {
    if (p.right / p.scored < 0.5) out.push([`на вопросах урока верно ${p.right} из ${p.scored}`, 'bad']);
    else if (p.fixed) out.push([`исправлялся на вопросах (${p.fixed})`, 'good']);
  }
  if (p && p.none) out.push([`не ответил на ${p.none} ${p.none === 1 ? 'вопрос' : 'вопроса'}`, 'mid']);
  if (p && p.guess) out.push(['похоже, угадывал', 'mid']);
  const pr = r.practice && Object.entries(r.practice).filter(([k, x]) => x && k !== 'solo').map(([, x]) => x); // дополнительное по желанию: недоделанным не бывает (02.01)
  if (pr && pr.length && pr.some((x) => x.total && x.done < x.total)) out.push(['практика не доделана', 'mid']);
  if (r.test) { if (!r.test.passed) out.push([`тест ${r.test.best}% — ниже порога`, 'bad']); }
  else if (a && a.status !== 'absent' && !r.live && hasTest(r.lessonId)) out.push(['тест после урока не проходил', 'mid']);
  if (!out.some(([, t]) => t !== 'good')) out.unshift(['всё хорошо', 'good']);
  return out.map(([text, tone]) => ({ text, tone }));
}

const attOf = (s) => (s ? { status: s.status, place: s.place || null, minutes: s.minutes ?? null, late: !!s.late, lateMin: s.lateMin || 0, left: !!s.left, instead: !!s.instead } : null);
const pollOf = (s) => (s ? { right: s.right, scored: s.scored, rightFirst: s.rightFirst, fixed: s.fixed, broke: s.broke, none: s.none, guess: s.guess } : null);

// ───────── Страница урока: строка на ученика группы
export async function lessonSummary(lessonId, groupId) {
  const id = canon(lessonId);
  const g = await groups.get(groupId, { withArchived: true });
  const db = await getDb();
  const [meetings, pollList, journal] = await Promise.all([lessonMeetings(id, g.id), lessonPolls(id, g.id), studentsTable(0, g)]);
  const m = meetings.find(isLesson) || meetings[0] || null; // показ на пару минут — не занятие (27.12)
  const pr = pollList[0] || null;
  const ids = g.students.map((s) => s.id);
  const q = ids.map(() => '?').join(', ') || "''";
  const selfRows = ids.length ? await db.all(`SELECT student_id, kind, COUNT(*) AS n FROM self_answers WHERE lesson_id = ? AND student_id IN (${q}) GROUP BY student_id, kind`, [id, ...ids]).catch(() => []) : [];
  const prRows = ids.length ? await db.all(`SELECT student_id, part, done, total, at FROM practice_attempts WHERE lesson_id = ? AND student_id IN (${q}) ORDER BY at`, [id, ...ids]).catch(() => []) : [];
  for (const x of await submissionsOf(ids, id)) if (x.auto) prRows.push({ student_id: x.studentId, part: x.part, done: x.auto.done, total: x.auto.total }); // сдано архивом
  const pass = journal.passPercent ?? 70;
  const rows = g.students.map((s) => {
    const self = selfRows.filter((x) => x.student_id === s.id);
    const practice = {};
    for (const r of prRows.filter((x) => x.student_id === s.id)) practice[r.part] = { done: Math.max(practice[r.part]?.done || 0, Number(r.done)), total: Number(r.total), tries: (practice[r.part]?.tries || 0) + 1 }; // лучшая попытка
    const cell = journal.rows.find((x) => x.key === 's:' + s.id)?.cells?.[id];
    const row = {
      id: s.id, lessonId: id, name: s.fullName, mode: s.mode, live: !!(m && m.live),
      att: attOf(bestCell(meetings.map((x) => ({ live: x.live, minutes: x.minutes, cell: x.students.find((y) => y.studentId === s.id) })))),
      polls: pr ? pollOf(pr.students.find((x) => x.id === s.id)) : null,
      self: self.length ? { count: self.reduce((n, x) => n + Number(x.n), 0) } : null,
      practice: Object.keys(practice).length ? practice : null,
      test: cell ? { best: cell.best, tries: cell.tries, passed: cell.best >= pass } : null,
    };
    row.signals = signals(row);
    return row;
  });
  const weight = (r) => r.signals.filter((x) => x.tone === 'bad').length * 2 + r.signals.filter((x) => x.tone === 'mid').length;
  rows.sort((a, b) => weight(b) - weight(a) || a.name.localeCompare(b.name, 'ru'));
  return { meeting: m ? { id: m.id, startedAt: m.startedAt, live: !!m.live } : null, polls: pr ? pr.questions.length : 0, passPercent: pass, rows };
}

// ───────── Все уроки ученика (из отчёта ученика: присутствие, тесты, практика; плюс голосования и «сам»)
export async function studentLessons(report) {
  const db = await getDb();
  const sid = report.student.id;
  const polls = report.polls || (await studentPolls(sid).catch(() => []));
  const self = await db.all('SELECT lesson_id, COUNT(*) AS n FROM self_answers WHERE student_id = ? GROUP BY lesson_id', [sid]).catch(() => []);
  const by = new Map();
  const at = (lessonId) => {
    const k = canon(lessonId);
    if (!by.has(k)) by.set(k, { lessonId: k, name: null, date: 0, att: null, polls: null, self: null, practice: null, test: null, live: false });
    return by.get(k);
  };
  // дата урока: был на нём в прежней группе, она и остаётся; иначе последнее занятие, где у ученика есть отметка; нет отметок, последнее занятие
  // группы. Раньше после перевода стоял день, когда урок вела новая группа, ещё без ученика (02.01)
  const rank = (mt) => (mt.groupTitle && mt.cell?.status !== 'absent' ? 3 : mt.cell ? 2 : 1), best = new Map();
  const held = new Map(); // урок → его занятия
  for (const mt of report.attendance.meetings) {
    if (mt.nodata || !mt.lessonId) continue;
    const r = at(mt.lessonId);
    (held.get(r.lessonId) || held.set(r.lessonId, []).get(r.lessonId)).push(mt);
    const k = rank(mt), was = best.get(r.lessonId) || 0;
    if ((isLesson(mt) || mt.cell && mt.cell.status !== 'absent') && (k > was || k === was && mt.startedAt > r.date)) { best.set(r.lessonId, k); r.date = mt.startedAt; r.name = mt.name; r.live = !!mt.live; }
  }
  for (const [k, list] of held) at(k).att = attOf(bestCell(list));
  for (const l of report.lessons) if (!l.exam && l.cell) { const r = at(l.id); r.name = r.name || l.title; r.test = { best: l.cell.best, tries: l.cell.tries, passed: !!l.cell.passed }; }
  for (const p of report.practice || []) { const r = at(p.lesson); r.name = r.name || p.name; r.practice = Object.fromEntries(PARTS.filter((k) => p.parts[k]).map((k) => [k, { done: p.parts[k].best, total: p.parts[k].total, tries: p.parts[k].tries, best: p.parts[k].best }])); }
  for (const p of polls) { const r = at(p.lessonId); r.name = r.name || p.name; if (!r.polls || p.startedAt >= (r.pollsAt || 0)) { r.polls = pollOf(p.summary); r.pollsAt = p.startedAt; r.pollItems = p.items; } r.date = r.date || p.startedAt; }
  for (const x of self) { const r = at(x.lesson_id); r.self = { count: Number(x.n) }; }
  // урок без трансляции: дата — когда учитель отметил его пройденным. День сдачи работы датой урока не бывает (02.01)
  const undated = [...by.values()].filter((r) => r.name && !r.date);
  if (undated.length) {
    const done = await db.all("SELECT lesson_id, at FROM group_lessons WHERE group_id = ? AND state = 'done' AND source <> 'start'", [report.group.id]);
    for (const r of undated) r.date = Number(done.find((x) => canon(x.lesson_id) === r.lessonId)?.at || 0);
  }
  const rows = [...by.values()].filter((r) => r.name).map((r) => ({ ...r, signals: signals(r) })).sort((a, b) => b.date - a.date);
  return rows;
}

// ───────── Личная ссылка ученика и родителя
export async function reportLink(studentId, { renew = false } = {}) {
  const db = await getDb();
  const r = await db.get('SELECT id, full_name, report_token FROM students WHERE id = ?', [String(studentId)]);
  if (!r) throw new HttpError(404, 'Ученик не найден');
  let token = r.report_token;
  if (!token || renew) {
    token = crypto.randomBytes(16).toString('base64url');
    await db.run('UPDATE students SET report_token = ? WHERE id = ?', [token, r.id]);
    // новая ссылка закрывает все входы ученика в кабинет: знакомые устройства тоже (потерянный телефон не войдёт через «это вы?», docs/UX.md §5ю)
    if (renew) await groups.forgetDevices(r.id);
  }
  return { token, path: '/me/?k=' + token, name: groups.callName(r.full_name) };
}

// Что видит ученик и родитель: только этот ученик; ни кодов, ни телефонов, ни адресов, ни «почему» отметки
// own — пройденное в прежних группах (program.passedBefore): запись урока, на котором ученик был до перевода, остаётся у него
export async function personalReport(token, own = null) {
  if (!TOKEN_RE.test(String(token || ''))) throw new HttpError(404, 'Ссылка не найдена');
  const db = await getDb();
  const r = await db.get('SELECT id FROM students WHERE report_token = ?', [String(token)]);
  if (!r) throw new HttpError(404, 'Ссылка не найдена — попросите у преподавателя новую');
  const { studentReport } = await import('./analytics.js');
  const rep = await studentReport(r.id);
  const rows = await studentLessons(rep);
  // запись урока группы (22.11, docs/TZ.md 3.5): ссылки частей у каждого урока
  const was = own || await passedBefore(r.id);
  if (rep.group?.id) await Promise.all(rows.map(async (x) => { x.recording = await recordings.ofStudent(rep.group.id, was.get(x.lessonId)?.groupId, x.lessonId); }));
  const sum = rep.attendance.summary;
  const scored = rows.reduce((n, x) => n + (x.polls?.scored || 0), 0), right = rows.reduce((n, x) => n + (x.polls?.right || 0), 0);
  return {
    name: rep.student.fullName, group: rep.group.title, mode: rep.student.mode,
    kpi: { attendance: sum && sum.percent !== null ? sum.percent : null, passed: rep.passed, lessons: rep.lessonsTotal, passPercent: rep.passPercent, pollRight: right, pollScored: scored },
    lessons: rows.map((x) => ({
      lessonId: x.lessonId, name: x.name, date: x.date, live: x.live,
      att: x.att ? { status: x.att.status, place: x.att.place, minutes: x.att.minutes, late: x.att.late, lateMin: x.att.lateMin } : null,
      polls: x.polls, self: x.self, practice: x.practice, test: x.test, signals: x.signals, recording: x.recording || [],
      answers: (x.pollItems || []).map((i) => ({ title: i.title, question: i.question, path: i.pathText, status: i.status, correct: i.letterCorrect })),
    })),
    repeat: (rep.skills || []).filter((x) => x.level === 'weak').slice(0, 12).map((x) => ({ title: x.title, lesson: x.lessonName })),
  };
}
