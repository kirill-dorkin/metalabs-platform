// Сборка пакета курса: исходные данные (паспорт, навыки, уроки) → один объект, с которым работает движок и который читает сервер.
// compile(source) → { pack, issues }. Пакет без ошибок проверки не собирается (issues с level: 'error').
import { ITEMS, ITEM_MINUTES, proofOf } from './standard.js';
import { points, expandAll } from './roadmap.js';
import { check, errorsOf } from './check.js';
import { withScenes } from './explain.js';

// Полное имя упражнения: «урок#имя». У навыков старых уроков имя «урок:ключ» (так они записаны в ответах учеников с 13.11).
export const itemId = (lessonId, id) => `${lessonId}#${id}`;

export function compile(source, opts = {}) {
  const issues = check(source, opts);
  if (errorsOf(issues).length) return { pack: null, issues };
  const src = withScenes(source);
  const { course } = src;
  const skills = {}, lessons = {}, items = {};
  const home = new Map();
  for (const l of src.lessons) for (const id of l.skills) home.set(id, l.id);
  for (const s of src.skills) {
    skills[s.id] = { id: s.id, title: s.title, ...(s.can ? { can: s.can } : {}), kind: s.kind || 'rule', proof: proofOf(s), needs: s.needs || [], ...(s.trap ? { trap: s.trap } : {}), lesson: home.get(s.id), ...(s.legacy ? { legacy: true } : {}), ...(s.extra ? { extra: true } : {}),
      ...(s.about ? { about: s.about } : {}), ...(s.gist ? { gist: s.gist } : {}), ...(s.of ? { of: s.of } : {}),
      ...(s.tags?.length ? { tags: s.tags } : {}), ...(s.terms?.length ? { terms: s.terms } : {}) }; // вопрос для обложки, суть для итога, главный навык
  }
  for (const l of src.lessons) {
    const [track, n] = l.id.split('/');
    lessons[l.id] = {
      id: l.id, track, n: Number(n), name: l.name || l.id, title: l.title, ...(l.legacy ? { legacy: true } : {}), ...(l.draft ? { draft: true } : {}),
      skills: l.skills,
      scenes: (l.scenes || []).map((s) => ({ ...s, skills: s.skills || [], must: !!s.must })),
      items: (l.items || []).map((it) => itemId(l.id, it.id)),
      practice: l.practice || [],
      ...(l.quiz ? { quiz: l.quiz } : {}), ...(l.deck ? { deck: l.deck } : {}),
      ...(l.cover ? { cover: l.cover } : {}), ...(l.end ? { end: l.end } : {}), // обложка и итог презентации (данные для движка презентаций)
      ...(l.built ? { built: true } : {}), // сцены собраны из карточек объяснения навыков
    };
    for (const it of l.items || []) {
      const how = ITEMS[it.type];
      items[itemId(l.id, it.id)] = { ...it, id: itemId(l.id, it.id), lesson: l.id, how, minutes: ITEM_MINUTES[how] };
    }
  }
  const exams = Object.fromEntries(Object.entries(course.exams || {}).map(([id, e]) => [id, { id, title: e.title, lessons: expandAll(e.lessons), again: expandAll(e.again) }]));
  const pack = {
    id: course.id, title: course.title, lesson: course.lesson, week: course.week, total: course.total,
    memory: course.memory, daily: course.daily, rating: course.rating !== false,
    tracks: course.tracks || [], blocks: course.blocks || [],
    roadmap: points(course.roadmap).points, exams, skills, lessons, items,
    ...(course.tools ? { tools: course.tools } : {}), // чем ученики делают задания практики
    ...(src.pool ? { pool: src.pool } : {}),
  };
  return { pack, issues };
}
