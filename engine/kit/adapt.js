// Подстройка под группу (docs/ENGINE-TZ.md, раздел 10). Движок меняет поддержку, а не цели: слабая группа получает
// больше помощи, а не меньше программы (деление на «сильных» и «слабых» вредит слабым: EEF, SPEC.md 7.3).
import { EXPLAINS, median, sum, round1, strength } from './standard.js';
import { frame } from './plan.js';
import { NEW } from './memory.js';
import { askMinutes } from './review.js';

// Темп группы: факт к норме по последним 4 урокам; меньше 3 уроков: данных мало, множитель 1 (как профиль группы с 13.11)
export const groupPace = (ratios = []) => (ratios.length >= 3 ? Math.round(median(ratios.slice(-4)) * 100) / 100 : 1);

// Правило Mazur (SPEC.md 7.2): знают меньше 30% → объяснять заново; 30–70% → вопрос с обсуждением в парах; больше 70% → не трогать
export const LOW = 0.3, HIGH = 0.7;

// Что поставить в начало урока. students: состояния навыков каждого ученика группы [{ навык: состояние }].
// Кандидаты: предпосылки навыков урока; у старого урока предпосылки не записаны: тогда навыки пройденных уроков,
// в которых у группы есть ошибки или истёкшие сроки. «Мостик» занимает только свободное время: обязательные сцены урока не вытесняет.
export function bridges(pack, lessonId, { students = [], taught = [], pace = 1 } = {}) {
  const lesson = pack.lessons[lessonId];
  if (!lesson || !students.length) return { before: [], notReady: [], why: [] };
  const own = new Set(lesson.skills);
  const st = (s, id) => s[id] || NEW;
  const know = (id) => students.filter((s) => st(s, id).confirmed).length / students.length;
  const needs = [...new Set(lesson.skills.flatMap((id) => pack.skills[id].needs || []))].filter((id) => !own.has(id));
  const past = taught.flatMap((l) => pack.lessons[l]?.skills || []).filter((id) => !own.has(id) && !needs.includes(id) && students.some((s) => st(s, id).due));
  const rank = (list) => list.map((id) => ({ id, know: know(id) })).filter((x) => x.know <= HIGH).sort((a, b) => a.know - b.know);
  const f = frame(pack.lesson), ask = askMinutes(pack);
  let free = f.presentationMax - sum(lesson.scenes.filter((s) => s.must).map((s) => s.minutes * pace));
  const before = [], notReady = [], why = [];
  for (const { id, know: k } of [...rank(needs), ...rank(past)]) {
    const skill = pack.skills[id], from = pack.lessons[skill.lesson];
    const pct = Math.round(k * 100);
    let scenes;
    if (k < LOW) {
      scenes = from.scenes.filter((s) => s.must && EXPLAINS.has(s.role) && s.skills.includes(id))
        .map((s) => ({ id: `bridge:${from.id}:${s.id}`, from: { lesson: from.id, scene: s.id }, role: 'recall', must: true, minutes: round1(s.minutes * pace), skills: [id], title: s.title }));
    }
    if (!scenes?.length) { // 30–70% или объяснять нечем: вопрос с обсуждением в парах
      const it = from.items.map((i) => pack.items[i]).find((x) => x.skill === id && strength(x.how) <= strength('build'));
      scenes = it ? [{ id: `ask:${it.id}`, item: it.id, role: 'recall', must: true, minutes: ask, skills: [id], discuss: true, title: skill.title }] : [];
    }
    const need = sum(scenes.map((s) => s.minutes));
    if (!scenes.length || need > free) { if (needs.includes(id)) notReady.push({ skill: id, title: skill.title, know: pct }); continue; }
    before.push(...scenes); free -= need;
    why.push(k < LOW ? `«${skill.title}» знают ${pct}% группы: в начало урока поставлено объяснение заново.` : `«${skill.title}» знают ${pct}% группы: в начало поставлен вопрос с обсуждением в парах.`);
  }
  if (notReady.length) why.push(`Группа не готова к уроку: на повторение нужных навыков не хватает времени (${notReady.map((x) => `«${x.title}» знают ${x.know}%`).join('; ')}). Нужен урок повторения или резервный урок.`);
  return { before, notReady, why };
}

// С какой ступени ученику начинать практику: кто верно ответил по всем навыкам урока, начинает сам; остальные с подсказками.
// Подсказки нужны новичку и мешают тому, кто уже умеет (Kalyuga и др., 2003).
export function startStep(pack, lessonId, states = {}) {
  const skills = pack.lessons[lessonId]?.skills || [];
  return skills.length && skills.every((id) => { const s = states[id] || NEW; return s.right > 0 && !s.weak; }) ? 'solo' : 'guided';
}
