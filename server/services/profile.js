// Профиль группы (SPEC.md, модуль 13; решения — раздел 7.3). Считается из данных по последним 4 урокам группы
// и пересчитывается при каждом показе — не ставится навсегда. Меняет только подсказки (число вопросов разминки,
// совет по практике), не программу и не требования: постоянное деление на «сильных» и «слабых» почти не помогает
// (EEF, setting/streaming), группировка внутри класса — помогает (отсюда пометка «разнородная» и совет про пары).
//   темп        — фактическая длительность урока ÷ план автора (модуль 5; только проведённые уроки)
//   понимание   — доля верных ответов в первой попытке теста урока
//   удержание   — доля верных ответов в голосовании по вопросам прошлых уроков (разминка, модуль 3; «нет ответа» = неверно)
//   практика    — доля шагов практики урока, сделанных к концу дня урока (модуль 12), среди пришедших на занятие.
//                 С 27.11 практику урока (joint) каждый делает сам, дополнительное задание (solo) только кто успел (SPEC.md §7.23)
//   присутствие — пришли из ожидаемых
//   разброс     — разница понимания у сильной и слабой трети группы
import crypto from 'node:crypto';
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import { canon, idsOf } from '../../engine/lessons.js';
import * as groups from './groups.js';
import * as program from './program.js';
import { groupAttendance, TZ } from './attendance.js';
import { lessonReport } from './pace.js';

export const LAST = 4;            // уроков в расчёте
export const MIN_LESSONS = 3;     // меньше — «данных мало»
export const SPREAD = 35;         // разница сильной и слабой трети, п. п. — «разнородная»
const avg = (xs) => { const v = xs.filter((x) => x !== null && x !== undefined && !Number.isNaN(x)); return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null; };
const round = (x, k = 0) => (x === null ? null : Math.round(x * 10 ** k) / 10 ** k);
const dayEnd = (ms) => { // конец дня занятия по времени школы
  const d = new Date(new Date(ms).toLocaleString('en-US', { timeZone: TZ() }));
  const shift = new Date(ms).getTime() - d.getTime();
  d.setHours(23, 59, 59, 999);
  return d.getTime() + shift;
};

// Профиль считается из многих запросов, а нужен в нескольких местах (карточки групп, группа, урок, разминка) — минута в памяти
const memo = new Map();
export async function groupProfile(groupId, now = Date.now()) {
  const hit = memo.get(groupId);
  if (hit && Math.abs(now - hit.at) < 60_000) return hit.value;
  const value = await computeProfile(groupId, now);
  memo.set(groupId, { at: now, value });
  return value;
}
const forget = (groupId) => memo.delete(groupId);
export const clearProfileCache = () => memo.clear(); // тесты: данные вставили — пересчитать сразу

// Показатели по урокам и ученикам → профиль
async function computeProfile(groupId, now = Date.now()) {
  const g = await groups.find(groupId);
  if (!g) throw new HttpError(404, 'Группа не найдена');
  const db = await getDb();
  const roster = g.students.map((s) => s.id);
  const att = await groupAttendance(g, now);
  const p = await program.program(g.id, now);
  const done = new Set(p.tracks.flatMap((t) => t.lessons).filter((l) => l.done).map((l) => l.id));

  // уроки группы на платформе: по последнему занятию
  const ms = await db.all('SELECT id, lesson_id, started_at FROM class_meetings WHERE group_id = ? OR joint_group = ? ORDER BY started_at', [g.id, g.id]);
  const lastAt = new Map();
  for (const m of ms) lastAt.set(canon(m.lesson_id), Number(m.started_at));
  const lessons = [...lastAt.entries()].sort((a, b) => a[1] - b[1]).map(([id]) => id).filter((id) => !id.startsWith('review/')).slice(-2 * LAST); // берём последние 4 урока С ДАННЫМИ

  const perStudent = new Map(roster.map((id) => [id, []])); // понимание по урокам у каждого
  const rows = [];
  for (const id of lessons) {
    const ids = idsOf(id);
    const mids = ms.filter((m) => ids.includes(m.lesson_id)).map((m) => m.id);
    const ph = mids.map(() => '?').join(', ');
    // темп
    let pace = null;
    if (done.has(id)) {
      try { const r = await lessonReport(id, g.id, now); if (r.recorded && r.planTotal > 0 && r.factTotal > 0) pace = r.factTotal / r.planTotal; } catch { pace = null; }
    }
    // понимание: первая попытка теста урока у каждого ученика группы
    let understanding = null;
    if (roster.length) {
      const qa = await db.all(`SELECT student_id, result, created_at FROM quiz_attempts WHERE status = 'done' AND lesson_id IN (${ids.map(() => '?').join(', ')}) AND student_id IN (${roster.map(() => '?').join(', ')}) ORDER BY created_at`, [...ids, ...roster]);
      const first = new Map();
      for (const a of qa) if (!first.has(a.student_id)) first.set(a.student_id, a);
      let right = 0, total = 0;
      for (const [sid, a] of first) {
        let items = [];
        try { items = JSON.parse(a.result).items || []; } catch { items = []; }
        if (!items.length) continue;
        const r = items.filter((x) => x.correct).length;
        right += r; total += items.length;
        perStudent.get(sid)?.push({ lesson: id, v: r / items.length });
      }
      understanding = total ? right / total : null;
    }
    // удержание: голосование первого круга по вопросам ПРОШЛЫХ уроков (навык не этого урока)
    let retention = null, retentionN = 0;
    if (mids.length) {
      const pa = await db.all(`SELECT skill, correct FROM poll_answers WHERE round = 1 AND skill IS NOT NULL AND meeting_id IN (${ph})`, mids);
      const old = pa.filter((x) => !ids.some((l) => String(x.skill).startsWith(l + ':')));
      retentionN = old.length;
      retention = old.length ? old.filter((x) => Number(x.correct) === 1).length / old.length : null;
    }
    // практика урока: лучший результат к концу дня урока у каждого пришедшего
    let practice = null;
    const meet = att.meetings.filter((m) => ids.includes(m.lessonId) && !m.live);
    if (mids.length) {
      const end = dayEnd(Math.max(...ms.filter((m) => mids.includes(m.id)).map((m) => Number(m.started_at))));
      const pr = !roster.length ? [] : await db.all(`SELECT student_id, done, total FROM practice_attempts WHERE student_id IN (${roster.map(() => '?').join(', ')}) AND lesson_id = ? AND part = 'joint' AND at <= ?`, [...roster, id, end]);
      if (pr.length) {
        const best = new Map();
        for (const r of pr) if (Number(r.total)) best.set(r.student_id, Math.max(best.get(r.student_id) || 0, Number(r.done) / Number(r.total)));
        const came = roster.filter((sid) => meet.some((m) => { const c = m.cells['s:' + sid]; return c && (c.status === 'present' || c.status === 'partial'); }));
        const base = came.length ? came : [...best.keys()];
        practice = base.length ? avg(base.map((sid) => best.get(sid) || 0)) : null;
      }
    }
    // присутствие
    let presence = null;
    if (meet.length) {
      const pc = meet.map((m) => {
        const cells = roster.map((sid) => m.cells['s:' + sid]).filter(Boolean);
        const here = cells.filter((c) => c.status === 'present' || c.status === 'partial').length;
        const expected = cells.length - cells.filter((c) => c.status === 'excused').length; // кто был в списке на момент занятия
        return expected > 0 ? here / expected : null;
      });
      presence = avg(pc);
    }
    rows.push({ id, name: program.lessonName(id), pace: round(pace, 2), understanding: pct(understanding), retention: pct(retention), retentionN, practice: pct(practice), presence: pct(presence),
      hasData: [pace, understanding, retention, practice].some((x) => x !== null) });
  }

  rows.splice(0, rows.length, ...rows.filter((r) => r.hasData).slice(-LAST));
  const withData = rows.length;
  const m = {
    pace: round(avg(rows.map((r) => r.pace)), 2),
    understanding: round(avg(rows.map((r) => r.understanding))),
    retention: round(avg(rows.map((r) => r.retention))),
    practice: round(avg(rows.map((r) => r.practice))),
    presence: round(avg(rows.map((r) => r.presence))),
  };
  // разброс: понимание сильной и слабой трети (ученики хотя бы с одним тестом)
  const kept = new Set(rows.map((r) => r.id));
  const per = roster.map((sid) => avg((perStudent.get(sid) || []).filter((x) => kept.has(x.lesson)).map((x) => x.v))).filter((x) => x !== null).sort((a, b) => a - b);
  let spread = null;
  if (per.length >= 4) {
    const k = Math.max(1, Math.floor(per.length / 3));
    spread = Math.round((avg(per.slice(-k)) - avg(per.slice(0, k))) * 100);
  }
  const kind = profileKind(m, withData);
  const notes = await db.all('SELECT id, text, at FROM group_notes WHERE group_id = ? ORDER BY at DESC LIMIT 20', [g.id]);
  return {
    group: { id: g.id, title: g.title }, kind, mixed: spread !== null && spread >= SPREAD, spread, metrics: m, lessons: rows, withData,
    reasons: reasonsOf(kind, m), advice: adviceOf(kind, spread !== null && spread >= SPREAD),
    missing: [['understanding', 'понимание (тесты уроков)'], ['practice', 'практика урока (автопроверка)'], ['retention', 'удержание (разминка с устройств)'], ['pace', 'темп (трансляция урока)']].filter(([k]) => m[k] === null).map(([, t]) => t),
    warmupCount: kind === 'support' ? 3 : 2,
    notes: notes.map((x) => ({ id: x.id, text: x.text, at: Number(x.at) })),
  };
}
const pct = (x) => (x === null || x === undefined ? null : Math.round(x * 100));

// Правила профиля (SPEC.md, модуль 13). Нет показателя — он не голосует.
export function profileKind(m, withData) {
  if (withData < MIN_LESSONS) return 'little';
  const support = [m.understanding !== null && m.understanding < 60, m.practice !== null && m.practice < 60, m.pace !== null && m.pace > 1.25].filter(Boolean).length;
  if (support >= 2) return 'support';
  const known = [['understanding', (v) => v > 80], ['practice', (v) => v > 85], ['retention', (v) => v > 70], ['pace', (v) => v < 1.0]].filter(([k]) => m[k] !== null);
  if (m.understanding !== null && known.length >= 2 && known.every(([k, ok]) => ok(m[k]))) return 'confident';
  return 'mixed';
}
function reasonsOf(kind, m) {
  const out = [];
  if (m.understanding !== null) out.push({ key: 'understanding', text: `понимание ${m.understanding}%`, flag: m.understanding < 60 ? 'low' : m.understanding > 80 ? 'high' : '' });
  if (m.practice !== null) out.push({ key: 'practice', text: `практика урока ${m.practice}%`, flag: m.practice < 60 ? 'low' : m.practice > 85 ? 'high' : '' });
  if (m.retention !== null) out.push({ key: 'retention', text: `удержание ${m.retention}%`, flag: m.retention > 70 ? 'high' : m.retention < 50 ? 'low' : '' });
  if (m.pace !== null) out.push({ key: 'pace', text: `темп ×${String(m.pace).replace('.', ',')} плана`, flag: m.pace > 1.25 ? 'low' : m.pace < 1.0 ? 'high' : '' });
  if (m.presence !== null) out.push({ key: 'presence', text: `присутствие ${m.presence}%`, flag: '' });
  return out;
}
function adviceOf(kind, mixed) {
  const a = [];
  if (kind === 'support') a.push('Разминка — 3 вопроса по ошибкам группы.', 'Практика: первый шаг покажите на экране, на каждом шаге подсказки; дополнительное задание не давайте.');
  if (kind === 'confident') a.push('Практика: без подсказок; быстрым — дополнительное задание.');
  if (kind === 'mixed') a.push('Практика — как в плане.');
  if (mixed) a.push('Группа разнородная: пары «сильный + слабый» на практике и дополнительное задание для тех, кто закончил раньше.');
  return a;
}

// Наблюдение преподавателя — хранится с датой, профиль не меняет
export async function addNote(groupId, text, now = Date.now()) {
  const t = String(text || '').trim().slice(0, 500);
  if (!t) throw new HttpError(400, 'Напишите наблюдение');
  const g = await groups.find(groupId);
  if (!g) throw new HttpError(404, 'Группа не найдена');
  const db = await getDb();
  const id = crypto.randomBytes(6).toString('base64url');
  await db.run('INSERT INTO group_notes (id, group_id, text, at) VALUES (?, ?, ?, ?)', [id, g.id, t, now]);
  forget(g.id); // наблюдение видно сразу
  return { id, text: t, at: now };
}
