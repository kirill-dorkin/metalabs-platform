// Мост со старыми уроками (docs/ENGINE-TZ.md, раздел 3): урок в старом виде (course/<трек>/<NN>/lesson.js и quiz.json)
// читается как урок стандарта. Навыки берутся из теста урока, упражнения из его вопросов, сцены из слайдов.
// Работает только при сборке пакета: сервер читает уже собранный пакет.
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const SERVICE = new Set(['cover', 'end', 'practice', 'type']); // type — «Печатаем код» в начале практики (29.11): не в 40 минутах объяснения
const SUM = new Set(['summary', 'glossary']);
const ACTION = new Set(['quiz', 'guess', 'try']);
const TALK = new Set(['theory', 'cards']);
// COMMON и AFTER читает и проверка уроков (course/scripts/lesson-rules.mjs, правило order): раздел темы так называть нельзя
export const COMMON = /^(Начало|Разминка|Закрепление|Ошибки|Проверка|Практика|Итог)$/; // разделы, общие для всех тем урока
export const AFTER = /Закрепление|Ошибки|Проверка/; // закрепление: по формуле урока оно теперь в тесте и тренировке, в презентации дополнительное
const plain = (s) => String(s || '').replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim();

export function loadDeck(root, id) {
  const ctx = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(root, id, 'lesson.js'), 'utf8'), ctx, { timeout: 2000 });
  return ctx.window.LESSON;
}

// Слайд, на который ссылается вопрос теста: по id, метке или разделу (то же правило, что в презентации: engine.js, fromHash)
const findSlide = (slides, ref) => {
  const k = String(ref || '').toLowerCase();
  if (k) for (const f of ['id', 'tag', 'section']) { const i = slides.findIndex((x) => String(x[f] || '').toLowerCase() === k); if (i >= 0) return i; }
  return -1;
};

// name: «HTML&CSS #1» (направление и номер, как урок называется на платформе)
export function legacyLesson(root, id, name) {
  const L = loadDeck(root, id);
  const quiz = JSON.parse(fs.readFileSync(path.join(root, id, 'quiz.json'), 'utf8'));
  const slides = L.slides || [];
  const sid = (key) => `${id}:${key}`;

  // слайд → навыки: по ссылкам вопросов, затем соседям по разделу той же темы
  const link = slides.map(() => new Set());
  for (const q of quiz.questions) { const i = findSlide(slides, q.slide); if (i >= 0) link[i].add(sid(q.skill)); }
  slides.forEach((s, i) => {
    if (link[i].size || !s.section || COMMON.test(s.section)) return;
    const near = slides.map((x, j) => [j, x]).filter(([j, x]) => x.section === s.section && link[j].size).sort((a, b) => Math.abs(a[0] - i) - Math.abs(b[0] - i))[0];
    if (near) for (const k of link[near[0]]) link[i].add(k);
  });

  const firstExplain = slides.findIndex((s) => !SERVICE.has(s.type) && !ACTION.has(s.type) && !SUM.has(s.type));
  const explains = (s) => s && !SERVICE.has(s.type) && !ACTION.has(s.type) && !SUM.has(s.type) && s.type !== 'bugs';
  const seen = new Map();
  const scenes = [];
  slides.forEach((s, i) => {
    if (SERVICE.has(s.type)) return;
    const tag = String(s.tag || 's' + (i + 1));
    seen.set(tag, (seen.get(tag) || 0) + 1);
    const action = ACTION.has(s.type);
    const role = s.section === 'Разминка' ? 'recall' : SUM.has(s.type) ? 'sum' : s.type === 'bugs' ? 'fix'
      : action ? (i < firstExplain || explains(slides[i + 1]) ? 'hook' : 'check') : TALK.has(s.type) ? 'model' : 'demo';
    // optional: true — слайд показывается, только если в 40 минутах объяснения осталось время (второе действие темы, лишний показ)
    const must = !(s.optional || SUM.has(s.type) || s.type === 'bugs' || (action && i > firstExplain && AFTER.test(s.section || '')));
    scenes.push({ id: seen.get(tag) > 1 ? `${tag}#${seen.get(tag)}` : tag, at: i, ...(s.section ? { section: s.section } : {}), type: s.type, role, minutes: Number(s.minutes) || 0, must, skills: [...link[i]], title: plain(s.title || s.question || s.section) });
  });

  const mat = L.materials || {};
  const minutesOf = (kind) => Number(slides.find((s) => s.type === 'practice' && s.practice === kind)?.minutes) || 0;
  const practice = [
    // задания старых уроков делают в редакторе кода на компьютере: движок проверяет, что к этому уроку редактором уже умеют пользоваться
    mat.joint && { id: 'joint', step: 'guided', tool: 'editor', legacy: true, minutes: minutesOf('joint'), title: plain(mat.joint.title) },
    mat.solo && { id: 'solo', step: 'solo', tool: 'editor', legacy: true, minutes: minutesOf('solo'), title: plain(mat.solo.title) },
    mat.homework && { id: 'homework', step: 'home', tool: 'editor', legacy: true, title: plain(mat.homework.title) },
  ].filter(Boolean);

  const typing = slides.findIndex((s) => s.type === 'type');
  return {
    lesson: {
      id, name, title: L.title, legacy: true,
      skills: Object.keys(quiz.skills).map(sid),
      scenes,
      items: quiz.questions.map((q) => ({
        id: q.id, skill: sid(q.skill), type: q.type === 'multi' ? 'multi' : 'choice', text: q.text,
        ...(q.code ? { code: q.code } : {}), options: q.options, correct: q.correct, explain: q.explain, ...(q.slide ? { scene: q.slide } : {}),
      })),
      practice,
      // «Печатаем код» в объяснение не входит (SERVICE): презентация движка ставит его первым в практику (engine/kit/deck.js)
      ...(typing >= 0 ? { typing: { at: typing, minutes: Number(slides[typing].minutes) || 0 } } : {}),
    },
    skills: Object.entries(quiz.skills).map(([key, title]) => ({ id: sid(key), title, kind: 'rule', needs: [], legacy: true })),
  };
}

// ───────── Банки итоговых тестов (engine/banks) → запас заданий для тестирований: без текстов, только что нужно планировщику
const TRACK = { 'HTML&CSS': 'html', HTML: 'html', Git: 'git', JS: 'js', TS: 'ts', React: 'react', Node: 'node', Nest: 'nest' };
const pad = (n) => String(n).padStart(2, '0');
// «JS 12–13», «React 8, 17–18», 5 → ['js/12', 'js/13']
export function topicLessons(lesson, track) {
  const m = /^([A-Za-z&]+)\s+(.+)$/.exec(String(lesson));
  const t = m ? TRACK[m[1]] : track, list = m ? m[2] : String(lesson);
  return list.split(',').flatMap((part) => {
    const [a, b] = part.trim().split(/[–-]/).map(Number);
    return Array.from({ length: (b || a) - a + 1 }, (_, i) => `${t}/${pad(a + i)}`);
  });
}

// map: привязка банка к навыкам курса (courses/<курс>/exam-skills.json): умение банка → навык, вопрос → навык, критерий задачи → навык.
// Вопрос без своей записи берёт навык своего умения. По этим записям итог тестирования идёт в те же навыки, что и уроки
export function examPool(exams, levels, map = {}) {
  const pool = [], bySkill = map.skills || {}, byQuestion = map.questions || {}, byCheck = map.checks || {};
  for (const b of exams.filter((x) => !x.legacy && !x.kit)) { // тестирования курса сами собраны из этих банков
    for (const q of [...b.questions, ...b.practice]) {
      if (q.retired) continue;
      const topic = b.topicById[q.topic];
      const checks = q.type === 'code' ? Object.fromEntries((q.checks || []).map((c) => [c.id, byCheck[`${b.id}:${q.id}:${c.id}`] ?? bySkill[`${b.id}:${b.skillOfCheck(q.id, c.id)}`]]).filter(([, v]) => v)) : null;
      const skills = checks ? [...new Set(Object.values(checks))] : [byQuestion[`${b.id}:${q.id}`] ?? bySkill[`${b.id}:${b.skillsOfQuestion(q.id)[0]}`]].filter(Boolean);
      pool.push({
        ...(skills.length ? { skills } : {}), ...(checks ? { checks } : {}),
        id: `${b.id}:${q.id}`, bank: b.id, topic: `${b.id}:${q.topic}`, topicTitle: topic.title, lessons: topicLessons(topic.lesson, b.tracks[0]),
        kind: q.type === 'code' ? 'task' : 'question', level: q.level, minutes: q.minutes || levels[q.level].minutes, ...(q.reserve ? { reserve: true } : {}),
        // у задачи на код критерии могут относиться к другим темам: их уроки тоже должны быть пройдены к тестированию
        ...(q.type === 'code' ? { needs: [...new Set((q.checks || []).filter((c) => c.topic && c.topic !== q.topic).flatMap((c) => topicLessons(b.topicById[c.topic].lesson, b.tracks[0])))], title: q.title } : {}),
      });
    }
  }
  return pool;
}
