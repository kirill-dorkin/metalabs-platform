// Урок повторения после тестирования (docs/ENGINE-TZ.md, раздел 9): презентацию собирает движок по итогам группы.
// По каждому слабому навыку: вопрос, в котором ошибались чаще всего → экраны урока, где это объясняли → новый вопрос.
import { MASTERY, EXPLAINS, ITEM_MINUTES, strength, median, sum, round1 } from './standard.js';
import { frame, timeline } from './plan.js';
import { pickItem } from './queue.js';
import { slideOf, esc } from './deck.js';

const POINTS = 1; // слайд навыка «что умеем, где ошибаются, у группы N%»: одна минута, как у слайда «points» в reviewDeck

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
    // на экране класс голосует: подходят только вопросы с выбором ответа
    const quick = lesson.items.map((i) => pack.items[i]).filter((it) => it.skill === id && it.type === 'choice' && strength(it.how) <= strength('build'));
    const worst = [...quick].sort((a, b) => rate(a) - rate(b))[0];
    const again = quick.find((it) => it !== worst);
    const teach = lesson.scenes.filter((s) => s.must && EXPLAINS.has(s.role) && s.skills.includes(id));
    // действие класса после темы, как в уроке (28.11, уровень TypeScript #1: вопрос до, тема, действие после): «Заполните пропуски»
    // или «Как думаете» той же темы из урока. Нет своего действия: второй вопрос с разбором
    const after = teach.length ? lesson.scenes.indexOf(teach[0]) : -1;
    const scene = (s) => ({ kind: 'scene', lesson: lesson.id, scene: s.id, role: s.role, minutes: round1(s.minutes * pace), title: s.title });
    // действие ищется в теме урока: от первого слайда темы до следующей темы. Вопрос «Как думаете» следующей темы не берётся;
    // «Заполните пропуски» между двумя слайдами темы (Git #3) берётся. Сначала про этот навык, «Заполните пропуски» первыми
    const tail = after < 0 ? [] : lesson.scenes.slice(after + 1);
    const until = tail.findIndex((s) => EXPLAINS.has(s.role) && !teach.includes(s));
    const acts = (until < 0 ? tail : tail.slice(0, until)).filter((s) => ['try', 'guess', 'quiz'].includes(s.type) && (s.role === 'check' || (s.role === 'hook' && s.skills.includes(id))))
      .sort((a, b) => (b.skills.includes(id) - a.skills.includes(id)) || ((a.type === 'try' ? 0 : 1) - (b.type === 'try' ? 0 : 1)));
    const act = acts[0] || (after < 0 ? null : lesson.scenes.slice(after + 1).find((s) => s.role === 'check' && s.skills.includes(id) && ['try', 'guess', 'quiz'].includes(s.type)));
    // вопрос до темы: где группа ошибалась чаще всего; нет вопроса с выбором: «Как думаете» той же темы из урока
    const hook = !worst && after >= 0 ? lesson.scenes.slice(0, after).reverse().find((s) => s.role === 'hook' && s.skills.includes(id)) : null;
    const scenes = [
      worst ? { kind: 'item', item: worst.id, role: 'hook', minutes: ask } : hook && scene(hook),
      ...teach.map(scene),
      act ? scene(act) : again && { kind: 'item', item: again.id, role: 'check', minutes: ask },
    ].filter(Boolean);
    // + слайд «что умеем, где ошибаются, у группы N%»: минута на него тоже из 40
    return { skill: id, title: skill.title, lesson: lesson.id, percent: Math.round(share(id) * 100), minutes: round1(POINTS + sum(scenes.map((s) => s.minutes))), scenes, taught: teach.length > 0 };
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
    if (it && used + it.minutes <= pack.lesson.test) { test.push(it.id); used += it.minutes; }
  }

  // практика: у каждого ученика свой набор по его ошибкам, сколько помещается во время практики
  const personal = {};
  for (const [sid, list] of Object.entries(students)) {
    const mine = [];
    let m = 0;
    for (const id of list) {
      const it = pack.skills[id] && pickItem(pack, id, 'write', { rand: () => 0 });
      if (it && m + it.minutes <= tl.parts.at(-1).minutes) { mine.push(it.id); m += it.minutes; }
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
    practice: { minutes: tl.parts.at(-1).minutes, personal },
    reserve: hard.length ? { minutes: round1(sum(hard.map((b) => b.minutes))), skills: hard.map((b) => b.skill) } : null,
    why,
  };
}

// Презентация урока повторения (docs/STANDARD.md, 2.12; уровень TypeScript #1, 28.11: «И что бы такого же качества для повторения
// после тестирования презентация собиралась»). Обложка: слабые навыки и процент группы. По каждому навыку как тема урока:
// слайд «что умеем, где ошибаются, у группы N%», вопрос голосованием там, где группа ошибалась чаще всего (до объяснения),
// слайды темы из самого урока (код с подсветкой по строкам) и действие класса из того же урока («Заполните пропуски»);
// у навыка без своего действия второй вопрос. Потом практика по своим ошибкам в тренажёре и итог «Что мы прошли».
// Слайд урока лежит в его файле презентации: здесь только ссылка { ref: { deck, at } }, сам слайд берёт страница
// (server/services/learn.js, reviewDeckScript: файлы уроков подключаются рядом)
// plan: то, что вернул reviewPlan
export function reviewDeck(pack, plan) {
  const blocks = plan.presentation.blocks;
  const ask = askMinutes(pack);
  const quiz = (it, tag, lead) => ({ slide: { type: 'quiz', vote: true, tag, section: pack.skills[it.skill].title, minutes: ask, title: esc(pack.skills[it.skill].title), ...(lead ? { lead } : {}),
    question: it.text, choices: it.options, correct: it.correct, explain: it.explain, ...(it.code ? { code: it.code, ...(it.lang ? { lang: it.lang } : {}), file: 'код' } : {}),
    notes: tag === 'как думаете' ? 'Голосование до объяснения. Не говорите ответ: после объяснения вернёмся к нему.' : 'Голосование. Если разброс: минута с соседом и переголосовать.' } });
  const slides = [{ cover: true }];
  blocks.forEach((b, k) => {
    const s = pack.skills[b.skill], lesson = pack.lessons[b.lesson];
    const cards = [['Что умеем', s.can || s.title], ...(s.trap ? [['Где ошибаются', s.trap]] : []), ['У группы', `${b.percent}% верных ответов`]];
    slides.push({ slide: { type: 'points', tag: `навык ${k + 1} из ${blocks.length}`, section: s.title, minutes: POINTS, title: `${esc(s.title)}: <em>${b.percent}%</em> верных`, cards, steps: cards.length,
      notes: `Урок ${lesson.name}. Прочитайте, где ошибаются, и спросите: «кто узнал свою ошибку?»` } });
    for (const sc of b.scenes) {
      if (sc.kind === 'item') { const it = pack.items[sc.item]; if (it?.type === 'choice') slides.push(quiz(it, sc.role === 'hook' ? 'как думаете' : 'проверка', sc.role === 'hook' ? `Здесь группа ошибалась чаще всего. Сначала свой ответ.` : '')); continue; }
      const src = pack.lessons[sc.lesson]?.scenes.find((x) => x.id === sc.scene);
      if (!src) continue;
      // подпись слайда темы: из какого урока (номер темы того урока здесь ничего не говорит)
      if (src.at !== undefined) slides.push({ ref: { deck: pack.lessons[sc.lesson].deck || sc.lesson, at: src.at, skill: b.skill, ...(EXPLAINS.has(src.role) ? { tag: `тема урока ${lesson.name}` } : {}) }, minutes: sc.minutes });
      else if (src.type) slides.push({ slide: { ...slideOf(src), minutes: sc.minutes } });
    }
  });
  // практика: у каждого свои упражнения по своим ошибкам (reviewPlan, practice.personal) в тренажёре
  slides.push({ slide: { type: 'task', tag: 'практика · по своим ошибкам', section: 'Практика', minutes: plan.timeline.parts.at(-1).minutes, title: 'Практика: <em>каждый по своим ошибкам</em>',
    lead: 'Каждый сам, на телефоне или компьютере. Тренажёр даёт упражнения по навыкам, где вы ошибались.',
    list: ['Откройте тренажёр в кабинете', 'Сначала идут навыки, где вы ошибались: тренажёр выбирает их сам', 'Ошиблись: прочитайте объяснение, упражнение вернётся ещё раз'],
    checkTitle: 'Готово, когда', check: 'Тренажёр показал, что на сегодня всё', go: ['Открыть тренажёр', '/me/train'],
    notes: 'Ходите по классу: у каждого свои упражнения. Где многие застряли, вернитесь к слайду этого навыка.' } });
  slides.push({ end: true });
  // оформление и подпись вкладки берутся от блока, который проверяло тестирование: «HTML&CSS #1. Повторение»
  const block = pack.lessons[pack.exams[plan.exam.id]?.lessons.at(-1)] || pack.lessons[blocks[0]?.lesson];
  return {
    meta: {
      // тема на обложке (docs/STANDARD.md §2.6.1): «Повторение:» и что проверяло тестирование, вторая строка цветом
      track: block?.track, n: plan.part, title: `Повторение: ${String(plan.exam.title).replace(/^Тестирование \d+\.\s*/, '')}`,
      cover: { kit: true, over: 'Повторение', h1: plan.exam.title, sub: plan.why[0], skills: blocks.map((b) => [b.title, `${b.percent}% верных`]) },
      // главное по навыку одной строкой: из цели урока, тема которой на слайде (страница подставит), иначе «что умеем»
      end: { kit: true, h1: 'Что мы повторили', p: 'Каждый навык из списка разобран. Что осталось слабым, уходит ученикам в личную тренировку.', items: blocks.map((b) => [b.title, pack.skills[b.skill].can || '']) },
      plan: { parts: plan.timeline.parts, why: plan.why, skills: blocks.length, heads: blocks.length, built: true },
    },
    skills: blocks.map((b) => b.skill),
    slides,
  };
}
