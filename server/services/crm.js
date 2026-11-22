// Обмен с CRM компании (22.11, docs/CRM-API.md, docs/superpowers/specs/2026-11-22-crm-api-design.md).
// CRM по секретному ключу забирает у платформы: группы с учениками, посещаемость прошедших занятий, материалы уроков
// (то, что Кирилл копировал руками из «Для CRM»). Только чтение; CRM остаётся главным учётом людей и денег.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { HttpError } from '../http.js';
import * as groups from './groups.js';
import * as live from './live.js';
import { meetingsEndedSince } from './attendance.js';
import { ORDER, isLesson, lessonTitle } from './program.js';

const COURSE_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'course');
const MIN_LESSON_MIN = 15; // короткая трансляция (проверка, не тот урок) — не занятие; так же в кабинете (todo.js)

export async function groupsList() {
  return {
    groups: (await groups.list()).map((g) => ({
      id: g.id, title: g.title, schedule: g.schedule || [],
      students: g.students.map((s) => ({ id: s.id, fullName: s.fullName, mode: s.mode, phone: s.phone, parentName: s.parentName, parentPhone: s.parentPhone })),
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

export const lessons = () => ({ lessons: ORDER.map((l) => ({ id: l.id, title: lessonTitle(l.id) })) });

// Материалы урока — те же поля, что «Для CRM» в кабинете (web/teacher/lesson.js, loadCrm)
export async function lesson(id, base) {
  if (!isLesson(id)) throw new HttpError(404, 'Урок не найден');
  let md = '';
  try { md = fs.readFileSync(path.join(COURSE_DIR, id, 'HOMEWORK.md'), 'utf8'); } catch { /* урока без ДЗ — без описания */ }
  const homework = (md.match(/## Домашнее задание — описание\s*\n```\n([\s\S]*?)\n```/) || [])[1]?.trim() || '';
  let zips = [...md.matchAll(/^- `materials\/([\w-]+\.zip)` — (.+)$/gm)].map((x) => [x[1], x[2]]);
  if (!zips.length) zips = [['joint.zip', 'практика вместе'], ['solo.zip', 'самостоятельная'], ['homework.zip', 'домашнее задание']];
  const rooms = (await live.rooms(id)).filter((r) => r.group);
  const seen = new Set();
  return {
    id, title: lessonTitle(id), homework,
    materials: zips.map(([f, what]) => ({ name: f, what, url: `${base}/${id}/materials/${f}` })),
    links: [
      { name: 'Тест после урока', url: `${base}/quiz/?lesson=${id}` },
      { name: 'ТЗ домашки онлайн', url: `${base}/view/?l=${id}&p=homework` },
      { name: 'Шпаргалка', url: `${base}/${id}/materials/SUMMARY.md` },
    ],
    // ссылка урока для каждой группы (последняя созданная) — её ученики открывают на уроке
    groupLinks: rooms.filter((r) => !seen.has(r.group) && seen.add(r.group)).map((r) => ({ groupId: r.group, url: `${base}/${id}/?live=${r.code}` })),
  };
}
