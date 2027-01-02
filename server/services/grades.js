// Оценки за урок и за модуль, рекомендации (22.12, SPEC.md §7.35; Кирилл: «оценки за урок высчитывать платформа. Типо если всё сдал,
// то молодец и оценка за модуль. Что бы рекомендации были, что надо повторить или что у ученика проседает»).
// Урок: тест (по первой попытке), самостоятельное и домашнее (оценка проверяющего, у самостоятельного с автопроверкой — по шагам).
// Веса: тест 1, самостоятельное 1, домашнее 2. Модуль — блок программы: среднее оценок его уроков.
// Правило новичка (22.12, server/services/students.js): урок до прихода ученика в группу долгом не бывает — в оценку идёт, только если сдан весь.
import { getDb } from '../db.js';
import * as groups from './groups.js';
import { program, lessonName, onPlatform, freeWeek } from './program.js';
import { loadBank, canon } from '../../engine/lessons.js';
import { partsOf, hasTest, testsOf, stateOf, WORK_SINCE } from './work.js';
import * as deadlines from './deadlines.js';

const DAY = 864e5;
export const DUE_DAYS = 7; // через неделю после урока несданное становится долгом (2): до этого урок «в работе»
export const W = { test: 1, joint: 1, homework: 2 };
export const PART_WORD = { test: 'тест', joint: 'самостоятельное', homework: 'домашнее задание' };

// доля верного (0–1) → 2–5: 90% и выше — 5, от 75% — 4, от 50% — 3, ниже — 2
export const markOf = (share) => (share >= 0.9 ? 5 : share >= 0.75 ? 4 : share >= 0.5 ? 3 : 2);
const round = (x) => Math.floor(x + 0.5); // 4,5 → 5

// parts: { test, joint, homework } — каждая null (у урока такой части нет) или { mark, pending } / { missing: true }.
// due — урок обязателен ученику (проведён на платформе, ученик уже был в группе); overdue — прошла неделя после урока.
// → null (нечего оценивать) или { mark | null, state: done | debt | wait | open, left: [что не сдано], wait: [что ждёт проверки] }
export function lessonGrade(parts, { due = true, overdue = false } = {}) {
  let sum = 0, w = 0;
  const left = [], wait = [];
  for (const [k, x] of Object.entries(parts)) {
    if (!x) continue;
    if (x.pending) wait.push(k);
    if (x.free && !(x.mark > 2)) continue; // ознакомительная неделя: ни несданное, ни двойка в оценку не идут
    if (x.mark !== null && x.mark !== undefined) { sum += W[k] * x.mark; w += W[k]; } else if (!x.pending) left.push(k);
  }
  if (!w && !left.length && !wait.length) return null;
  const waitNoMark = wait.filter((k) => parts[k].mark === null || parts[k].mark === undefined);
  if (left.length && due && overdue) { // долг: несданное — 2 (то, что ждёт проверки, ученику в минус не идёт)
    for (const k of left) { sum += W[k] * 2; w += W[k]; }
    return { mark: round(sum / w), state: 'debt', left, wait };
  }
  if (left.length) return { mark: null, state: 'open', left, wait };
  if (waitNoMark.length) return { mark: null, state: 'wait', left, wait };
  return { mark: round(sum / w), state: 'done', left, wait };
}

// модуль: уроки с оценкой → средняя; «всё сдано» — все обязательные уроки модуля сданы целиком
export function moduleGrade(list) {
  const counted = list.filter((l) => l.grade && l.grade.mark !== null);
  const due = list.filter((l) => l.due && l.grade); // без оценки обязательный урок бывает только в ознакомительную неделю: там сдают по желанию
  return {
    mark: counted.length ? round(counted.reduce((s, l) => s + l.grade.mark, 0) / counted.length) : null,
    counted: counted.length, due: due.length, done: due.filter((l) => l.grade?.state === 'done').length,
    allDone: due.length > 0 && due.every((l) => l.grade?.state === 'done'),
  };
}

// работа ученика по части: последняя сдача и последняя оценка → для lessonGrade
const partOf = (x) => {
  if (!x || !x.current) return { missing: true };
  const mark = x.mark ? Number(x.mark.grade) : null;
  return { id: x.current.id, mark, pending: x.current.status === 'sent', grade: mark, comment: x.mark?.comment || '', at: Number(x.current.created_at), late: !!Number((x.mark || x.current).late) };
};

// Все уроки ученика с оценками и модули. st — ученик (groups: studentView), group — его группа
export async function forStudent(st, group, now = Date.now(), pre = {}) {
  const p = pre.p || await program(group.id, now);
  const [tests, work] = await Promise.all([testsOf(st, group), stateOf([st.id])]);
  const till = pre.till || await deadlines.ofGroup(group, p, now); // сроки домашнего (27.12): до следующего урока группы
  const lessons = [], cur = new Set(p.current.map((l) => l.id));
  for (const b of p.blocks) for (const tid of b.tracks) for (const l of p.tracks.find((t) => t.id === tid).lessons) {
    const id = canon(l.id), parts = partsOf(id), t = tests[id];
    const has = { test: hasTest(id), joint: !!parts.joint, homework: !!parts.homework };
    if (!has.test && !has.joint && !has.homework) continue;
    const w = (k) => work[`${st.id}|${id}|${k}`];
    // урок «его»: проведён на платформе после его прихода (тот же порог «день после урока», что в журнале)
    // и после того, как работы стали сдаваться в LMS (WORK_SINCE): за уроки раньше долгов нет
    const day = l.again || l.date; // again: урок прежней группы новая провела ещё раз, уже при ученике (cabinet.js)
    const due = !!(onPlatform(l) && day >= WORK_SINCE && groups.wasIn(st, day));
    const sent = !!(w('joint') || w('homework'));
    // урок, который группа ещё не проходила (тест впрок с итогового слайда), — не оценка и не «сдайте» (22.12; program.heldLessons)
    const held = !p.set || !!(l.done || l.minutes > 0 || l.lastMeeting) || cur.has(id);
    // сданная работа видна всегда: и после перевода в группу, которая урока ещё не проходила (27.12). own — урок прежней группы (cabinet.js):
    // сдать можно, долгом после перевода он не бывает; прошёл, пока ученик был на заморозке: не его и после перевода (02.01)
    if (!due && !sent && !(l.own && onPlatform(l) && !groups.isAway(st, l.date)) && !(t && held)) continue;
    const ps = {
      test: has.test ? (t ? { mark: markOf(t.first / 100), first: t.first, best: t.best, ok: t.ok, tries: t.tries } : { missing: true }) : null,
      joint: has.joint ? partOf(w('joint')) : null,
      homework: has.homework ? partOf(w('homework')) : null,
    };
    if (freeWeek(id)) for (const x of Object.values(ps)) if (x) x.free = true;
    // несданное становится долгом через неделю, но не раньше срока домашнего (каникулы, перенос)
    // срок пришёлся на заморозку: срока нет; дни заморозки в эту неделю не входят (02.01: пока учёба стояла, росли двойки)
    const end = due && has.homework ? till.get(id) ?? null : null, deadline = groups.isAway(st, end) ? null : end;
    const overdue = !!(day && now - day - groups.awayMs(st, day, now) > DUE_DAYS * DAY && !(deadline > now));
    lessons.push({ lessonId: id, name: lessonName(id), block: b.id, date: l.date || null, due, overdue, deadline, parts: ps, testWrong: t && !t.ok ? t.wrong : [], grade: lessonGrade(ps, { due, overdue }) });
  }
  const modules = p.blocks.map((b) => ({ id: b.id, n: b.n, title: b.title, ...moduleGrade(lessons.filter((l) => l.block === b.id)) })).filter((m) => m.due || m.counted);
  return { lessons, modules };
}

// Рекомендации: что сделать (несданное, тест без всех верных, низкая оценка) и что повторить (навыки с ошибками теста и слабые навыки).
// weak — слабые навыки из server/services/skills.js ([{ title, lesson }]); не больше 6 строк, самое срочное сверху.
// rows — уроки ученика с присутствием (summary.studentLessons): пропущенные подряд идут в порядке изучения, последний опирается на
// прежние (02.01, то же правило в «Заданиях»: web/me/me.js tasksOf)
export function recommend(g, weak = [], rows = []) {
  const out = [], bank = loadBank().byId;
  const recent = [...g.lessons].sort((a, b) => (b.date || 0) - (a.date || 0));
  const missed = new Set(rows.filter((x) => ['absent', 'excused'].includes(x.att?.status) && !x.test?.passed).map((x) => x.lessonId)), gap = (l) => missed.has(l.lessonId);
  const todo = recent.reduce((done, l) => { let k = done.length; if (gap(l)) while (k && gap(done[k - 1])) k--; done.splice(k, 0, l); return done; }, []);
  for (const l of todo) {
    if (!l.grade || !['open', 'debt'].includes(l.grade.state) || out.length >= 3) continue;
    const t = l.parts.test, hw = l.parts.homework;
    const what = l.grade.left.map((k) => PART_WORD[k]);
    if (t && !t.missing && !t.ok && hw && hw.missing) out.push({ kind: 'test', lessonId: l.lessonId, text: `${l.name}: пройдите тест на все верные ответы, откроется домашнее задание`, debt: l.grade.state === 'debt' });
    else out.push({ kind: 'debt', lessonId: l.lessonId, text: `${l.name}: сдайте ${[what.slice(0, -1).join(', '), what.at(-1)].filter(Boolean).join(' и ')}`, debt: l.grade.state === 'debt' });
  }
  for (const l of recent) for (const k of ['homework', 'joint']) {
    const x = l.parts[k];
    if (out.length < 5 && x && x.mark !== null && x.mark !== undefined && x.mark <= 3 && !x.pending) out.push({ kind: 'fix', lessonId: l.lessonId, part: k, text: `${l.name}, ${PART_WORD[k]}: оценка ${x.mark}. ${x.comment ? 'Прочитайте комментарий' : 'Посмотрите разбор'}, исправьте и сдайте снова` });
  }
  // навыки: ошибки в тестах уроков, которые ещё не на все верно, и слабые по всем ответам
  const skills = new Map();
  for (const l of recent) for (const s of l.testWrong || []) {
    const title = bank[l.lessonId]?.skills?.[s] || s, k = title + '|' + l.name;
    if (!skills.has(k)) skills.set(k, { kind: 'skill', lessonId: l.lessonId, text: `Повторите: ${title} (${l.name})` });
  }
  for (const s of weak) { const k = s.title + '|' + s.lesson; if (!skills.has(k)) skills.set(k, { kind: 'skill', text: `Проседает: ${s.title}${s.lesson ? ` (${s.lesson})` : ''}` }); }
  out.push(...[...skills.values()].slice(0, Math.max(0, 6 - out.length)));
  return out.slice(0, 6);
}

// Оценки ученика по его id (карточка у учителя, саппорта и менеджера)
// report — отчёт analytics.studentReport: по нему «Что сделать дальше» то же, что видит ученик
export async function ofStudent(report, now = Date.now()) {
  const sid = String(report.student.id);
  const r0 = await (await getDb()).get('SELECT group_id FROM students WHERE id = ?', [sid]);
  const g = r0 && await groups.find(r0.group_id, { withArchived: true });
  if (!g) return null;
  const st = [...g.students, ...(g.archivedStudents || [])].find((x) => x.id === sid);
  if (!st) return null;
  const r = await forStudent(st, g, now);
  return { ...r, recommend: recommend(r, (report.skills || []).filter((x) => x.level === 'weak').map((x) => ({ title: x.title, lesson: x.lessonName })), report.byLesson) };
}

// Оценки группы: у каждого ученика оценки уроков и модулей (журнал учителя). Программа группы считается один раз
export async function ofGroup(group, now = Date.now()) {
  const p = await program(group.id, now), till = await deadlines.ofGroup(group, p, now);
  const rows = await Promise.all(group.students.map(async (s) => ({ studentId: s.id, name: s.fullName, ...(await forStudent(s, group, now, { p, till })) })));
  return { rows };
}
