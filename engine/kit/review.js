// Урок повторения после тестирования (docs/ENGINE-TZ.md, раздел 9): презентацию собирает движок по итогам группы.
// По каждому слабому навыку: вопрос, в котором ошибались чаще всего → экраны урока, где это объясняли → новый вопрос.
import { MASTERY, EXPLAINS, ITEM_MINUTES, strength, median, sum, round1 } from './standard.js';
import { frame, timeline } from './plan.js';
import { pickItem } from './queue.js';

// Сколько минут занимает вопрос на экране: медиана вопросов-сцен самого курса (числа не назначаем)
export function askMinutes(pack) {
  const m = median(Object.values(pack.lessons).flatMap((l) => l.scenes.filter((s) => (s.role === 'check' || s.role === 'recall') && s.minutes > 0).map((s) => s.minutes)));
  return m || ITEM_MINUTES.pick;
}

// results: итоги группы по навыкам { навык: { n: ответов, ok: верных } }
// items:   итоги по упражнениям { упражнение: { n, ok } } (чтобы найти вопрос, где ошибались чаще всего)
// students: слабые навыки каждого ученика { ученик: [навыки] } (личная практика)
//   part: какой из двух уроков повторения: первый берёт самые слабые навыки, второй следующие за ними
export function reviewPlan(pack, examId, { results = {}, items = {}, students = {}, pace = 1, part = 1 } = {}) {
  const exam = pack.exams[examId];
  if (!exam) return null;
  const f = frame(pack.lesson), ask = askMinutes(pack);
  const scope = [...exam.lessons, ...exam.again].flatMap((l) => pack.lessons[l]?.skills || []);
  const share = (id) => (results[id]?.n ? results[id].ok / results[id].n : null);
  const rate = (it) => (items[it.id]?.n ? items[it.id].ok / items[it.id].n : 1);
  const weak = scope.filter((id) => share(id) !== null && share(id) < MASTERY).sort((a, b) => share(a) - share(b) || results[b].n - results[a].n);

  const blocks = weak.map((id) => {
    const skill = pack.skills[id], lesson = pack.lessons[skill.lesson];
    const quick = lesson.items.map((i) => pack.items[i]).filter((it) => it.skill === id && strength(it.how) <= strength('build'));
    const worst = [...quick].sort((a, b) => rate(a) - rate(b))[0];
    const again = quick.find((it) => it !== worst);
    const teach = lesson.scenes.filter((s) => s.must && EXPLAINS.has(s.role) && s.skills.includes(id));
    const scenes = [
      worst && { kind: 'item', item: worst.id, role: 'hook', minutes: ask },
      ...teach.map((s) => ({ kind: 'scene', lesson: lesson.id, scene: s.id, role: s.role, minutes: round1(s.minutes * pace), title: s.title })),
      again && { kind: 'item', item: again.id, role: 'check', minutes: ask },
    ].filter(Boolean);
    return { skill: id, title: skill.title, lesson: lesson.id, percent: Math.round(share(id) * 100), minutes: round1(sum(scenes.map((s) => s.minutes))), scenes, taught: teach.length > 0 };
  });

  // сколько помещается в презентацию, от самого слабого; что не поместилось, уходит в личную тренировку
  const fill = (list) => { const t = [], rest = []; let m = 0; for (const b of list) { if (b.scenes.length && m + b.minutes <= f.presentationMax) { t.push(b); m += b.minutes; } else rest.push(b); } return [t, rest, m]; };
  let [taken, later, minutes] = fill(blocks);
  const first = taken;
  if (part === 2) [taken, later, minutes] = fill(later); // второй урок повторения: то, что не поместилось в первый
  const tl = timeline(pack.lesson, minutes);

  // тест: по разобранным навыкам, другие вопросы (не те, что были на экране)
  const shown = new Set(taken.flatMap((b) => b.scenes.filter((s) => s.kind === 'item').map((s) => s.item)));
  const test = [];
  let used = 0;
  for (const b of taken) {
    const it = pack.lessons[b.lesson].items.map((i) => pack.items[i]).find((x) => x.skill === b.skill && !shown.has(x.id) && strength(x.how) <= strength('build'));
    if (it && used + it.minutes <= f.test) { test.push(it.id); used += it.minutes; }
  }

  // практика: у каждого ученика свой набор по его ошибкам, сколько помещается во время практики
  const personal = {};
  for (const [sid, list] of Object.entries(students)) {
    const mine = [];
    let m = 0;
    for (const id of list) {
      const it = pack.skills[id] && pickItem(pack, id, 'write', { rand: () => 0 });
      if (it && m + it.minutes <= tl.parts[3].minutes) { mine.push(it.id); m += it.minutes; }
    }
    personal[sid] = mine;
  }

  // темы, которые не сдало больше половины группы и которые не поместились: повод для резервного урока
  const hard = later.filter((b) => b.percent < 50);
  const why = [];
  if (!weak.length) why.push(`Все навыки тестирования группа сдала на ${MASTERY * 100}% и выше: повторять нечего, урок можно отдать практике.`);
  else if (part === 2) why.push(`Навыков ниже ${MASTERY * 100}%: ${weak.length}. Первый урок повторения разобрал ${first.length} самых слабых, во второй поместилось ${taken.length}, оставшиеся ${later.length} уходят в личную тренировку.`);
  else why.push(`Навыков ниже ${MASTERY * 100}%: ${weak.length}. В презентацию поместилось ${taken.length} (от самого слабого), остальные ${later.length} идут на второй урок повторения и в личную тренировку.`);
  const blind = taken.filter((b) => !b.taught);
  if (blind.length) why.push(`Для навыков без экранов объяснения остаются только вопросы: ${blind.map((b) => b.title).join('; ')}.`);
  if (hard.length) why.push(`Не поместились навыки, которые не сдало больше половины группы: ${hard.map((b) => b.title).join('; ')}. Нужен резервный урок.`);
  return {
    exam: { id: exam.id, title: exam.title }, part,
    weak: weak.length, asked: scope.filter((id) => share(id) !== null).length, // сколько навыков ниже порога и по скольким у группы есть ответы
    timeline: tl,
    presentation: { minutes: round1(minutes), blocks: taken },
    later: later.map((b) => ({ skill: b.skill, title: b.title, percent: b.percent })),
    test: { minutes: round1(used), items: test },
    practice: { minutes: tl.parts[3].minutes, personal },
    reserve: hard.length ? { minutes: round1(sum(hard.map((b) => b.minutes))), skills: hard.map((b) => b.skill) } : null,
    why,
  };
}
