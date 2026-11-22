// Кабинет ученика (23.11, docs/TZ.md часть 2): по личной ссылке — следующий урок, мои уроки (повторить, запись, тест, ДЗ), прогресс, профиль.
// Только свой путь, без сравнения с другими [TZ 24]; у каждого урока — действие, а не только цифра [TZ 25].
import { getDb } from '../db.js';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as live from './live.js';
import * as sessions from './sessions.js';
import * as practice from './practice.js';
import { program, passedLinks, lessonName, lessonTitle } from './program.js';

// тема урока без «JavaScript #14.» (название показывается отдельно)
const topic = (id) => lessonTitle(id).replace(/^[^.]*\.\s*/, '');
import { personalReport } from './summary.js';
import { excuse as excuseFor } from './attendance.js';

const TOKEN_RE = /^[A-Za-z0-9_-]{16,64}$/;

async function studentOf(token) {
  if (!TOKEN_RE.test(String(token || ''))) throw new HttpError(404, 'Ссылка не найдена');
  const r = await (await getDb()).get('SELECT id, group_id, first_name, pin FROM students WHERE report_token = ?', [String(token)]);
  if (!r) throw new HttpError(404, 'Ссылка не найдена — попросите у преподавателя новую');
  return r;
}

// ссылка урока группы (создаётся, если её ещё нет: ученик может открыть кабинет раньше, чем учитель — «Сегодня»)
async function roomOf(groupId, lessonId) {
  const r = (await live.rooms(lessonId)).find((x) => x.group === groupId);
  return r || live.create(lessonId, undefined, 'ready', groupId).then((x) => ({ code: x.code, mode: x.mode }));
}

export async function cabinet(token, now = Date.now()) {
  const st = await studentOf(token);
  const rep = await personalReport(token);
  const group = await groups.get(st.group_id);
  const p = await program(group.id, now);
  const plan = await sessions.plan(group, p, now);
  let next = null;
  if (plan[0] && plan[0].lessonId) {
    const room = await roomOf(group.id, plan[0].lessonId);
    next = { at: plan[0].at, lessonId: plan[0].lessonId, name: lessonName(plan[0].lessonId), title: topic(plan[0].lessonId), path: `/${plan[0].lessonId}/?live=${room.code}`, live: room.mode === 'live' || room.mode === 'free' };
  }
  const passed = Object.fromEntries((await passedLinks(group.id, now)).map((x) => [x.lesson, x]));
  const lessons = await Promise.all(rep.lessons.filter((l) => l.lessonId).map(async (l) => {
    // пройденный — ссылка «сам»; только что прошедший (программа ещё считает «можно продолжить») — ссылка урока группы
    const link = passed[l.lessonId] || await roomOf(group.id, l.lessonId).then((r) => ({ code: r.code, path: `/${l.lessonId}/?live=${r.code}` })).catch(() => null);
    const hw = practice.available(l.lessonId).homework;
    const tries = hw ? (await practice.studentAttempts(st.id, l.lessonId)).filter((x) => x.part === 'homework') : [];
    return {
      lessonId: l.lessonId, name: l.name, title: topic(l.lessonId), date: l.date, live: l.live, att: l.att, test: link ? `/quiz/?lesson=${l.lessonId}&g=${link.code}` : null,
      testResult: l.test, repeat: link ? link.path : null, recording: l.recording || [],
      homework: hw ? { total: hw.steps.length, done: tries.reduce((m, x) => Math.max(m, x.done), 0), task: `/view/?l=${l.lessonId}&p=homework` } : null,
      cheat: `/${l.lessonId}/materials/SUMMARY.md`,
    };
  }));
  return {
    student: { name: rep.name, firstName: st.first_name, group: rep.group, mode: rep.mode, schedule: group.schedule },
    next, lessons, progress: { attendance: rep.kpi.attendance, passed: rep.kpi.passed, lessons: rep.kpi.lessons, passPercent: rep.kpi.passPercent, repeat: rep.repeat },
  };
}

// «Не смогу быть» на следующий урок группы — та же отметка, что со страницы урока (учитель видит причину)
export async function excuse(token, reason, ip, device, now = Date.now()) {
  const st = await studentOf(token);
  const group = await groups.get(st.group_id);
  const [s] = await sessions.plan(group, await program(group.id, now), now);
  if (!s || !s.lessonId) throw new HttpError(409, 'Ближайшего урока по расписанию нет');
  const room = await roomOf(group.id, s.lessonId);
  // устройство — то же, что запоминает страница урока (mlp_device): заодно ученик на нём узнаётся на уроке
  return excuseFor(room.code, { pin: st.pin, device, reason }, ip, now);
}

// сдать ДЗ или практику из кабинета: та же автопроверка, ученик — по ссылке
export async function check(token, lessonId, part, files, ip, now = Date.now()) {
  const st = await studentOf(token);
  return practice.check({ lessonId, part, files, student: { id: st.id, groupId: st.group_id }, ip }, now);
}
