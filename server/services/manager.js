// Кабинет менеджера (23.11): найти любого ученика и дать о нём надёжные данные — без журнала, голосований и настроек.
// Данные те же, что видит преподаватель (посещаемость считается сама по трансляции урока), только самое нужное для разговора
// с учеником или родителем: группа, преподаватель, контакты, ходит ли, как учится, когда следующее занятие.
import * as groups from './groups.js';
import * as staff from './staff.js';
import * as sessions from './sessions.js';
import { program, lessonTitle, isIntro } from './program.js';
import { studentReport } from './analytics.js';
import { ofStudent } from './accounts.js';
import * as parents from './parents.js';
import * as contacts from './contacts.js';
import * as grades from './grades.js';
import * as extra from './extra.js';
import * as history from './history.js';

// Полный расклад успеваемости (21.12, Кирилл: «если спросят про посещаемость или про успехи, максимально подробная картина: столько дз сдал
// и насколько правильно, столько тестов к урокам прошёл, насколько сдавал промежуточные тесты, насколько корректно отвечает на вопросы внутри
// урока, такая посещаемость»). Считается из того же отчёта, что видит учитель (analytics.studentReport): цифры у них совпадают.
const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
export function progressOf(r) {
  const part = (k) => {
    const ls = (r.practice || []).map((l) => l.parts[k]).filter((p) => p && p.total);
    const done = ls.reduce((n, p) => n + p.best, 0), total = ls.reduce((n, p) => n + p.total, 0);
    return { lessons: ls.length + (r.sent?.[k] || []).filter((id) => !(r.practice || []).some((l) => l.lesson === id && l.parts[k]?.total)).length, full: ls.filter((p) => p.best >= p.total).length, percent: pct(done, total) };
  };
  // уроки: столбцы журнала (тест кто-то проходил) и уроки из сводки ученика (был, практика, вопросы) — иначе «тестов не было», когда их просто не начинали
  // урок до прихода в группу (ни отметки, ни работ) — не его: у новичка было «0 из 2», а в его кабинете 0 (27.12)
  const own = new Set([...r.lessons.filter((l) => !l.exam).map((l) => l.id), ...(r.byLesson || []).filter((x) => x.att || x.test || x.practice || x.polls || x.self).map((x) => x.lessonId)].filter((id) => !isIntro(id))); // у «Старта» теста нет
  const taken = r.lessons.filter((l) => !l.exam && l.cell);
  const polls = (r.polls || []).map((p) => p.summary).filter(Boolean);
  const sum = (f) => polls.reduce((n, s) => n + (s[f] || 0), 0);
  return {
    homework: part('homework'), // лучшая попытка: сколько проверяемых шагов домашки сделано
    classwork: part('joint'),
    tests: { lessons: own.size, taken: taken.length, passed: r.passed, avg: r.avg, passPercent: r.passPercent },
    exams: r.lessons.filter((l) => l.exam).map((l) => ({ title: l.title, best: l.cell ? l.cell.best : null, tries: l.cell ? l.cell.tries : 0 })),
    polls: { lessons: polls.length, scored: sum('scored'), right: sum('right'), rightFirst: sum('rightFirst'), none: sum('none'), percent: pct(sum('right'), sum('scored')) },
    weakSkills: (r.skills || []).filter((x) => x.level === 'weak').map((x) => x.title),
  };
}

// Все ученики всех групп (и архивных, и ушедших) — для поиска (записи на пробный с 28.11 нет: записывает CRM)
export async function people(now = Date.now()) {
  const all = await groups.list({ archived: true, noTest: true }); // тестовая группа преподавателя менеджеру не нужна
  const full = await Promise.all(all.map((g) => groups.find(g.id, { withArchived: true })));
  return {
    groups: full.filter(Boolean).map((g) => ({ id: g.id, title: g.title, archived: g.archived,
      students: [...g.students, ...(g.archivedStudents || [])].map((s) => ({ id: s.id, fullName: s.fullName, phone: s.phone, parentPhone: s.parentPhone, archived: !!s.archived || g.archived,
        mode: s.mode, modeSet: s.modeSet, birthDate: s.birthDate })) })), // 26.12: фильтр по формату и порядок по возрасту в «Учениках»
    frozenOver: await history.overdue(now), // 24.12: срок заморозки вышел — менеджер связывается и размораживает или продлевает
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
    student: { id: st.id, fullName: st.fullName, mode: st.mode, modeSet: st.modeSet, archived: !!st.archived || g.archived, phone: st.phone, parentName: st.parentName, parentPhone: st.parentPhone,
      birthDate: st.birthDate, code: st.pin, since: st.joinedAt || st.createdAt, enrolledAt: st.enrolledAt, groupArchived: g.archived,
      // 29.11: анкета (зачем пришёл) и почему ушёл — со слов учителя или менеджера и самого ученика
      aim: st.aim, chose: st.chose, choseNote: st.choseNote, leftReason: st.leftReason, leftNote: st.leftNote, leftAt: st.leftAt, exitReason: st.exitReason, exitNote: st.exitNote, exitAt: st.exitAt },
    group: { id: g.id, title: g.title, teacher, schedule: g.schedule || [] },
    // аккаунт ученика (21.12): почта, код из CRM, этап оплаты и блокировка из CRM; null — ученик ещё не зарегистрировался
    account: await ofStudent(st.id), parentAccount: await parents.hasAccount(st.parentPhone), // родитель уже входил: можно дать ссылку нового пароля (27.12)
    attendance: { percent: sum.percent ?? null, present: sum.present, partial: sum.partial, excused: sum.excused, absent: sum.absent, streak: sum.streak || 0, last },
    tests: { passed: r.passed, total: r.lessonsTotal, avg: r.avg },
    progress: progressOf(r),
    byLesson: r.byLesson, // по каждому уроку: был ли, вопросы, «сам», практика и домашка, тест, вывод (как у учителя)
    attention: r.attention,
    // 22.12 (SPEC.md §7.35): кто и когда связывался (саппорт, учитель, менеджер); оценки за уроки и модули, рекомендации
    contacts: await contacts.history(st.id),
    history: await history.list(st.id), // 24.12: история обучения — перевод, повторное обучение, заморозка, отчислен, пропал
    grades: await grades.ofStudent(st.id, (r.skills || []).filter((x) => x.level === 'weak').map((x) => ({ title: x.title, lesson: x.lessonName })), now),
    support: g.supportId ? (await staff.byId(g.supportId))?.name || null : null,
    next: next ? { at: next.at, title: next.lessonId ? lessonTitle(next.lessonId) : null } : null,
    // доп. занятия (24.12): назначенные и отмеченные менеджером; teachers — кого можно назначить
    extra: { list: await extra.ofStudent(st.id), teachers: await extra.teachers() },
    updatedAt: now,
  };
}
