// Подстройка под группу (docs/ENGINE-TZ.md, раздел 10). Движок меняет поддержку, а не цели: слабая группа получает
// больше помощи, а не меньше программы (деление на «сильных» и «слабых» вредит слабым: EEF, SPEC.md 7.3).
import { EXPLAINS, median, sum, round1, strength } from './standard.js';
import { frame } from './plan.js';
import { NEW } from './memory.js';
import { askMinutes } from './review.js';

const ASKS = new Set(['quiz', 'guess', 'try']); // слайды-вопросы классу: навык они не объясняют

// Темп группы: факт к норме по последним 4 урокам; меньше 3 уроков: данных мало, множитель 1 (как профиль группы с 13.11)
export const groupPace = (ratios = []) => (ratios.length >= 3 ? Math.round(median(ratios.slice(-4)) * 100) / 100 : 1);

// Правило Mazur (SPEC.md 7.2): знают меньше 30% → объяснять заново; 30–70% → вопрос с обсуждением в парах; больше 70% → не трогать
export const LOW = 0.3, HIGH = 0.7;

// Что поставить в начало урока. students: состояния навыков каждого ученика группы [{ навык: состояние }].
// Кандидаты: предпосылки навыков урока; у старого урока предпосылки не записаны: тогда навыки пройденных уроков,
// в которых у группы есть ошибки или истёкшие сроки. «Мостик» занимает только свободное время: обязательные сцены урока не вытесняет.
//   part: 'all' весь урок вместе с дополнительными навыками; иначе обязательные навыки урока (второго занятия нет, 27.11)
//   Ко второму занятию предпосылками становятся и обязательные навыки этого же урока: их объясняли на прошлом занятии
export function bridges(pack, lessonId, { students = [], taught = [], pace = 1, part } = {}) {
  const whole = pack.lessons[lessonId];
  if (!whole) return { before: [], notReady: [], why: [] };
  const isExtra = (id) => !!pack.skills[id]?.extra, layered = whole.skills.some(isExtra);
  const todays = !layered || part === 'all' ? whole.skills : whole.skills.filter((id) => !isExtra(id));
  const own = new Set(todays);
  const lesson = todays.length === whole.skills.length ? whole : { ...whole, skills: todays, scenes: whole.scenes.filter((s) => !(s.skills || []).length || s.skills.some((id) => own.has(id))) };
  const st = (s, id) => s[id] || NEW;
  // доля знающих считается среди тех, кого спрашивали (как доля верных в голосовании): ученик без единого ответа по навыку
  // не «не знает», про него нет данных. «Знает»: есть верные ответы, последний не ошибка и срок не истёк.
  // Верный выбор в тесте тоже знание предпосылки, даже если сам навык подтверждается только написанным кодом.
  const asked = (id) => students.filter((s) => st(s, id).tries > 0);
  const know = (id) => asked(id).filter((s) => { const x = st(s, id); return x.right > 0 && !x.weak && !x.expired; }).length / asked(id).length;
  const needs = [...new Set(lesson.skills.flatMap((id) => pack.skills[id].needs || []))].filter((id) => !own.has(id));
  // предпосылки у навыков урока записаны: «мостик» строится только к ним. Повторять в начале урока навык, от которого
  // сегодняшние не зависят, незачем: его повторение идёт в тренировке ученика
  const written = lesson.skills.some((id) => (pack.skills[id].needs || []).length);
  const past = written ? [] : taught.flatMap((l) => pack.lessons[l]?.skills || []).filter((id) => !own.has(id) && students.some((s) => st(s, id).due));
  const f = frame(pack.lesson), ask = askMinutes(pack);
  let free = f.presentationMax - sum(lesson.scenes.filter((s) => s.must).map((s) => s.minutes * pace));
  const before = [], notReady = [], why = [];
  // Ознакомительная неделя и первое занятие после неё (2.10): в классе могут быть новые люди, поэтому основу повторяем всегда,
  // не глядя на ответы: один опорный слайд на навык, на котором стоит сегодняшнее. Что урок уже объясняет сам, второй раз не ставим
  const fresh = (whole.intro && pack.intro.lessons[0] !== lessonId) || pack.intro?.start === lessonId;
  const recalled = new Set();
  if (fresh) {
    const place = new Map(pack.roadmap.filter((p) => p.kind === 'lesson').flatMap((p) => pack.lessons[p.lesson].skills).map((id, i) => [id, i])); // порядок программы
    for (const id of [...needs].sort((a, b) => place.get(a) - place.get(b))) {
      // урок сам объясняет навык слайдом (вопрос разминки, «Как думаете» и пропуски не объясняют): второй раз не ставим
      if (lesson.scenes.some((s) => s.must && !ASKS.has(s.type) && (s.skills || []).includes(id))) continue;
      const from = pack.lessons[pack.skills[id].lesson];
      const explain = from.built ? from.scenes.filter((s) => s.must && EXPLAINS.has(s.role) && s.skills.includes(id)) : [];
      const core = explain.find((s) => s.core) || explain[0];
      if (!core || round1(core.minutes * pace) > free) continue;
      before.push({ id: `bridge:${from.id}:${core.id}`, from: { lesson: from.id, scene: core.id }, role: 'recall', must: true, minutes: round1(core.minutes * pace), skills: [id], title: core.title });
      free -= round1(core.minutes * pace); recalled.add(id);
    }
    if (recalled.size) why.push(`${whole.intro ? 'Ознакомительная неделя' : 'Первое занятие после ознакомительной недели'}: в группе могут быть новые люди. В начало поставлено повторение: ${[...recalled].map((id) => `«${pack.skills[id].title}»`).join(', ')}.`);
  }
  if (!students.length) return { before, notReady, why };
  const rank = (list) => list.filter((id) => asked(id).length).map((id) => ({ id, know: know(id) })).filter((x) => x.know <= HIGH).sort((a, b) => a.know - b.know);
  for (const { id, know: k } of [...rank(needs), ...rank(past)]) {
    const skill = pack.skills[id], from = pack.lessons[skill.lesson];
    const pct = Math.round(k * 100);
    let scenes;
    const explain = from.scenes.filter((s) => s.must && EXPLAINS.has(s.role) && s.skills.includes(id));
    // урок навыка собран из карточек: у навыка есть опорный ход (суть на одном слайде) и свой вопрос классу. Их и берём
    const question = from.built ? from.scenes.find((s) => s.type === 'quiz' && s.skills.includes(id)) : null;
    const copy = (s, more = {}) => ({ id: `bridge:${from.id}:${s.id}`, from: { lesson: from.id, scene: s.id }, role: 'recall', must: true, minutes: round1(s.minutes * pace), skills: [id], title: s.title, ...more });
    // опорный слайд уже стоит (повторение для новых людей): к нему добавляется только вопрос классу
    if (k < LOW) scenes = (from.built ? [recalled.has(id) ? null : explain.find((s) => s.core) || explain[0], question].filter(Boolean) : explain).map((s) => copy(s));
    if (!scenes?.length) { // 30–70% или объяснять нечем: вопрос с обсуждением в парах
      // вопрос для обсуждения: сначала упражнение с выбором ответа (его можно показать слайдом), иначе любое быстрое
      const fast = from.items.map((i) => pack.items[i]).filter((x) => x.skill === id && strength(x.how) <= strength('build'));
      const it = fast.find((x) => x.type === 'choice') || fast[0];
      scenes = question ? [copy(question, { minutes: ask, discuss: true })] : it ? [{ id: `ask:${it.id}`, item: it.id, role: 'recall', must: true, minutes: ask, skills: [id], discuss: true, title: skill.title }] : [];
    }
    const need = sum(scenes.map((s) => s.minutes));
    if (!scenes.length || need > free) {
      // не знают (меньше 30%) предпосылку и объяснить некогда: группа не готова. Знает часть группы: вопрос просто не поместился
      if (needs.includes(id) && k < LOW) notReady.push({ skill: id, title: skill.title, know: pct });
      else if (needs.includes(id)) why.push(`«${skill.title}» знают ${pct}% группы: на вопрос в начале урока времени нет, навык первым пойдёт в тренировку учеников.`);
      continue;
    }
    before.push(...scenes); free -= need;
    why.push(k < LOW ? `«${skill.title}» знают ${pct}% группы: в начало урока поставлено объяснение заново.` : `«${skill.title}» знают ${pct}% группы: в начало поставлен вопрос с обсуждением в парах.`);
  }
  // вопрос идёт сразу за слайдом своего навыка: всё повторение по порядку программы
  if (recalled.size) { const at = new Map(pack.roadmap.filter((p) => p.kind === 'lesson').flatMap((p) => pack.lessons[p.lesson].skills).map((id, i) => [id, i])); before.sort((a, b) => at.get(a.skills[0]) - at.get(b.skills[0])); }
  if (notReady.length) why.push(`Группа не готова к уроку: на повторение нужных навыков не хватает времени (${notReady.map((x) => `«${x.title}» знают ${x.know}%`).join('; ')}). Нужен урок повторения или резервный урок.`);
  return { before, notReady, why };
}

// С какой ступени ученику начинать практику: кто верно ответил по всем навыкам урока, начинает сам; остальные с подсказками.
// Подсказки нужны новичку и мешают тому, кто уже умеет (Kalyuga и др., 2003).
export function startStep(pack, lessonId, states = {}) {
  const skills = pack.lessons[lessonId]?.skills || [];
  return skills.length && skills.every((id) => { const s = states[id] || NEW; return s.right > 0 && !s.weak; }) ? 'solo' : 'guided';
}
