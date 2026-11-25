// Стандарт курса (docs/ENGINE-TZ.md, раздел 3): слова, из которых состоит любой курс.
// Числа курса (минуты урока, сроки годности) живут в его паспорте course.json, а не здесь: другой курс задаёт свои.

// Чем подтверждается навык, по возрастанию силы: выбрал → собрал → написал → сделал в задании
export const HOW = ['pick', 'build', 'write', 'make'];
export const strength = (how) => HOW.indexOf(how);

// Вид навыка → чем он подтверждается, если автор не указал proof: знать и понимать правило можно выбором, делать руками только написав
export const KINDS = { fact: 'pick', rule: 'pick', do: 'write' };
export const proofOf = (skill) => skill.proof || KINDS[skill.kind] || 'pick';

// Роль сцены в объяснении навыка
export const ROLES = ['recall', 'hook', 'model', 'demo', 'check', 'fix', 'sum'];
export const EXPLAINS = new Set(['model', 'demo']); // объясняющие: подряд не больше двух (правило презентации с 13.11)
// Дополнительные сцены добавляются в таком порядке, пока есть время: сначала действия учеников, итог последним
export const OPTIONAL_ORDER = ['check', 'hook', 'demo', 'model', 'fix', 'recall', 'sum'];

// Вид упражнения → чем считается верный ответ
export const ITEMS = { choice: 'pick', multi: 'pick', pairs: 'pick', bug: 'pick', order: 'build', gaps: 'build', output: 'build', stage: 'build', indent: 'build', write: 'write' };
// Минуты на одно упражнение: те же, что у частей 1–3 итоговых тестов (engine/exam.js, LEVELS)
export const ITEM_MINUTES = { pick: 0.5, build: 1, write: 1.5, make: 9 };

// Ступени практики: с подсказками по шагам → сам → домашнее
export const STEPS = ['guided', 'solo', 'home'];

// Порог освоения темы: 80% (Bloom, Guskey; тот же порог у masteryLabel в engine/exam.js)
export const MASTERY = 0.8;
// Запас времени на тестировании: расчётное время не больше двух третей отведённого. В полтора раза: обычная надбавка
// времени тем, кому нужно больше («time and one-half», College Board). Проверяется данными: exam.js, speedCheck.
export const SPARE = 1.5;

export const sum = (a) => a.reduce((x, y) => x + y, 0);
export const round1 = (x) => Math.round(x * 10) / 10;
export const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? (s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2) : 0; };

// Повторяемая случайность: один и тот же ключ даёт один и тот же порядок (у ученика набор не меняется при перезагрузке)
export function rng(seed) {
  let h = 2166136261;
  for (const c of String(seed)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  let a = h >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function shuffle(list, rand) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
