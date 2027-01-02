// Обмен с CRM компании (22.11, docs/CRM-API.md, docs/superpowers/specs/2026-11-22-crm-api-design.md).
// CRM по секретному ключу забирает у платформы: группы с учениками, посещаемость прошедших занятий, материалы уроков
// (то, что Кирилл копировал руками из «Для CRM»). Только чтение; CRM остаётся главным учётом людей и денег.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as live from './live.js';
import { meetingsEndedSince } from './attendance.js';
import { ORDER, PLUS, isLesson, lessonTitle, program } from './program.js';
import * as sessions from './sessions.js';
import { lessonFile } from '../slides/index.js';

const COURSE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'course');
const MIN_LESSON_MIN = 15; // короткая трансляция (проверка, не тот урок) — не занятие; так же в кабинете (todo.js)

// номер для CRM по договору (docs/CRM-API.md §2): с «+» и кодом страны; внутри платформы с 26.12 он только цифрами (groups.js studentView)
const plus = (p) => (/^\d{8,15}$/.test(p || '') ? '+' + p : p);
export async function groupsList() {
  return {
    groups: (await groups.list({ noTest: true })).map((g) => ({ // тестовая группа преподавателя — не учёт CRM
      id: g.id, title: g.title, schedule: g.schedule || [],
      students: g.students.map((s) => ({ id: s.id, fullName: s.fullName, mode: s.mode, phone: plus(s.phone), parentName: s.parentName, parentPhone: plus(s.parentPhone) })),
    })),
  };
}

export async function attendance(since) {
  const from = Number.isFinite(Number(since)) ? Number(since) : 0;
  const ms = (await meetingsEndedSince(from)).filter((m) => (m.minutes ?? 0) >= MIN_LESSON_MIN);
  return {
    meetings: ms.map((m) => ({
      id: m.id, groupId: m.groupId, lessonId: m.lessonId, lessonTitle: lessonTitle(m.lessonId), startedAt: m.startedAt, endedAt: m.endedAt, minutes: m.minutes,
      students: m.students.map((s) => ({
        studentId: s.studentId || null, fullName: s.name, status: s.status, place: s.place || null, minutes: s.minutes ?? 0,
        lateMin: s.late ? s.lateMin || 0 : 0, leftEarly: !!s.left, reason: s.status === 'excused' ? s.reason || null : null,
      })),
    })),
  };
}

// Обложка урока: подзаголовок и «после урока вы сможете» — описание урока для CRM (текст без разметки)
const plain = (t) => String(t || '').replace(/<[^>]+>/g, ' ').replace(/`/g, '').replace(/\s+/g, ' ').trim();
const covers = new Map();
function coverOf(id) {
  if (!covers.has(id)) {
    let c = {};
    try { const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(lessonFile(id), 'utf8'), ctx, { timeout: 1000 }); c = ctx.window.LESSON?.cover || {}; } catch { c = {}; }
    covers.set(id, { description: plain(c.sub), goals: (c.goals || []).map((g) => plain(Array.isArray(g) ? g[0] : g)).filter(Boolean) });
  }
  return covers.get(id);
}
// ссылки урока для группы: презентация (ученики заходят по ней на урок) и тест после урока — записывается за группой
const groupLinksOf = async (id, base) => {
  const seen = new Set();
  return (await live.rooms(id)).filter((r) => r.group && !seen.has(r.group) && seen.add(r.group))
    .map((r) => ({ groupId: r.group, url: `${base}/${id}/?live=${r.code}`, test: `${base}/quiz/?lesson=${id}&g=${r.code}` }));
};

export const lessons = () => ({ lessons: [...ORDER.map((l) => l.id), ...Object.keys(PLUS)].map((id) => ({ id, title: lessonTitle(id) })) });

// Материалы урока — те же поля, что «Для CRM» в кабинете (web/teacher/lesson.js, loadCrm)
export async function lesson(id, base) {
  if (!isLesson(id)) throw new HttpError(404, 'Урок не найден');
  let md = '';
  try { md = fs.readFileSync(path.join(COURSE_DIR, id, 'HOMEWORK.md'), 'utf8'); } catch { /* урока без ДЗ — без описания */ }
  const homework = (md.match(/## Домашнее задание — описание\s*\n```\n([\s\S]*?)\n```/) || [])[1]?.trim() || '';
  let zips = [...md.matchAll(/^- `materials\/([\w-]+\.zip)` — (.+)$/gm)].map((x) => [x[1], x[2]]);
  if (!zips.length) zips = [['joint.zip', 'практика урока'], ['solo.zip', 'дополнительное задание'], ['homework.zip', 'домашнее задание']];
  return {
    id, title: lessonTitle(id), ...coverOf(id), presentation: `${base}/${id}/`, homework,
    // архив домашнего задания на сайте не лежит: ученик получает его в кабинете после теста урока (22.12, SPEC.md §7.35)
    materials: zips.filter(([f]) => f !== 'homework.zip').map(([f, what]) => ({ name: f, what, url: `${base}/${id}/materials/${f}` })),
    links: [
      { name: 'Тест после урока', url: `${base}/quiz/?lesson=${id}` },
      { name: 'Домашнее задание (кабинет ученика)', url: `${base}/me/lesson/${id}` },
      { name: 'Шпаргалка', url: `${base}/${id}/materials/SUMMARY.md` },
    ],
    groupLinks: await groupLinksOf(id, base),
  };
}

// Занятия группы на 14 дней вперёд: дата → урок и его ссылки для этой группы (CRM привязывает к своим занятиям по группе и дате).
// Ссылка урока есть у ближайших уроков (их можно вести по программе) — у дальних null, пока урок не подойдёт
export async function groupSessions(groupId, base, now = Date.now()) {
  const g = await groups.find(groupId);
  if (!g) throw new HttpError(404, 'Группа не найдена');
  const p = await program(g.id, now);
  await sessions.prepareRooms(g, p); // ссылки ближайших уроков — сами, как при открытии кабинета (server/api.js, groups-board)
  const list = await sessions.plan(g, p, now);
  const out = [];
  for (const s of list) {
    const link = s.lessonId ? (await groupLinksOf(s.lessonId, base)).find((x) => x.groupId === g.id) : null;
    out.push({ at: s.at, moved: s.moved, lessonId: s.lessonId, title: s.lessonId ? lessonTitle(s.lessonId) : null,
      url: link?.url || null, test: link?.test || null, materials: s.lessonId ? `${base}/api/crm/v1/lessons/${s.lessonId}` : null });
  }
  return { groupId: g.id, sessions: out };
}
