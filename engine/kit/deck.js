// Презентация урока, собранная движком (docs/ENGINE-TZ.md, раздел 4): что показывать и в каком порядке.
// Порядок по формуле урока: обложка → объяснение → тест → перерыв → практика → итог.
// Вид слайдов один: его рисует движок презентаций (course/engine/engine.js), меняется только содержимое.
//   сцена старой презентации идёт по номеру своего слайда (at); сцена нового стандарта несёт данные слайда сама;
//   слайды «Тест», «Перерыв» и задания практики нового стандарта собираются здесь, в том же виде «теория с окном».
import { lessonPlan } from './plan.js';

const ENGINE = new Set(['skills', 'role', 'must', 'at', 'core', 'from', 'item', 'discuss']); // поля движка: слайду они не нужны
const slideOf = (scene) => ({ tag: scene.id, ...Object.fromEntries(Object.entries(scene).filter(([k]) => !ENGINE.has(k))) });
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const RECALL = ['Вспомнить', 'Вспомнить: обсудите в парах'];
// Сцена плана → что показать. Сцена старой презентации идёт по номеру своего слайда. «Мостик» (навык из другого урока):
// показать можно сцену, собранную из карточки навыка (её слайд лежит в пакете), и вопрос из упражнения с выбором ответа;
// слайд старой презентации другого урока сюда не перенести: такой «мостик» остаётся в плане учителя, но без слайда.
function refOf(pack, s) {
  if (s.at !== undefined) return { at: s.at, minutes: s.minutes };
  if (s.from) {
    const src = pack.lessons[s.from.lesson]?.scenes.find((x) => x.id === s.from.scene);
    return src && src.at === undefined && src.type ? { slide: { ...slideOf(src), tag: RECALL[s.discuss ? 1 : 0], minutes: s.minutes } } : null;
  }
  if (s.item) {
    const it = pack.items[s.item];
    return it && it.type === 'choice' ? { slide: { type: 'quiz', tag: RECALL[1], section: pack.skills[it.skill]?.title || '', minutes: s.minutes, title: esc(s.title || ''), question: it.text, choices: it.options, correct: it.correct, explain: it.explain, ...(it.code ? { code: it.code, lang: it.lang } : {}) } } : null;
  }
  return { slide: slideOf(s) };
}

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
  // понятие, которое сегодня не объяснят (учитель сократил объяснение, оно ушло в «продолжим на следующем уроке»), с обложки и из итога уходит
  const cut = new Set(plan.presentation.cut);
  const heads = from ? [] : lesson.skills.map((id) => pack.skills[id]).filter((s) => s && !s.of && !cut.has(s.id));
  const next = pack.roadmap[pack.roadmap.findIndex((p) => p.kind === 'lesson' && p.lesson === lesson.id) + 1];
  const nextName = next?.kind === 'lesson' ? `${pack.lessons[next.lesson].name}. ${pack.lessons[next.lesson].title}` : next?.kind === 'exam' ? pack.exams[next.exam].title : '';
  const cover = from ? lesson.cover : { kit: true, ...(lesson.cover || {}), skills: heads.map((s) => [s.title, s.about || '']) };
  const end = from ? lesson.end : { kit: true, ...(lesson.end || {}), items: heads.filter((s) => s.gist).map((s) => [s.title, s.gist]), ...(nextName ? { next: nextName } : {}) };
  // у слайда из карточки навыка подписано, какой это навык (atom): «Состав урока» показывает такой урок по навыкам
  const ref = (s) => { const r = refOf(pack, s), name = (lesson.built || s.from) && pack.skills[s.skills?.[0]]?.title; return r && name ? { ...r, atom: name } : r; };
  // навыки, которым учит практика по шагам: слайдов объяснения у них нет
  const shown = new Set(lesson.scenes.flatMap((s) => s.skills || []));
  const byHand = lesson.built ? lesson.skills.filter((id) => !shown.has(id)).map((id) => pack.skills[id].title) : [];
  // как собран урок: расклад 90 минут и причины решений движка (для списка «Состав урока» в презентации)
  const why = [...(opts.why || []), ...plan.why];
  // повторение, для которого слайда нет (объяснение лежит в старой презентации другого урока): время оставлено, учитель повторяет сам
  const bare = (key) => [...new Set(plan.presentation.scenes.filter((s) => s[key] && !ref(s)).map((s) => `«${pack.skills[s.skills[0]]?.title || s.title}»`))].join(', ');
  if (bare('from')) why.push(`Слайда для повторения нет: ${bare('from')}. Объяснение лежит в старой презентации другого урока. Повторите у доски: время на это оставлено.`);
  if (bare('item')) why.push(`Вопроса на слайде нет: ${bare('item')}. У навыка нет упражнения с выбором ответа. Задайте вопрос устно: время на это оставлено.`);
  return {
    lesson: lesson.id, from, plan,
    meta: { track: lesson.track, n: lesson.n, title: lesson.title, ...(cover ? { cover } : {}), ...(end ? { end } : {}),
      plan: { parts: plan.timeline.parts, why, skills: lesson.skills.length - cut.size, heads: lesson.skills.filter((id) => !pack.skills[id]?.of && !cut.has(id)).length, built: !!lesson.built,
        ...(byHand.length ? { byHand } : {}), ...(opts.group ? { group: opts.group } : {}), ...(opts.notReady?.length ? { notReady: opts.notReady } : {}) } },
    slides: [
      { cover: true },
      ...plan.presentation.scenes.map(ref).filter(Boolean),
      { slide: test }, { slide: rest },
      ...tasks.map((t) => (t.steps || !from ? { slide: taskSlide(t) } : { practice: t.id, minutes: t.minutes })), // у старого урока слайд практики уже есть: «вместе» и «сам»
      ...plan.closing.map(ref).filter(Boolean), // итог (шпаргалка, словарь): после практики, в минуты объяснения не входит
      { end: true },
    ],
  };
}
