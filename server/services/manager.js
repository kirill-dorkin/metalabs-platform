// Кабинет менеджера (23.11): найти любого ученика и дать о нём надёжные данные — без журнала, голосований и настроек.
// Данные те же, что видит преподаватель (посещаемость считается сама по трансляции урока), только самое нужное для разговора
// с учеником или родителем: группа, преподаватель, контакты, ходит ли, как учится, когда следующее занятие.
import * as groups from './groups.js';
import * as staff from './staff.js';
import * as sessions from './sessions.js';
import { program, lessonTitle } from './program.js';
import { studentReport } from './analytics.js';
import { list as trialsList } from './trials.js';

// Все ученики всех групп (и архивных, и ушедших) — для поиска; плюс записанные на пробный
export async function people(now = Date.now()) {
  const all = await groups.list({ archived: true });
  const full = await Promise.all(all.map((g) => groups.find(g.id, { withArchived: true })));
  const { trials } = await trialsList(now);
  return {
    groups: full.filter(Boolean).map((g) => ({ id: g.id, title: g.title, archived: g.archived,
      students: [...g.students, ...(g.archivedStudents || [])].map((s) => ({ id: s.id, fullName: s.fullName, phone: s.phone, parentPhone: s.parentPhone, archived: !!s.archived || g.archived })) })),
    trials: trials.filter((t) => t.state !== 'cancelled').map((t) => ({ id: t.id, fullName: t.fullName, phone: t.phone, at: t.at, group: t.group, state: t.state })),
  };
}

export async function card(studentId, now = Date.now()) {
  const r = await studentReport(studentId, now);
  const g = await groups.get(r.group.id, { withArchived: true });
  const st = [...g.students, ...(g.archivedStudents || [])].find((x) => x.id === r.student.id);
  const teacher = g.teacherId ? (await staff.byId(g.teacherId))?.name || null : null;
  const p = await program(g.id, now);
  const next = g.archived || st.archived ? null : (await sessions.plan(g, p, now))[0] || null;
  const sum = r.attendance.summary || { present: 0, partial: 0, excused: 0, absent: 0, percent: null };
  const last = r.attendance.meetings.filter((m) => !m.nodata && !m.live && m.cell && (m.minutes ?? 0) >= 15).slice(0, 8)
    .map((m) => ({ at: m.startedAt, name: m.name, status: m.cell.status, place: m.cell.place, late: !!m.cell.late, lateMin: m.cell.lateMin || 0, reason: m.cell.reason || null, group: m.groupTitle || null }));
  const { trials } = await trialsList(now);
  const tail = (x) => String(x || '').replace(/\D/g, '').slice(-9);
  return {
    student: { id: st.id, fullName: st.fullName, mode: st.mode, archived: !!st.archived || g.archived, phone: st.phone, parentName: st.parentName, parentPhone: st.parentPhone,
      birthDate: st.birthDate, since: st.joinedAt || st.createdAt, enrolledAt: st.enrolledAt },
    group: { id: g.id, title: g.title, teacher, schedule: g.schedule || [] },
    attendance: { percent: sum.percent ?? null, present: sum.present, partial: sum.partial, excused: sum.excused, absent: sum.absent, streak: sum.streak || 0, last },
    tests: { passed: r.passed, total: r.lessonsTotal, avg: r.avg },
    attention: r.attention,
    next: next ? { at: next.at, title: next.lessonId ? lessonTitle(next.lessonId) : null } : null,
    trials: st.phone ? trials.filter((t) => tail(t.phone) === tail(st.phone)).map((t) => ({ at: t.at, group: t.group, state: t.state })) : [],
    updatedAt: now,
  };
}
