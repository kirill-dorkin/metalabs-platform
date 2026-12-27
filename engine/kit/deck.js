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
// Адрес режима урока в кабинете ученика: сначала вопросы по уроку (тест), после него практика по навыкам урока (server/services/learn.js)
const trainUrl = (lessonId) => '/me/train/' + lessonId;
// практика урока в тренажёре: набор упражнений, где код собирают и пишут (engine/kit/queue.js, lessonPractice)
const LADDER = [['build', 'Собрать код из кусочков, вставить пропуски, расставить отступы'], ['write', 'Написать код самому']];
// Задание практики нового стандарта: шаги списком, справа кнопка перехода, «готово, когда» и таймер. У задания с подсказками шаги идут по одному.
// Задание в тренажёре (tools: kind trainer): шагов у него нет, упражнения по навыкам урока раздаёт движок; на слайде ступени лестницы
// и сколько упражнений на каждой, кнопка «Открыть тренажёр».
function taskSlide(pack, lesson, t, skip = new Set()) {
  const steps = (t.steps || []).map((st) => (typeof st === 'string' ? st : st.do));
  // ссылка шага: сайт или файл, который нужен ученику именно на этом шаге (скачать редактор, скачать материалы)
  // архив домашнего задания на сайте больше не лежит: его выдаёт кабинет ученика после теста урока (22.12, SPEC.md §7.35)
  const links = (t.steps || []).map((st) => (typeof st === 'object' && st.link) || null).map((l) => (l && /\/materials\/homework(\.zip|\/)/.test(l[1]) ? ['Домашнее задание в кабинете', '/me/lesson/' + lesson.id] : l));
  // на ознакомительном занятии домашнее задание по желанию (2.10)
  const free = lesson.intro && t.step === 'home';
  // «своя страница» (own): своё дело, увлечение или сам ученик; страница растёт с каждым уроком, дома по желанию
  const base = { type: 'task', tag: t.own ? 'дома · своя страница' : free ? 'дома · по желанию' : STEP[t.step][0], section: 'Практика', minutes: t.minutes || 0, title: t.title,
    lead: t.own ? 'По желанию: ваша страница растёт с каждым уроком.' : free ? 'По желанию: в первую неделю домашнее задание не обязательно.' : STEP[t.step][1] };
  if (pack.tools?.[t.tool]?.kind !== 'trainer') {
    return { ...base, list: steps.length ? steps : [t.title], ...(links.some(Boolean) ? { links } : {}), ...(t.check ? { check: t.check } : {}), ...(t.link ? { go: t.link } : {}), ...(t.step === 'guided' && steps.length > 1 ? { steps: steps.length } : {}) };
  }
  if (t.step === 'home') return { ...base, lead: free ? base.lead : 'Навык считается подтверждённым, когда ответили верно сами и с первой попытки.', list: [`Тренажёр в кабинете: ${pack.daily.minutes} минут в день`, 'Упражнения по навыкам урока приходят сами, по порядку'], go: ['Открыть тренажёр', '/me/train'] };
  const mine = new Set((t.skills?.length ? t.skills : lesson.skills).filter((id) => !skip.has(id))); // без навыков, которые сегодня не объяснили
  const items = lesson.items.map((id) => pack.items[id]).filter((it) => mine.has(it.skill));
  return { ...base, lead: (lesson.intro ? 'Это знакомство, а не проверка. ' : 'Каждый сам, на телефоне. ') + 'Ошиблись: прочитайте объяснение, упражнение вернётся ещё раз.',
    list: [...(pack.lesson.testHome ? ['Сначала вопросы по уроку: что понято, а что повторить'] : []), 'Что не получилось в вопросах: ещё по одному с объяснением', ...LADDER.filter(([how]) => t.max !== 'build' || how === 'build').map(([how, text]) => [text, items.filter((it) => it.how === how).length]).filter(([, n]) => n).map(([text, n]) => `${text}: ${n}`)], // "max": "build": на этом занятии код не пишут
    check: 'Тренажёр показал «Практика урока закончена»', go: ['Открыть тренажёр', trainUrl(lesson.id)] };
}

export function deck(pack, lessonId, opts = {}) {
  if (!pack.lessons[lessonId]) return null;
  // Занятие это нарезка темы (docs/STANDARD.md, 2.6). from: навык, на котором группа остановилась: занятие собирается
  // только из оставшихся навыков темы: их слайды, их тест, их практика
  // Два слоя навыков (2.9). Урок это одно занятие (27.11, Кирилл: «идея со вторым занятием фигня»): обязательные навыки урока;
  // part: 'all' весь урок вместе с дополнительными навыками
  const whole = pack.lessons[lessonId], isExtra = (id) => !!pack.skills[id]?.extra, layered = whole.skills.some(isExtra);
  const side = opts.part === 'all' ? 'all' : 'core';
  // учитель может поставить в занятие отдельные дополнительные навыки (opts.extras): вместе с ними идут дополнительные, на которых они стоят
  const picked = new Set();
  const pick = (id) => { if (!isExtra(id) || picked.has(id) || !whole.skills.includes(id)) return; picked.add(id); for (const n of pack.skills[id].needs) pick(n); };
  if (side === 'core') for (const id of opts.extras || []) pick(id);
  const layer = !layered || side === 'all' ? whole.skills : whole.skills.filter((id) => !isExtra(id) || picked.has(id));
  const at = opts.from && layer.includes(opts.from) ? layer.indexOf(opts.from) : 0, kept = layer.slice(at);
  if (kept.length < whole.skills.length) {
    const keep = new Set(kept);
    const scenes = whole.scenes.filter((s) => !(s.skills || []).length || s.skills.some((id) => keep.has(id)));
    const part = { ...whole, skills: kept, scenes, items: whole.items.filter((id) => keep.has(pack.items[id].skill)) };
    pack = { ...pack, lessons: { ...pack.lessons, [lessonId]: part } };
  }
  const lesson = pack.lessons[lessonId];
  const plan = lessonPlan(pack, lessonId, opts);
  const f = pack.lesson, from = lesson.deck || (lesson.legacy ? lesson.id : null);
  // минуты заданий на уроке приводятся к времени практики этого урока: в сумме ровно столько, сколько осталось после объяснения
  const parts = plan.timeline.parts;
  // «своя страница» ("part": "extra"): растёт от урока к уроку, после урока дома по желанию (раньше это было задание второго занятия)
  const all = plan.practice.steps.flatMap((x) => x.tasks);
  // у старого урока «Сами» (solo) теперь дополнительное задание: своего времени нет, всё время практики у практики урока (joint),
  // которую каждый делает сам по шагам (27.11, Кирилл: «ВМЕСТЕ, чтобы была самостоятельной, а САМИ дополнительным заданием»)
  const more = (t) => (t.legacy && t.id === 'solo' ? { ...t, minutes: 0, more: true } : t);
  // «Печатаем код» старой презентации: первые минуты практики (docs/STANDARD.md, виды слайдов); задания делят оставшееся время
  const typing = from && lesson.typing;
  const given = Math.max(0, parts.at(-1).minutes - (typing ? typing.minutes : 0)), raw = [...all.filter((t) => t.part !== 'extra').map(more), ...all.filter((t) => t.part === 'extra').map((t) => ({ ...t, step: 'home', minutes: 0, own: true }))];
  const planned = raw.filter((t) => t.step !== 'home').reduce((a, t) => a + (t.minutes || 0), 0);
  const tasks = raw.map((t) => (t.step !== 'home' && t.minutes && planned ? { ...t, minutes: Math.round((t.minutes * given) / planned) } : t));
  // Слайд теста: только у курса, где тест проходят на уроке (testHome в паспорте не стоит). Явная кнопка перехода (25.11, Кирилл: «тест надо, чтобы прям явная кнопка для перехода на него была»).
  // У старого урока тест открывается по его ссылке; у урока нового стандарта это режим урока в кабинете ученика
  const test = {
    type: 'task', tag: 'тест', section: 'Тест', minutes: f.test,
    title: `Тест урока: <em>${f.test} минут</em>`,
    lead: lesson.intro ? 'Это знакомство, а не проверка. Ошиблись: прочитайте объяснение, в счёт ошибка не идёт.' : 'Каждый отвечает сам, с телефона. Это проверка для себя: что понято, а что повторить.',
    // вместо трёх строк инструкции большой код для камеры (26.11, Кирилл: «вместо этого ненужного текста давай сделаем большой qr code»)
    list: [], big: true,
    checkTitle: 'Как считается',
    check: lesson.intro ? 'Верный ответ идёт в навыки. Ошибка на первой неделе ничего не отнимает' : from ? 'Первая попытка идёт в навыки. Ответ наугад придётся подтверждать заново' : `Упражнений: ${plan.test.items.length}, на каждый навык урока. Первая попытка идёт в навыки`,
    go: ['Открыть тест урока', from ? `/quiz/?lesson=${from}` : trainUrl(lesson.id)],
  };
  // Перерыв не слайд (26.11, Кирилл: «перерыв надо, чтобы учитель сам мог выбирать и ставить по своему усмотрению, а не через
  // фиксированный слайд»): кнопка «Перерыв» в нижней панели любой презентации (course/engine/engine.js, breakOpen). В расчёте
  // 90 минут перерыв по-прежнему учтён (f.break)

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
    ...(layered && side === 'core' && !picked.size ? [`Дополнительных навыков у урока ${extras}: учитель ставит их в занятие сам в «Об уроке», если хватает времени.`] : [])];
  // повторение, для которого слайда нет (объяснение лежит в старой презентации другого урока): время оставлено, учитель повторяет сам
  // заданий на уроке больше, чем времени практики: минуты сжаты, учитель должен это видеть
  if (planned > given) why.push(`Задания практики рассчитаны на ${planned} мин, а практике остаётся ${given}: время заданий сжато. Что не успели на уроке, остаётся на дом.`);
  const bare = (key) => [...new Set(plan.presentation.scenes.filter((s) => s[key] && !ref(s)).map((s) => `«${pack.skills[s.skills[0]]?.title || s.title}»`))].join(', ');
  if (bare('from')) why.push(`Слайда для повторения нет: ${bare('from')}. Объяснение лежит в старой презентации другого урока. Повторите у доски: время на это оставлено.`);
  if (bare('item')) why.push(`Вопроса на слайде нет: ${bare('item')}. У навыка нет упражнения с выбором ответа. Задайте вопрос устно: время на это оставлено.`);
  return {
    lesson: lesson.id, from, plan,
    // lid: адрес урока, когда он не складывается из направления и номера (htmlx/14 это HTML&CSS #14): по нему идут трансляция и ссылки
    meta: { track: lesson.track, n: lesson.n, title: lesson.title, ...(lesson.id !== `${lesson.track}/${String(lesson.n).padStart(2, '0')}` ? { lid: lesson.id } : {}), ...(cover ? { cover } : {}), ...(end ? { end } : {}),
      plan: { parts, why, skills: lesson.skills.length - cut.size, heads: lesson.skills.filter((id) => !pack.skills[id]?.of && !cut.has(id) && (from || explained.has(id))).length, built: !!lesson.built,
        ...(byHand.length ? { byHand } : {}), ...(plan.presentation.cut.length ? { rest: plan.presentation.cut[0] } : {}), ...(picked.size ? { picked: [...picked] } : {}), ...(opts.group ? { group: opts.group } : {}), ...(opts.notReady?.length ? { notReady: opts.notReady } : {}) } },
    slides: [
      { cover: true },
      ...plan.presentation.scenes.map(ref).filter(Boolean),
      ...(f.testHome ? [] : [{ slide: test }]),
      ...(typing ? [{ at: typing.at, minutes: typing.minutes }] : []),
      ...tasks.map((t) => (t.legacy ? { practice: t.id, minutes: t.minutes } : { slide: taskSlide(pack, lesson, t, cut) })), // у старого задания слайд практики уже есть: «вместе» и «сам»
      ...plan.closing.map(ref).filter(Boolean), // итог (шпаргалка, словарь): после практики, в минуты объяснения не входит
      { end: true },
    ],
  };
}
