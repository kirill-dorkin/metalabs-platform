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
  // ознакомительная неделя (docs/STANDARD.md, 2.10): первые занятия карты курса. Сколько их, сказано в паспорте: intro.lessons
  const line = points(course.roadmap).points.filter((p) => p.kind === 'lesson').map((p) => p.lesson);
  const intro = new Set(line.slice(0, course.intro?.lessons || 0));
  // этапы: несколько уроков подряд с результатом в конце (docs/STANDARD.md, 2.11)
  const modules = (course.modules || []).map((m) => ({ title: m.title, result: m.result, lessons: expandAll(m.lessons) }));
  const moduleOf = new Map(modules.flatMap((m, i) => m.lessons.map((id) => [id, i])));
  for (const s of src.skills) {
    skills[s.id] = { id: s.id, title: s.title, ...(s.can ? { can: s.can } : {}), kind: s.kind || 'rule', proof: proofOf(s), needs: s.needs || [], ...(s.trap ? { trap: s.trap } : {}), lesson: home.get(s.id), ...(s.legacy ? { legacy: true } : {}), ...(s.extra ? { extra: true } : {}), ...(intro.has(home.get(s.id)) ? { intro: true } : {}),
      ...(s.about ? { about: s.about } : {}), ...(s.gist ? { gist: s.gist } : {}), ...(s.of ? { of: s.of } : {}),
      ...(s.tags?.length ? { tags: s.tags } : {}), ...(s.terms?.length ? { terms: s.terms } : {}) }; // вопрос для обложки, суть для итога, главный навык
  }
  for (const l of src.lessons) {
    // направление урока: из id (html/02) или своё ("track": "html" у уроков второго месяца htmlx/14: номер урока 14, а не 1)
    const [idTrack, n] = l.id.split('/'), track = l.track || idTrack;
    lessons[l.id] = {
    // hw: название домашнего задания (список уроков кабинета, scripts/export-course.mjs)
      id: l.id, track, n: Number(n), ...(l.no ? { no: l.no } : {}), name: l.name || l.id, title: l.title, ...(l.hw ? { hw: l.hw } : {}), ...(l.legacy ? { legacy: true } : {}), ...(l.draft ? { draft: true } : {}), ...(intro.has(l.id) ? { intro: true } : {}), ...(moduleOf.has(l.id) ? { module: moduleOf.get(l.id) } : {}),
      skills: l.skills,
      scenes: (l.scenes || []).map((s) => ({ ...s, skills: s.skills || [], must: !!s.must })),
      items: (l.items || []).map((it) => itemId(l.id, it.id)),
      practice: l.practice || [],
      ...(l.quiz ? { quiz: l.quiz } : {}), ...(l.deck ? { deck: l.deck } : {}), ...(l.typing ? { typing: l.typing } : {}), // typing: слайд «Печатаем код» старой презентации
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
    ...(modules.length ? { modules } : {}),
    ...(intro.size ? { intro: { lessons: [...intro], start: line[intro.size] || null } } : {}), // start: первое занятие после знакомства, общий старт
    roadmap: points(course.roadmap).points, exams, skills, lessons, items,
    // растяжка (27.11, Кирилл: «если группу совмещают, то первая заканчивает вместе со второй»): уроки второго месяца, которые
    // идут после урока after только у растянутой группы (27.11 днём: настоящие уроки, а не вторые занятия, Кирилл: «идея со вторым
    // занятием фигня»). В карту курса и в total они не входят: обычный путь от них не длиннее
    ...(course.stretch?.length ? { stretch: course.stretch.map((s) => ({ after: s.after, lessons: expandAll(s.lessons) })) } : {}),
    // уроки по выбору группы (02.01, SPEC.md §7.43): темы, из которых учитель набирает группе до max уроков после урока after
    ...(course.electives ? { electives: { ...course.electives, topics: course.electives.topics.map((t) => ({ ...t, lessons: expandAll(t.lessons) })) } } : {}),
    ...(course.tools ? { tools: course.tools } : {}), // чем ученики делают задания практики
    ...(course.testing ? { testing: course.testing } : {}), // правило тестирования: сколько вопросов и задач, минут на каждое (SPEC.md §7.25)
    ...(src.pool ? { pool: src.pool } : {}),
  };
  return { pack, issues };
}
