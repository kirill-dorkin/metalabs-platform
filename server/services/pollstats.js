// Разбор голосований на уроке (запрос преподавателя 15.11): кто действительно понимает, кто учится, куда нажимал и на чём остановился.
//
// Источники: poll_answers — итог (последний ответ до закрытия; «нет ответа» у присутствующих = -1), poll_events — каждое нажатие
// с временем от начала голосования (с 15.11; у старых голосований путь = один итоговый ответ, время — по нему).
//
// По ученику и вопросу: первый ответ, итоговый, путь («B → A → C»), сколько раз менял, секунд до первого ответа, итог одним словом:
//   sure — понял сразу (первый и итоговый верны, не менял) · fixed — исправился (первый неверный, итоговый верный)
//   changed — верно, но сомневался (первый верный, менял, итоговый верный) · broke — сбился (первый верный, итоговый неверный)
//   wrong — ошибся · none — был на уроке, не ответил
// Повторное голосование (круг 2, после обсуждения с соседом — Peer Instruction) показывает, кто понял после обсуждения.
// Время — подсказка, не оценка: ответил намного быстрее класса и неверно — угадывал; намного медленнее — тема даётся трудно.
// Ученику видны только его ответы и только закрытые голосования (иначе ответ раскрылся бы до разбора).
import { getDb } from '../db.js';
import * as groups from './groups.js';
import { quizSlides } from './pace.js';
import { lessonName } from './program.js';
import { meetingOf } from './attendance.js';

const LETTER = (i) => (Number.isInteger(i) && i >= 0 ? String.fromCharCode(65 + i) : '—');
const median = (a) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const VERDICT = { sure: 'верно сразу', changed: 'верно, но с сомнением', fixed: 'сначала нет, потом верно', broke: 'сначала верно, потом нет', wrong: 'неверно', none: 'нет ответа' }; // видит сам ученик: без рода

function verdict(first, final, correct, changes) {
  if (final === -1 || final === null || final === undefined) return 'none';
  if (correct === null) return null; // у вопроса нет правильного ответа (опрос мнения)
  const f = first === correct, l = final === correct;
  if (l) return f ? (changes ? 'changed' : 'sure') : 'fixed';
  return f ? 'broke' : 'wrong';
}

// Один ученик в одном голосовании: из итога и нажатий
function cellOf(ans, evs, poll) {
  const path = evs.map((e) => Number(e.choice));
  const final = ans ? Number(ans.choice) : null;
  if (!path.length && final !== null && final >= 0) path.push(final); // голосования до 15.11 — путь не записывался
  const first = path.length ? path[0] : final;
  const changes = Math.max(0, path.filter((c, i) => i === 0 || c !== path[i - 1]).length - 1);
  const sec = evs.length ? Math.round(Number(evs[0].ms) / 1000) : ans && final >= 0 ? Math.max(0, Math.round((Number(ans.at) - Number(poll.started_at)) / 1000)) : null;
  const correct = poll.correct === null || poll.correct === undefined ? null : Number(poll.correct);
  return { first, final, path, changes, sec, status: verdict(first, final, correct, changes) };
}

// Разбор одного занятия: вопросы (с текстом) и ученики
export async function meetingReport(meetingId) {
  const db = await getDb();
  const m = await db.get('SELECT * FROM class_meetings WHERE id = ?', [String(meetingId)]);
  if (!m) return null;
  const polls = await db.all('SELECT * FROM polls WHERE meeting_id = ? ORDER BY slide, round', [m.id]);
  if (!polls.length) return { meetingId: m.id, lessonId: m.lesson_id, startedAt: Number(m.started_at), questions: [], students: [] };
  const answers = await db.all('SELECT * FROM poll_answers WHERE meeting_id = ?', [m.id]);
  let events = [];
  try { events = await db.all('SELECT * FROM poll_events WHERE meeting_id = ? ORDER BY at', [m.id]); } catch { events = []; }
  const texts = await quizSlides(m.lesson_id, m.id);
  const group = await groups.find(m.group_id, { withArchived: true });
  const mate = m.joint_group ? await groups.find(m.joint_group, { withArchived: true }) : null; // урок двух групп: имена обеих (27.12)
  const names = new Map([group, mate].flatMap((g) => [...(g?.students || []), ...(g?.archivedStudents || [])]).map((s) => [s.id, [s.lastName, s.firstName].filter(Boolean).join(' ')]));
  for (const r of await db.all('SELECT name_key, full_name FROM attendance WHERE meeting_id = ? AND student_id IS NULL', [m.id])) names.set('n:' + r.name_key, r.full_name);
  const key = (p) => p.slide + ':' + p.round;
  const ids = [...new Set(answers.map((a) => a.student_id).concat(events.map((e) => e.student_id)))];

  const questions = polls.map((p) => {
    const t = texts[Number(p.slide)] || {};
    const cells = ids.map((sid) => {
      const ans = answers.find((a) => a.student_id === sid && Number(a.slide) === Number(p.slide) && Number(a.round) === Number(p.round));
      const evs = events.filter((e) => e.student_id === sid && Number(e.slide) === Number(p.slide) && Number(e.round) === Number(p.round));
      return ans || evs.length ? [sid, cellOf(ans, evs, p)] : null;
    }).filter(Boolean);
    const got = cells.map(([, c]) => c).filter((c) => c.final !== null && c.final >= 0);
    const correct = p.correct === null || p.correct === undefined ? null : Number(p.correct);
    const wrongCount = {};
    for (const c of got) if (correct !== null && c.final !== correct) wrongCount[c.final] = (wrongCount[c.final] || 0) + 1;
    const top = Object.entries(wrongCount).sort((a, b) => b[1] - a[1])[0];
    const choices = [...(t.choices || [])];
    // 02.01 в уроках верный вариант поменяли местами с другим; голоса прежних занятий записаны по старым номерам, поэтому и подписи возвращаем на старые места
    if (!t.warmup && correct !== null && Number.isInteger(t.correct) && t.correct !== correct && choices[correct] !== undefined) [choices[correct], choices[t.correct]] = [choices[t.correct], choices[correct]];
    return {
      key: key(p), slide: Number(p.slide), round: Number(p.round), title: t.title || 'Вопрос', question: t.question || '', choices, correct, explain: t.explain || '', skill: p.skill || t.skill || null, warmup: !!t.warmup,
      startedAt: Number(p.started_at), closed: !!p.closed_at,
      stats: {
        answered: got.length, none: cells.filter(([, c]) => c.status === 'none').length,
        rightFirst: correct === null ? null : got.filter((c) => c.first === correct).length,
        rightFinal: correct === null ? null : got.filter((c) => c.final === correct).length,
        changed: got.filter((c) => c.changes > 0).length,
        medianSec: median(got.map((c) => c.sec).filter((x) => x !== null)),
        topWrong: top ? { choice: Number(top[0]), letter: LETTER(Number(top[0])), text: choices[Number(top[0])] || '', count: top[1] } : null,
      },
      cells: Object.fromEntries(cells),
    };
  });

  const students = ids.map((sid) => {
    const mine = questions.map((q) => ({ q, c: q.cells[sid] })).filter((x) => x.c);
    const scored = mine.filter((x) => x.q.correct !== null && x.c.status !== 'none');
    const r1 = mine.filter((x) => x.q.round === 1);
    // скорость относительно класса: медиана (мои секунды / медиана класса)
    const rel = mine.filter((x) => x.c.sec !== null && x.q.stats.medianSec).map((x) => x.c.sec / x.q.stats.medianSec);
    const speed = rel.length >= 2 ? (median(rel) < 0.6 ? 'fast' : median(rel) > 1.6 ? 'slow' : 'usual') : null;
    const guess = mine.filter((x) => x.c.sec !== null && x.q.stats.medianSec && x.c.sec < x.q.stats.medianSec * 0.4 && ['wrong', 'broke'].includes(x.c.status)).length;
    const count = (st) => mine.filter((x) => x.c.status === st).length;
    return {
      id: sid, name: names.get(sid) || (sid.startsWith('n:') ? sid.slice(2) : 'ученик'),
      asked: r1.length, answered: r1.filter((x) => x.c.status !== 'none').length, none: count('none'),
      right: scored.filter((x) => x.c.final === x.q.correct).length, scored: scored.length,
      rightFirst: scored.filter((x) => x.c.first === x.q.correct).length,
      sure: count('sure'), fixed: count('fixed'), broke: count('broke'), changes: mine.reduce((n, x) => n + x.c.changes, 0),
      speed, guess,
    };
  }).sort((a, b) => (a.scored ? a.right / a.scored : 2) - (b.scored ? b.right / b.scored : 2) || a.name.localeCompare(b.name, 'ru'));
  return { meetingId: m.id, lessonId: m.lesson_id, startedAt: Number(m.started_at), questions, students };
}

// Страница урока: занятия этого урока у группы (свежие сверху)
export async function lessonPolls(lessonId, groupId) {
  const db = await getDb();
  const ms = await db.all('SELECT id FROM class_meetings WHERE lesson_id = ? AND (group_id = ? OR joint_group = ?) ORDER BY started_at DESC LIMIT 5', [lessonId, String(groupId || ''), String(groupId || '')]);
  const out = [];
  for (const m of ms) { const r = await meetingReport(m.id); if (r && r.questions.length) out.push(r); }
  return out;
}

// Страница ученика: по урокам — сколько вопросов, верно, с первого раза, исправился, сбился, не ответил
export async function studentPolls(studentId) {
  const db = await getDb();
  const mids = (await db.all('SELECT DISTINCT meeting_id FROM poll_answers WHERE student_id = ?', [String(studentId)])).map((r) => r.meeting_id);
  const out = [];
  for (const r of await Promise.all(mids.map((id) => meetingReport(id)))) {
    const me = r && r.students.find((s) => s.id === studentId);
    if (!me) continue;
    const items = r.questions.filter((q) => q.cells[studentId]).map((q) => ({ title: q.title, question: q.question, round: q.round, correct: q.correct, letterCorrect: LETTER(q.correct), ...q.cells[studentId], pathText: q.cells[studentId].path.map(LETTER).join(' → ') }));
    out.push({ meetingId: r.meetingId, lessonId: r.lessonId, name: lessonName(r.lessonId), startedAt: r.startedAt, summary: me, items });
  }
  return out.sort((a, b) => b.startedAt - a.startedAt);
}

// Ученик: «Мои ответы» на этом занятии — только закрытые голосования, только свои
export async function myPolls(code, device) {
  const { db, meeting: m, room } = await meetingOf(code);
  const mid = m ? m.id : (await db.get('SELECT id FROM class_meetings WHERE room_code = ? ORDER BY started_at DESC LIMIT 1', [room.code]))?.id;
  if (!mid || !room.group_id) return { items: [] };
  const g = await groups.find(room.group_id, { cached: true });
  let sid = null;
  if (groups.hasRoster(g)) { try { sid = (await groups.identify(g, { device }, null)).id; } catch { sid = null; } }
  if (!sid && device) {
    const r = await db.get('SELECT name_key FROM attendance WHERE meeting_id = ? AND device = ? AND student_id IS NULL AND guest_id IS NULL ORDER BY last_seen DESC LIMIT 1', [mid, String(device).slice(0, 80)]);
    if (r) sid = 'n:' + r.name_key;
  }
  if (!sid) return { items: [] };
  const r = await meetingReport(mid);
  const items = r.questions.filter((q) => q.closed && q.cells[sid]).map((q) => {
    const c = q.cells[sid];
    return { slide: q.slide, round: q.round, title: q.title, question: q.question, choices: q.choices, correct: q.correct, explain: q.explain, path: c.path, final: c.final, first: c.first, changes: c.changes, sec: c.sec, status: c.status, verdict: VERDICT[c.status] || null, classRight: q.stats.rightFinal, classAnswered: q.stats.answered };
  });
  const scored = items.filter((x) => x.correct !== null && x.final >= 0);
  let reportPath = null;
  if (!sid.startsWith('n:')) { try { reportPath = (await (await import('./summary.js')).reportLink(sid)).path; } catch { reportPath = null; } }
  return { items, reportPath, right: scored.filter((x) => x.final === x.correct).length, total: items.filter((x) => x.correct !== null).length };
}
