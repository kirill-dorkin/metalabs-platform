// Презентация урока, собранная движком (docs/ENGINE-TZ.md, раздел 4): что показывать и в каком порядке.
// Порядок по формуле урока: обложка → объяснение → тест → перерыв → практика → итог.
// Вид слайдов один: его рисует движок презентаций (course/engine/engine.js), меняется только содержимое.
//   сцена старой презентации идёт по номеру своего слайда (at); сцена нового стандарта несёт данные слайда сама;
//   слайды «Тест», «Перерыв» и задания практики нового стандарта собираются здесь, в том же виде «теория с окном».
import { lessonPlan } from './plan.js';

const ENGINE = new Set(['skills', 'role', 'must', 'at']); // поля движка: слайду они не нужны
const slideOf = (scene) => ({ tag: scene.id, ...Object.fromEntries(Object.entries(scene).filter(([k]) => !ENGINE.has(k))) });
const ref = (s) => (s.at !== undefined ? { at: s.at, minutes: s.minutes } : { slide: slideOf(s) });

const STEP = {
  guided: ['с подсказками', 'Каждый делает сам, шаг за шагом. Сделали шаг: сверились.'],
  solo: ['сам', 'То же, но своё и без подсказок.'],
  home: ['дома', 'К следующему уроку.'],
};
// Задание практики нового стандарта: шаги списком, справа «готово, когда» и таймер. У задания с подсказками шаги идут по одному.
const taskSlide = (t) => ({
  type: 'task', tag: STEP[t.step][0], section: 'Практика', minutes: t.minutes || 0,
  title: t.title, lead: STEP[t.step][1], list: t.steps || [t.title], ...(t.check ? { check: t.check } : {}),
  ...(t.step === 'guided' && (t.steps || []).length > 1 ? { steps: t.steps.length } : {}),
});

export function deck(pack, lessonId, opts = {}) {
  const lesson = pack.lessons[lessonId];
  if (!lesson) return null;
  const plan = lessonPlan(pack, lessonId, opts);
  const f = pack.lesson, from = lesson.deck || (lesson.legacy ? lesson.id : null);
  // минуты заданий на уроке приводятся к времени практики этого урока: в сумме ровно столько, сколько осталось после объяснения
  const given = plan.timeline.parts[3].minutes, raw = plan.practice.steps.flatMap((x) => x.tasks);
  const planned = raw.filter((t) => t.step !== 'home').reduce((a, t) => a + (t.minutes || 0), 0);
  const tasks = raw.map((t) => (t.step !== 'home' && t.minutes && planned ? { ...t, minutes: Math.round((t.minutes * given) / planned) } : t));
  const inClass = tasks.filter((t) => t.step !== 'home');
  const test = {
    type: 'theory', tag: 'тест', section: 'Тест', minutes: f.test,
    title: `Тест урока: <em>${f.test} минут</em>`,
    lead: 'Каждый отвечает сам, с телефона. Это проверка для себя: что понято, а что повторить.',
    lang: 'html', file: 'тест', codeTitle: 'Как проходит',
    code: '1. Откройте тест урока на телефоне\n2. Отвечайте сами, без подсказок соседа\n3. После ответа прочитайте объяснение',
    items: [
      [`Упражнений: ${plan.test.items.length}`, 'На каждый навык урока.', 'test — тест'],
      ['Первая попытка', 'Она идёт в навыки. Ответ наугад придётся подтверждать заново.', 'first attempt — первая попытка'],
    ],
    // у старого урока тест открывается по своей ссылке; у урока нового стандарта ссылки пока нет
    ...(from === lesson.id ? { links: [['Открыть тест урока', `/quiz/?lesson=${lesson.id}`]] } : {}),
  };
  const rest = {
    type: 'theory', tag: 'перерыв', section: 'Перерыв', minutes: f.break,
    title: `Перерыв: <em>${f.break} минут</em>`,
    lead: 'Встаньте, отойдите от экрана, попейте воды.',
    lang: 'html', file: 'после перерыва', codeTitle: 'Дальше',
    code: inClass.map((t, i) => `${i + 1}. ${t.title}${t.minutes ? ` · ${t.minutes} мин` : ''}`).join('\n') || 'Практика',
    items: [['После перерыва', `Самостоятельная практика: ${plan.timeline.parts[3].minutes} минут.`, 'practice — практика']],
  };
  // урок без старой презентации: обложку и итог тоже делает движок. На обложке список главных навыков урока (у каждого вопрос,
  // на который он отвечает), в итоге те же навыки с ответом одной строкой и название следующего урока по карте курса.
  const heads = from ? [] : lesson.skills.map((id) => pack.skills[id]).filter((s) => s && !s.of);
  const next = pack.roadmap[pack.roadmap.findIndex((p) => p.kind === 'lesson' && p.lesson === lesson.id) + 1];
  const nextName = next?.kind === 'lesson' ? `${pack.lessons[next.lesson].name}. ${pack.lessons[next.lesson].title}` : next?.kind === 'exam' ? pack.exams[next.exam].title : '';
  const cover = from ? lesson.cover : { kit: true, ...(lesson.cover || {}), skills: heads.map((s) => [s.title, s.about || '']) };
  const end = from ? lesson.end : { kit: true, ...(lesson.end || {}), items: heads.filter((s) => s.gist).map((s) => [s.title, s.gist]), ...(nextName ? { next: nextName } : {}) };
  return {
    lesson: lesson.id, from, plan,
    meta: { track: lesson.track, n: lesson.n, title: lesson.title, ...(cover ? { cover } : {}), ...(end ? { end } : {}) },
    slides: [
      { cover: true },
      ...plan.presentation.scenes.map(ref),
      { slide: test }, { slide: rest },
      ...tasks.map((t) => (t.steps || !from ? { slide: taskSlide(t) } : { practice: t.id, minutes: t.minutes })), // у старого урока слайд практики уже есть: «вместе» и «сам»
      ...plan.closing.map(ref), // итог (шпаргалка, словарь): после практики, в минуты объяснения не входит
      { end: true },
    ],
  };
}
