// Презентация урока, собранная движком (docs/ENGINE-TZ.md, раздел 4): что показывать и в каком порядке.
// Порядок по формуле урока: обложка → объяснение → тест → перерыв → практика → итог.
// Вид слайдов один: его рисует движок презентаций (course/engine/engine.js), меняется только содержимое.
//   сцена старой презентации идёт по номеру своего слайда (at); сцена нового стандарта несёт данные слайда сама;
//   слайды «Тест», «Перерыв» и задания практики нового стандарта собираются здесь: задание со списком шагов, перерыв с таймером.
import { lessonPlan } from './plan.js';

const ENGINE = new Set(['skills', 'role', 'must', 'at', 'core', 'from', 'item', 'discuss']); // поля движка: слайду они не нужны
export const slideOf = (scene) => ({ tag: scene.id, ...Object.fromEntries(Object.entries(scene).filter(([k]) => !ENGINE.has(k))) });
export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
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

// подпись слайда говорит классу, как идёт работа (26.11, Кирилл: «подсказки, зачем они и их выделение?»: слово «с подсказками»
// на слайде ничего не объясняло). Ступень в данных называется по-прежнему: guided, solo, home
const STEP = {
  guided: ['практика · по шагам', 'Каждый делает сам, шаг за шагом. Сделали шаг: сверились.'],
  solo: ['практика · сам', 'То же, но своё и самостоятельно.'],
  home: ['дома', 'К следующему уроку.'],
};
// Адрес режима урока в кабинете ученика: сначала тест урока, после него практика по навыкам урока (server/services/learn.js)
const trainUrl = (lessonId) => '/me/#/train/' + lessonId;
// практика урока в тренажёре: набор упражнений, где код собирают и пишут (engine/kit/queue.js, lessonPractice)
const LADDER = [['build', 'Собрать код из кусочков, вставить пропуски, расставить отступы'], ['write', 'Написать код самому']];
// Задание практики нового стандарта: шаги списком, справа кнопка перехода, «готово, когда» и таймер. У задания с подсказками шаги идут по одному.
// Задание в тренажёре (tools: kind trainer): шагов у него нет, упражнения по навыкам урока раздаёт движок; на слайде ступени лестницы
// и сколько упражнений на каждой, кнопка «Открыть тренажёр».
function taskSlide(pack, lesson, t, skip = new Set()) {
  const steps = (t.steps || []).map((st) => (typeof st === 'string' ? st : st.do));
  // ссылка шага: сайт или файл, который нужен ученику именно на этом шаге (скачать редактор, скачать материалы)
  const links = (t.steps || []).map((st) => (typeof st === 'object' && st.link) || null);
  // на ознакомительном занятии домашнее задание по желанию (2.10)
  const free = lesson.intro && t.step === 'home';
  const base = { type: 'task', tag: free ? 'дома · по желанию' : STEP[t.step][0], section: 'Практика', minutes: t.minutes || 0, title: t.title, lead: free ? 'По желанию: в первую неделю домашнее задание не обязательно.' : STEP[t.step][1] };
  if (pack.tools?.[t.tool]?.kind !== 'trainer') {
    return { ...base, list: steps.length ? steps : [t.title], ...(links.some(Boolean) ? { links } : {}), ...(t.check ? { check: t.check } : {}), ...(t.link ? { go: t.link } : {}), ...(t.step === 'guided' && steps.length > 1 ? { steps: steps.length } : {}) };
  }
  if (t.step === 'home') return { ...base, lead: free ? base.lead : 'Навык считается подтверждённым, когда ответили верно сами и с первой попытки.', list: [`Тренажёр в кабинете: ${pack.daily.minutes} минут в день`, 'Упражнения по навыкам урока приходят сами, по порядку'], go: ['Открыть тренажёр', '/me/#/train'] };
  const mine = new Set((t.skills?.length ? t.skills : lesson.skills).filter((id) => !skip.has(id))); // без навыков, которые сегодня не объяснили
  const items = lesson.items.map((id) => pack.items[id]).filter((it) => mine.has(it.skill));
  return { ...base, lead: 'Каждый сам, на телефоне. Ошиблись: прочитайте объяснение, упражнение вернётся ещё раз.',
    list: ['Что не получилось в тесте: ещё по одному вопросу с объяснением', ...LADDER.filter(([how]) => t.max !== 'build' || how === 'build').map(([how, text]) => [text, items.filter((it) => it.how === how).length]).filter(([, n]) => n).map(([text, n]) => `${text}: ${n}`)], // "max": "build": на этом занятии код не пишут
    check: 'Тренажёр показал «Практика урока закончена»', go: ['Открыть тренажёр', trainUrl(lesson.id)] };
}

export function deck(pack, lessonId, opts = {}) {
  if (!pack.lessons[lessonId]) return null;
  // Занятие это нарезка темы (docs/STANDARD.md, 2.6). from: навык, на котором группа остановилась: занятие собирается
  // только из оставшихся навыков темы: их слайды, их тест, их практика
  // Два слоя навыков (2.9). part: 'core' первое занятие урока, только обязательные навыки (так по умолчанию);
  // 'extra' второе занятие, дополнительные навыки; 'all' весь урок подряд
  const whole = pack.lessons[lessonId], isExtra = (id) => !!pack.skills[id]?.extra, layered = whole.skills.some(isExtra);
  const side = opts.part === 'extra' || opts.part === 'all' ? opts.part : 'core';
  // учитель может поставить в первое занятие отдельные дополнительные навыки (opts.extras): вместе с ними идут дополнительные, на которых они стоят
  const picked = new Set();
  const pick = (id) => { if (!isExtra(id) || picked.has(id) || !whole.skills.includes(id)) return; picked.add(id); for (const n of pack.skills[id].needs) pick(n); };
  if (side === 'core') for (const id of opts.extras || []) pick(id);
  const layer = !layered || side === 'all' ? whole.skills : whole.skills.filter((id) => (side === 'extra') === isExtra(id) || picked.has(id));
  const at = opts.from && layer.includes(opts.from) ? layer.indexOf(opts.from) : 0, kept = layer.slice(at);
  const second = layered && side === 'extra';
  if (kept.length < whole.skills.length) {
    const keep = new Set(kept);
    const sliced = (ids) => whole.scenes.filter((s) => !(s.skills || []).length || s.skills.some((id) => ids.has(id)));
    let scenes = sliced(keep);
    if (second) {
      // второе занятие: закрепление и разбор ошибок по обязательным навыкам (на первом занятии их не показывают) и слайды,
      // которые относятся только к дополнительным навыкам. Слайд, который уже объяснял обязательный навык, второй раз не ставится
      const coreIds = new Set(whole.skills.filter((id) => !isExtra(id)));
      const left = new Set(sliced(coreIds).filter((s) => !s.must && s.role !== 'sum' && s.role !== 'recall').map((s) => s.id));
      scenes = whole.scenes.filter((s) => left.has(s.id) || s.role === 'sum' || ((s.skills || []).length && s.skills.every((id) => keep.has(id))));
    }
    // первое занятие урока, у которого есть второе: только главное объяснение, время отдано практике
    const part = { ...whole, skills: kept, scenes, items: whole.items.filter((id) => keep.has(pack.items[id].skill)), ...(layered && side === 'core' ? { mainOnly: true } : {}) };
    pack = { ...pack, lessons: { ...pack.lessons, [lessonId]: part } };
  }
  const lesson = pack.lessons[lessonId];
  const plan = lessonPlan(pack, lessonId, opts);
  const f = pack.lesson, from = lesson.deck || (lesson.legacy ? lesson.id : null);
  // минуты заданий на уроке приводятся к времени практики этого урока: в сумме ровно столько, сколько осталось после объяснения
  // на втором занятии теста нет: его время отдано практике (своя страница). Расклад: объяснение, перерыв, практика
  const parts = second ? [plan.timeline.parts[0], plan.timeline.parts[2], { kind: 'practice', minutes: Math.round((f.minutes - plan.timeline.parts[0].minutes - f.break) * 10) / 10 }] : plan.timeline.parts;
  // задания: на первом занятии все, кроме заданий второго ("part": "extra"); на втором самостоятельные и своя страница
  const given = parts.at(-1).minutes, raw = plan.practice.steps.flatMap((x) => x.tasks).filter((t) => (second ? t.part === 'extra' || t.step === 'solo' : t.part !== 'extra'));
  const planned = raw.filter((t) => t.step !== 'home').reduce((a, t) => a + (t.minutes || 0), 0);
  const tasks = raw.map((t) => (t.step !== 'home' && t.minutes && planned ? { ...t, minutes: Math.round((t.minutes * given) / planned) } : t));
  // Слайд теста: явная кнопка перехода (25.11, Кирилл: «тест надо, чтобы прям явная кнопка для перехода на него была»).
  // У старого урока тест открывается по его ссылке; у урока нового стандарта это режим урока в кабинете ученика
  const test = {
    type: 'task', tag: 'тест', section: 'Тест', minutes: f.test,
    title: `Тест урока: <em>${f.test} минут</em>`,
    lead: lesson.intro ? 'Это знакомство, а не проверка. Ошиблись: прочитайте объяснение, в счёт ошибка не идёт.' : 'Каждый отвечает сам, с телефона. Это проверка для себя: что понято, а что повторить.',
    list: ['Откройте тест на телефоне: кнопка справа или код для камеры', 'Отвечайте сами, без подсказок соседа', 'После ответа прочитайте объяснение'],
    checkTitle: 'Как считается',
    check: lesson.intro ? 'Верный ответ идёт в навыки. Ошибка на первой неделе ничего не отнимает' : from ? 'Первая попытка идёт в навыки. Ответ наугад придётся подтверждать заново' : `Упражнений: ${plan.test.items.length}, на каждый навык урока. Первая попытка идёт в навыки`,
    go: ['Открыть тест урока', from ? `/quiz/?lesson=${from}` : trainUrl(lesson.id)],
  };
  // Перерыв: на слайде только большой таймер и время возвращения (26.11, Кирилл: «чтобы не было Дальше/Главное. Нужно, чтобы был таймер»)
  const rest = {
    type: 'rest', tag: 'перерыв', section: 'Перерыв', minutes: f.break,
    title: `Перерыв: <em>${f.break} минут</em>`,
    lead: 'Встаньте, отойдите от экрана, попейте воды.',
  };
  // урок без старой презентации: обложку и итог тоже делает движок. На обложке список главных навыков урока (у каждого вопрос,
  // на который он отвечает), в итоге те же навыки с ответом одной строкой и название следующего урока по карте курса.
  // понятие, которое сегодня не объяснят (учитель сократил объяснение, оно ушло в «продолжим на следующем уроке»), с обложки и из итога уходит
  const cut = new Set(plan.presentation.cut);
  // на обложке и в итоге главные понятия занятия: то, что объясняют слайды. Навык, которому учит задание по шагам (установить редактор), туда не идёт
  const explained = new Set(lesson.scenes.flatMap((s) => s.skills || []));
  const heads = from ? [] : lesson.skills.map((id) => pack.skills[id]).filter((s) => s && !s.of && !cut.has(s.id) && explained.has(s.id));
  const next = pack.roadmap[pack.roadmap.findIndex((p) => p.kind === 'lesson' && p.lesson === lesson.id) + 1];
  const nextName = next?.kind === 'lesson' ? `${pack.lessons[next.lesson].name}. ${pack.lessons[next.lesson].title}` : next?.kind === 'exam' ? pack.exams[next.exam].title : '';
  const cover = from ? lesson.cover : { kit: true, ...(lesson.cover || {}), skills: heads.map((s) => [s.title, s.about || '']) };
  const end = from ? lesson.end : { kit: true, ...(lesson.end || {}), items: heads.filter((s) => s.gist).map((s) => [s.title, s.gist, s.about || '']), ...(nextName ? { next: nextName } : {}) };
  // у слайда из карточки навыка подписано, какой это навык (atom): «Состав урока» показывает такой урок по навыкам
  const ref = (s) => { const r = refOf(pack, s), name = (lesson.built || s.from) && pack.skills[s.skills?.[0]]?.title; return r && name ? { ...r, atom: name } : r; };
  // навыки, которым учит практика по шагам: слайдов объяснения у них нет
  const shown = new Set(lesson.scenes.flatMap((s) => s.skills || []));
  const byHand = lesson.built ? lesson.skills.filter((id) => !shown.has(id)).map((id) => pack.skills[id].title) : [];
  // rest в plan: с какого навыка продолжить на следующем занятии, если тему не успели
  // как собран урок: расклад 90 минут и причины решений движка (для списка «Состав урока» в презентации)
  const extras = whole.skills.filter(isExtra).length;
  const why = [
    ...(at > 0 ? [`Продолжение темы: занятие начинается с навыка «${pack.skills[opts.from].title}». Навыков темы пройдено раньше: ${at}.`] : []), ...(opts.why || []), ...plan.why,
    ...(picked.size ? [`В занятие добавлены дополнительные навыки: ${[...picked].map((id) => `«${pack.skills[id].title}»`).join(', ')}.`] : []),
    ...(layered && side === 'core' ? [`Первое занятие урока: обязательные навыки. Дополнительных навыков ${extras}: они для второго занятия, если группа идёт подробно.`] : []),
    // «своя страница» есть только там, где у урока записано задание второго занятия ("part": "extra"); иначе практика это самостоятельное задание
    ...(second ? [`Второе занятие урока: то, что не вошло в первое, дополнительные навыки (${extras}) и ${raw.some((t) => t.part === 'extra') ? 'своя страница' : 'самостоятельное задание'}. Теста нет: его время отдано практике.`] : [])];
  // повторение, для которого слайда нет (объяснение лежит в старой презентации другого урока): время оставлено, учитель повторяет сам
  // заданий на уроке больше, чем времени практики: минуты сжаты, учитель должен это видеть
  if (planned > given) why.push(`Задания практики рассчитаны на ${planned} мин, а практике остаётся ${given}: время заданий сжато. Что не успели на уроке, остаётся на дом.`);
  const bare = (key) => [...new Set(plan.presentation.scenes.filter((s) => s[key] && !ref(s)).map((s) => `«${pack.skills[s.skills[0]]?.title || s.title}»`))].join(', ');
  if (bare('from')) why.push(`Слайда для повторения нет: ${bare('from')}. Объяснение лежит в старой презентации другого урока. Повторите у доски: время на это оставлено.`);
  if (bare('item')) why.push(`Вопроса на слайде нет: ${bare('item')}. У навыка нет упражнения с выбором ответа. Задайте вопрос устно: время на это оставлено.`);
  return {
    lesson: lesson.id, from, plan,
    meta: { track: lesson.track, n: lesson.n, title: lesson.title, ...(cover ? { cover } : {}), ...(end ? { end } : {}),
      plan: { parts, why, skills: lesson.skills.length - cut.size, heads: lesson.skills.filter((id) => !pack.skills[id]?.of && !cut.has(id) && (from || explained.has(id))).length, built: !!lesson.built,
        ...(byHand.length ? { byHand } : {}), ...(plan.presentation.cut.length ? { rest: plan.presentation.cut[0] } : {}), ...(picked.size ? { picked: [...picked] } : {}), ...(opts.group ? { group: opts.group } : {}), ...(opts.notReady?.length ? { notReady: opts.notReady } : {}) } },
    slides: [
      { cover: true },
      ...plan.presentation.scenes.map(ref).filter(Boolean),
      ...(second ? [] : [{ slide: test }]), { slide: rest },
      ...tasks.map((t) => (t.legacy ? { practice: t.id, minutes: t.minutes } : { slide: taskSlide(pack, lesson, t, cut) })), // у старого задания слайд практики уже есть: «вместе» и «сам»
      ...plan.closing.map(ref).filter(Boolean), // итог (шпаргалка, словарь): после практики, в минуты объяснения не входит
      { end: true },
    ],
  };
}
