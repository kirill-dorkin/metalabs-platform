// Удержание учеников и оплата учителя (29.11, Кирилл): «группа стартовала, новых записалось 20, на протяжении месяца дописывались —
// новых фактически около 30. Люди, которые перевелись с групп, стартовавших раньше, не считаются. Если преподаватель смог удержать
// первые 4 месяца в группе больше 50% учеников, зарплата с 40000 до 50000 за четвёртый месяц и держится до конца обучения группы,
// либо пока не станет меньше 50%. Перевёлся — слился. Заморозил по обстоятельствам — тоже слился, но если от этого зависит оплата
// учителя, считаем в пользу учителя».
// Как считаем:
//   • новые ученики группы — пришли в неё в первый месяц после старта; переведённые из группы, стартовавшей раньше, не новые;
//     «добавлен по ошибке» — не ученик группы; пришедшие позже первого месяца — не в счёте (показываются отдельно);
//   • остался — учится в группе или заморозил (в пользу учителя); слился — убран из группы (кроме заморозки) или переведён в другую;
//   • месяц N группы — от даты старта (по календарю Бишкека); оплата за месяц N ≥ 4 повышенная, если в конце месяца (или сейчас, если
//     месяц идёт) осталось больше половины новых и так было каждый месяц с четвёртого; упало до половины и ниже — дальше обычная.
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as staff from './staff.js';

export const PAY = { base: 40000, raised: 50000, fromMonth: 4, share: 0.5 }; // сом в месяц; правило Кирилла 29.11
const TZ = 6 * 3600_000; // Бишкек, UTC+6 круглый год
// дата + n календарных месяцев по Бишкеку (31 января + 1 месяц = 28/29 февраля, как в календаре оплаты)
export function addMonths(at, n) {
  const d = new Date(at + TZ), day = d.getUTCDate();
  d.setUTCDate(1); d.setUTCMonth(d.getUTCMonth() + n);
  const last = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(day, last));
  return d.getTime() - TZ;
}

// старт группы: задан менеджером; иначе первое занятие на платформе (трансляция 15+ минут); иначе — когда группу завели
async function startOf(db, g) {
  if (Number(g.started_at)) return { at: Number(g.started_at), source: 'set' };
  const m = await db.get('SELECT MIN(started_at) AS at FROM class_meetings WHERE (group_id = ? OR joint_group = ?) AND ended_at IS NOT NULL AND ended_at - started_at >= ?', [g.id, g.id, 15 * 60_000]);
  return Number(m?.at) ? { at: Number(m.at), source: 'meeting' } : { at: Number(g.created_at), source: 'created' };
}

// Чистый расчёт для одной группы (проверяется тестом без базы). people: [{ id, fullName, joinedAt, from: { group, start } | null,
// leftAt, leftReason, movedOutAt }]; from — откуда переведён (группа и её старт); movedOutAt — когда переведён из этой группы
export function groupRetention(start, people, now) {
  const firstMonth = addMonths(start, 1);
  const status = (p, t) => {
    if (p.movedOutAt && p.movedOutAt <= t) return 'moved';
    if (p.leftAt !== null && p.leftAt <= t) return p.leftReason === 'freeze' ? 'frozen' : p.leftReason === 'done' ? 'done' : 'left';
    return 'in';
  };
  const out = { cohort: [], late: [], transferred: [] };
  for (const p of people) {
    if (p.leftReason === 'mistake' && p.leftAt !== null) continue;
    if (p.from && p.from.start < start) out.transferred.push(p);
    else if (p.joinedAt > firstMonth) out.late.push(p);
    else out.cohort.push(p);
  }
  // закончил курс (24.12, повторное обучение: merge.js restudy) — тоже в пользу учителя: он довёл ученика до конца
  const kept = (t) => out.cohort.filter((p) => p.joinedAt <= t && ['in', 'frozen', 'done'].includes(status(p, t))).length;
  const base = (t) => out.cohort.filter((p) => p.joinedAt <= t).length;
  const months = [];
  for (let k = 1, raised = false; addMonths(start, k - 1) <= now && k <= 36; k++) {
    const end = Math.min(addMonths(start, k), now), n = base(end), have = kept(end);
    const share = n ? have / n : null;
    raised = k >= PAY.fromMonth && share !== null && share > PAY.share && (k === PAY.fromMonth || raised);
    months.push({ n: k, from: addMonths(start, k - 1), to: addMonths(start, k), current: addMonths(start, k) > now, cohort: n, kept: have, share, pay: raised ? PAY.raised : PAY.base });
  }
  const cur = months.at(-1) || null;
  // порог без денег (26.12): с 4-го месяца больше половины новых, и так каждый месяц; null — месяцев ещё мало или новых нет
  const held = cur && cur.n >= PAY.fromMonth && cur.share !== null ? cur.pay === PAY.raised : null;
  return {
    start, firstMonthEnd: firstMonth, month: cur ? cur.n : 0, cohort: out.cohort.length, kept: kept(now), share: cur?.share ?? null, pay: cur ? cur.pay : PAY.base, held, months,
    people: out.cohort.map((p) => ({ id: p.id, fullName: p.fullName, joinedAt: p.joinedAt, status: status(p, now), leftReason: p.leftReason || '' })),
    late: out.late.map((p) => ({ id: p.id, fullName: p.fullName, joinedAt: p.joinedAt, status: status(p, now) })),
    transferred: out.transferred.map((p) => ({ id: p.id, fullName: p.fullName, joinedAt: p.joinedAt, status: status(p, now) })),
  };
}

// Все группы, которые сейчас учатся: удержание, оплата учителя за текущий месяц и по месяцам
export async function overview(now = Date.now()) {
  const db = await getDb();
  const rows = (await db.all('SELECT id, title, created_at, started_at, teacher_id, archived, is_test, joint_with FROM study_groups')).filter((g) => !Number(g.archived) && !Number(g.is_test)); // без тестовой группы преподавателя
  const starts = new Map();
  for (const g of rows) starts.set(g.id, await startOf(db, g));
  // старт групп, из которых переводили (они могут быть и в архиве)
  const allGroups = await db.all('SELECT id, created_at, started_at FROM study_groups');
  for (const g of allGroups) if (!starts.has(g.id)) starts.set(g.id, await startOf(db, g));
  const moves = await db.all('SELECT student_id, from_group, to_group, from_since, at FROM student_moves ORDER BY at');
  // исправление связи групп с CRM — не перевод: ученик всегда учился в этой группе (27.12: «Поменять местами» обнуляло удержание обеих)
  const fixed = new Set((await db.all("SELECT student_id, at FROM study_events WHERE kind = 'move' AND reason IN ('swap', 'link')")).map((e) => e.student_id + '|' + Number(e.at)));
  const isFix = (m) => fixed.has(m.student_id + '|' + Number(m.at));
  const team = await staff.list();
  const names = Object.fromEntries(team.map((s) => [s.id, s.name]));
  const out = [];
  for (const g of rows) {
    const st = starts.get(g.id);
    const studs = await db.all('SELECT id, full_name, created_at, joined_at, archived, left_reason, left_at FROM students WHERE group_id = ?', [g.id]);
    // shortcut: внесён списком в первые сутки после того, как группу завели, — пришёл к старту (у групп, начавших до платформы,
    // список внесли позже настоящего старта); точнее — когда CRM начнёт присылать дату записи ученика
    const listed = (t) => (t <= Number(g.created_at) + 864e5 ? Math.min(t, st.at) : t);
    const people = studs.map((s) => {
      const mine = moves.filter((m) => m.student_id === s.id);
      // ушёл и вернулся в эту же группу (перевели по ошибке, объединение отменили) — учится с первого прихода
      const out1 = mine.find((m) => m.from_group === g.id), last = mine.filter((m) => m.to_group === g.id).at(-1);
      if (last && (isFix(last) || out1)) { const first = out1 || last, was = mine.find((m) => m.to_group === g.id && m.at < first.at && !isFix(m));
        return { id: s.id, fullName: s.full_name, joinedAt: was ? Number(was.at) : listed(Number(first.from_since) || Number(s.created_at)), from: was ? { group: was.from_group, start: starts.get(was.from_group)?.at ?? 0 } : null,
          leftAt: Number(s.archived) ? Number(s.left_at) || 0 : null, leftReason: s.left_reason || '', movedOutAt: null }; }
      const into = last;
      return { id: s.id, fullName: s.full_name, joinedAt: into ? Number(into.at) : listed(Number(s.created_at)), from: into ? { group: into.from_group, start: starts.get(into.from_group)?.at ?? 0 } : null,
        leftAt: Number(s.archived) ? Number(s.left_at) || 0 : null, leftReason: s.left_reason || '', movedOutAt: null };
    });
    // переведены из этой группы в другую: для этой группы — слились
    const outs = moves.filter((m) => m.from_group === g.id && !isFix(m) && !studs.some((s) => s.id === m.student_id));
    if (outs.length) {
      const info = await db.all(`SELECT id, full_name FROM students WHERE id IN (${outs.map(() => '?').join(', ')})`, outs.map((m) => m.student_id));
      for (const m of outs) {
        const prev = moves.filter((x) => x.student_id === m.student_id && x.to_group === g.id && x.at < m.at).at(-1);
        people.push({ id: m.student_id, fullName: info.find((x) => x.id === m.student_id)?.full_name || '', joinedAt: prev ? Number(m.from_since) || Number(m.at) : listed(Number(m.from_since) || Number(m.at)),
          from: prev ? { group: prev.from_group, start: starts.get(prev.from_group)?.at ?? 0 } : null, leftAt: null, leftReason: '', movedOutAt: Number(m.at) });
      }
    }
    const r = groupRetention(st.at, people, now);
    // 26.12: первый месяц группы прошёл до того, как её завели на платформе (база новая с 24.12): кто пришёл сначала и кто успел уйти,
    // платформа не знает. Числа новых у такой группы случайные: страница их не показывает, в итог учителя они не входят
    const early = Number(g.created_at) > r.firstMonthEnd;
    const all = [...r.people, ...r.late, ...r.transferred], count = (s) => all.filter((p) => p.status === s).length;
    out.push({ id: g.id, title: g.title, jointWith: g.joint_with || null, teacherId: g.teacher_id || null, teacher: g.teacher_id ? names[g.teacher_id] || '' : '', startSource: st.source, ...r, left: r.cohort - r.kept,
      early, since: Number(g.created_at), studying: count('in'), gone: count('left') });
  }
  // 22.12: зарплата учителя — сумма по его группам за текущий месяц; выбор учителя группы — только активные учителя
  const byTeacher = team.filter((t) => out.some((g) => g.teacherId === t.id)).map((t) => {
    const mine = out.filter((g) => g.teacherId === t.id);
    const sum = (k, list = mine.filter((g) => !g.early)) => list.reduce((n, g) => n + g[k], 0);
    return { id: t.id, name: t.name, groups: mine.length, cohort: sum('cohort'), kept: sum('kept'), left: sum('left'), pay: sum('pay', mine) };
  });
  const teachers = team.filter((t) => t.role === 'teacher' && t.active).map((t) => ({ id: t.id, name: t.name }));
  return { now, pay: PAY, groups: out.sort((a, b) => a.start - b.start), byTeacher, teachers };
}

// «Почему уходят» (26.12): кто ушёл с курса за этот и два прошлых месяца (по Бишкеку), свежие сверху, и из архивных групп тоже.
// Не уход: перевод, ошибка записи, конец курса и заморозка (ученик собирается вернуться)
const NOT_GONE = ['moved', 'mistake', 'done', 'freeze'];
export async function leavers(now = Date.now()) {
  const d = new Date(now + TZ), since = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 2, 1) - TZ;
  const rows = await (await getDb()).all(`SELECT s.id, s.full_name, s.left_reason, s.left_note, s.left_at, g.title FROM students s JOIN study_groups g ON g.id = s.group_id
    WHERE s.archived = 1 AND COALESCE(g.is_test, 0) = 0 AND s.left_at >= ? AND s.left_at <= ? ORDER BY s.left_at DESC`, [since, now]);
  return { since, list: rows.filter((r) => !NOT_GONE.includes(r.left_reason)).map((r) => ({ id: r.id, name: r.full_name, group: r.title, reason: r.left_reason || '', note: r.left_note || '', at: Number(r.left_at) })) };
}

// «Переводы» (26.12, Кирилл: «аналитику простую и понятную намутить для менеджеров»): переводы учеников за те же три месяца, с причиной
// (study_events, history.js). Объединение групп и связь с CRM — не решение об ученике, их нет; перевод в CRM есть (причина «Изменено в CRM»)
const NOT_MOVE = ['merge', 'unmerge', 'link', 'swap'];
export async function movers(now = Date.now()) {
  const d = new Date(now + TZ), since = Date.UTC(d.getUTCFullYear(), d.getUTCMonth() - 2, 1) - TZ;
  const rows = await (await getDb()).all(`SELECT e.student_id, e.reason, e.note, e.at, e.from_title, e.to_title, s.full_name FROM study_events e
    JOIN students s ON s.id = e.student_id LEFT JOIN study_groups f ON f.id = e.from_group LEFT JOIN study_groups t ON t.id = e.to_group
    WHERE e.kind = 'move' AND e.at >= ? AND e.at <= ? AND COALESCE(f.is_test, 0) = 0 AND COALESCE(t.is_test, 0) = 0 ORDER BY e.at DESC`, [since, now]);
  return { since, list: rows.filter((r) => !NOT_MOVE.includes(r.reason)).map((r) => ({ id: r.student_id, name: r.full_name, from: r.from_title || '', to: r.to_title || '', reason: r.reason || '', note: r.note || '', at: Number(r.at) })) };
}

// 25.12, Кирилл: «Не надо у менеджера писать, сколько должен получиться учитель денег. Только аналитику и статистику»:
// деньги с сайта не уходят никому. В тот же день сначала менеджеру, потом («Делай») руководителю и владельцу; сам расчёт выше оставлен
export const withoutPay = ({ pay, ...d }) => {
  const cut = ({ pay: _, ...x }) => x;
  return { ...d, groups: d.groups.map((g) => ({ ...cut(g), months: g.months.map(cut) })), byTeacher: d.byTeacher.map(cut) };
};

// Старт группы задаёт менеджер или руководитель (дата ГГГГ-ММ-ДД; пусто — по первому занятию)
export async function setStart(groupId, date) {
  const g = await groups.get(groupId, { withArchived: true });
  let at = null;
  if (date) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(date));
    at = m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) - TZ : NaN;
    if (!Number.isFinite(at) || new Date(at + TZ).getUTCDate() !== +m[3]) throw new HttpError(400, 'Дата старта: ГГГГ-ММ-ДД', { field: 'date' });
  }
  await (await getDb()).run('UPDATE study_groups SET started_at = ? WHERE id = ?', [at, g.id]);
  return { ok: true, startedAt: at };
}
