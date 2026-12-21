// Кабинет менеджера (23.11): найти любого ученика и дать о нём надёжные данные — без журнала, голосований и настроек.
// Данные те же, что видит преподаватель (посещаемость считается сама по трансляции урока), только самое нужное для разговора
// с учеником или родителем: группа, преподаватель, контакты, ходит ли, как учится, когда следующее занятие.
import * as groups from './groups.js';
import * as staff from './staff.js';
import * as sessions from './sessions.js';
import { program, lessonTitle } from './program.js';
import { studentReport } from './analytics.js';
import { ofStudent } from './accounts.js';

// Все ученики всех групп (и архивных, и ушедших) — для поиска (записи на пробный с 28.11 нет: записывает CRM)
export async function people(now = Date.now()) {
  const all = await groups.list({ archived: true });
  const full = await Promise.all(all.map((g) => groups.find(g.id, { withArchived: true })));
  return {
    groups: full.filter(Boolean).map((g) => ({ id: g.id, title: g.title, archived: g.archived,
      students: [...g.students, ...(g.archivedStudents || [])].map((s) => ({ id: s.id, fullName: s.fullName, phone: s.phone, parentPhone: s.parentPhone, archived: !!s.archived || g.archived })) })),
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
  return {
    student: { id: st.id, fullName: st.fullName, mode: st.mode, archived: !!st.archived || g.archived, phone: st.phone, parentName: st.parentName, parentPhone: st.parentPhone,
      birthDate: st.birthDate, code: st.pin, since: st.joinedAt || st.createdAt, enrolledAt: st.enrolledAt, groupArchived: g.archived,
      // 29.11: анкета (зачем пришёл) и почему ушёл — со слов учителя или менеджера и самого ученика
      aim: st.aim, chose: st.chose, choseNote: st.choseNote, leftReason: st.leftReason, leftNote: st.leftNote, leftAt: st.leftAt, exitReason: st.exitReason, exitNote: st.exitNote, exitAt: st.exitAt },
    group: { id: g.id, title: g.title, teacher, schedule: g.schedule || [] },
    // аккаунт ученика (21.12): почта, код из CRM, этап оплаты и блокировка из CRM; null — ученик ещё не зарегистрировался
    account: await ofStudent(st.id),
    attendance: { percent: sum.percent ?? null, present: sum.present, partial: sum.partial, excused: sum.excused, absent: sum.absent, streak: sum.streak || 0, last },
    tests: { passed: r.passed, total: r.lessonsTotal, avg: r.avg },
    attention: r.attention,
    next: next ? { at: next.at, title: next.lessonId ? lessonTitle(next.lessonId) : null } : null,
    updatedAt: now,
  };
}
