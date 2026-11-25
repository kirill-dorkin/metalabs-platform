// Тренировка ученика на сегодня (docs/ENGINE-TZ.md, раздел 7). Очередь не хранится: после каждого ответа она считается заново.
//   1) навыки «не получается»; 2) навыки, нужные для следующего урока или ближайшего тестирования, если не подтверждены;
//   3) навыки с истёкшим сроком (самые просроченные первыми); 4) новые навыки последних уроков без подтверждения.
// Дела не копятся: ученик видит только сегодняшнюю порцию (daily.minutes), остальное движок раздаёт на следующие дни.
import { HOW, strength, rng, shuffle, round1 } from './standard.js';
import { NEW, gentle } from './memory.js';

export const PER_DAY = 3; // один навык не больше трёх раз в день: столько ступеней у лестницы «узнал → собрал → написал»

// Упражнение для навыка: нужная ступень лестницы (или ближайшая, что есть), из них то, что ученик видел давнее всего
// avoid: упражнения, на которые ученик сегодня уже отвечал: пока есть другие, их не повторяем (даже если другое на соседней ступени)
export function pickItem(pack, skillId, rung, { seen = {}, rand = Math.random, avoid = [] } = {}) {
  const all = (pack.lessons[pack.skills[skillId].lesson]?.items || []).map((id) => pack.items[id]).filter((it) => it.skill === skillId);
  if (!all.length) return null;
  const rest = all.filter((it) => !avoid.includes(it.id)), items = rest.length ? rest : all;
  const want = strength(rung);
  const dist = (it) => { const d = strength(it.how) - want; return d === 0 ? 0 : d < 0 ? -d : d + 0.5; }; // нет нужной ступени: лучше проще, чем сложнее
  const best = Math.min(...items.map(dist));
  return shuffle(items.filter((it) => dist(it) === best), rand).sort((a, b) => (seen[a.id] || 0) - (seen[b.id] || 0))[0];
}

// opts: states: состояния навыков · taught: пройденные уроки по порядку · next: следующий урок · focus: уроки ближайшего тестирования ·
//       seen: { упражнение: когда видел } · answered: { навык: сколько ответов сегодня } · avoid: упражнения, отвеченные сегодня · spent: минут тренировки сегодня ·
//       extra: «ещё» сверх дневной порции · seed: ключ порядка (ученик и день)
export function today(pack, { states = {}, taught = [], next = null, focus = [], seen = {}, answered = {}, avoid = [], spent = 0, extra = false, seed = '', taken = [] } = {}) {
  const rand = rng('today|' + seed);
  const st = (id) => states[id] || NEW;
  const recency = new Map(taught.map((l, i) => [l, i]));
  // дополнительный навык приходит в тренировку только тому, кто его уже встречал (группа брала второе занятие урока): быстрой группе его не объясняли
  // дополнительный навык идёт ученику, если он его уже встречал или учитель поставил этот навык группе (taken)
  const met = (id) => !pack.skills[id]?.extra || st(id).tries > 0 || taken.includes(id);
  const mine = taught.flatMap((l) => pack.lessons[l]?.skills || []).filter(met);
  const place = new Map(mine.map((id, i) => [id, i]));
  const forExam = new Set(focus.flatMap((l) => pack.lessons[l]?.skills || []));
  // к следующему уроку нужно всё, на чём стоят его обязательные навыки, до самого корня: новичок, который пришёл позже, не знает и основ
  const entry = new Set();
  const dig = (id) => { for (const n of pack.skills[id]?.needs || []) if (!entry.has(n)) { entry.add(n); dig(n); } };
  // ознакомительная неделя ничего не требует: «нужно к следующему уроку» появляется с первого занятия после неё (общий старт)
  if (next && !pack.lessons[next]?.intro) for (const id of pack.lessons[next]?.skills || []) if (!pack.skills[id]?.extra) dig(id);
  const needed = new Set([...entry, ...forExam]);
  const cls = (id) => { const s = st(id); return s.weak ? 1 : needed.has(id) && !s.confirmed ? 2 : s.expired ? 3 : s.stage === 0 ? 4 : 0; };
  const order = shuffle(mine.filter((id) => cls(id) && (answered[id] || 0) < PER_DAY), rand) // перемешать, потом сортировка: внутри класса темы идут вперемешку
    // нужное к следующему уроку идёт по порядку программы: сначала основа, потом то, что на ней стоит
    .sort((a, b) => cls(a) - cls(b) || (cls(a) === 2 && entry.has(a) && entry.has(b) ? place.get(a) - place.get(b) : cls(a) === 3 ? st(b).overdue - st(a).overdue : cls(a) === 4 ? recency.get(pack.skills[b].lesson) - recency.get(pack.skills[a].lesson) : 0));
  const left = extra ? Infinity : Math.max(0, pack.daily.minutes - spent);
  const items = [];
  let minutes = 0, more = 0, full = false;
  for (const id of order) {
    const it = pickItem(pack, id, st(id).rung || HOW[0], { seen, rand, avoid });
    if (!it) continue;
    // порция закончилась на первом упражнении, которое не поместилось: порядок важнее, чем добить минуты упражнением попроще
    if (full || minutes + it.minutes > left) { full = true; more++; continue; }
    items.push({ item: it.id, skill: id, why: ['', gentle(pack.skills[id], st(id)) ? 'разберём ещё раз' : 'не получается', forExam.has(id) ? 'к тестированию' : 'нужно к следующему уроку', 'пора подтвердить', 'новое'][cls(id)] });
    minutes += it.minutes;
  }
  return { items, minutes: round1(minutes), more, done: !items.length && !more };
}

// Практика урока в тренажёре (docs/ENGINE-TZ.md, раздел 4.4): набор упражнений урока, в которых код собирают и пишут.
//   сначала по одному упражнению «узнать» на навык, который не получился (ошибка в тесте урока): без понимания собирать рано;
//   потом все упражнения «собрать», потом все «написать»; внутри ступени по порядку навыков урока.
// Упражнение уходит из набора после верного ответа. После двух ошибок за день оно откладывается: ученик не должен застрять
// на одном упражнении, а навык останется «не получается» и первым придёт в обычной тренировке.
//   answers: все ответы ученика { item, ok, at } · isToday(at): ответ дан сегодня · seen: { упражнение: когда видел }
export const MISS_LIMIT = 2;
export function lessonPractice(pack, lessonId, { states = {}, answers = [], isToday = () => true, seen = {}, seed = '', taken = [] } = {}) {
  const lesson = pack.lessons[lessonId], rand = rng('practice|' + seed);
  const right = new Set(), missed = {}, today = [];
  for (const a of answers) {
    if (!a.item) continue;
    if (a.ok) right.add(a.item);
    if (isToday(a.at)) { today.push(a.item); if (!a.ok) missed[a.item] = (missed[a.item] || 0) + 1; }
  }
  const pos = new Map(lesson.skills.map((id, i) => [id, i]));
  // на занятии, где код ещё не пишут, задание тренажёра ограничено ступенью: "max": "build" (docs/STANDARD.md, 2.5)
  const cap = lesson.practice.find((t) => t.max && t.step !== 'home')?.max;
  const met = (id) => !pack.skills[id]?.extra || (states[id]?.tries || 0) > 0 || taken.includes(id); // дополнительный навык: только если его проходили
  const set = lesson.items.map((id) => pack.items[id]).filter((it) => met(it.skill) && strength(it.how) >= strength('build') && (!cap || strength(it.how) <= strength(cap)))
    .sort((a, b) => strength(a.how) - strength(b.how) || pos.get(a.skill) - pos.get(b.skill));
  const open = set.filter((it) => !right.has(it.id) && (missed[it.id] || 0) < MISS_LIMIT);
  const asked = (id) => today.filter((x) => pack.items[x]?.skill === id && pack.items[x].how === 'pick').length;
  const repair = lesson.skills.filter((id) => states[id]?.weak && asked(id) < PER_DAY).map((id) => pickItem(pack, id, 'pick', { seen, rand, avoid: today })).filter((it) => it && it.how === 'pick');
  const WHY = { build: 'собрать', write: 'написать' };
  const items = [
    ...repair.map((it) => ({ item: it.id, skill: it.skill, why: gentle(pack.skills[it.skill], states[it.skill]) ? 'разберём ещё раз' : 'не получилось в тесте' })),
    ...open.filter((it) => !today.includes(it.id)).map((it) => ({ item: it.id, skill: it.skill, why: WHY[it.how] || '' })),
    ...open.filter((it) => today.includes(it.id)).map((it) => ({ item: it.id, skill: it.skill, why: 'ещё раз' })),
  ];
  return { items, minutes: round1(items.reduce((a, x) => a + pack.items[x.item].minutes, 0)), more: 0, done: !items.length, total: set.length, solved: set.filter((it) => right.has(it.id)).length };
}

// Сводка для ученика: подтверждено N из M и у скольких навыков срок истекает до следующего урока
export function summary(pack, { states = {}, taught = [], now = Date.now(), taken = [] } = {}) {
  const mine = taught.flatMap((l) => pack.lessons[l]?.skills || []).filter((id) => !pack.skills[id]?.extra || (states[id]?.tries || 0) > 0 || taken.includes(id)); // дополнительные: те, что ученик встречал или что поставили его группе
  // «срок скоро истечёт»: до следующего урока (уроков в неделю pack.week: при трёх это чуть больше двух дней).
  // Неделя не годится: у только что подтверждённого навыка весь срок 7 дней, он был бы «истекающим» сразу
  const soon = now + (7 / pack.week) * 864e5;
  const s = mine.map((id) => states[id] || NEW);
  return {
    total: mine.length,
    confirmed: s.filter((x) => x.confirmed).length,
    due: s.filter((x) => x.due).length,
    soon: s.filter((x) => x.confirmed && x.validUntil <= soon).length,
    levels: s.reduce((acc, x) => { acc[x.level] = (acc[x.level] || 0) + 1; return acc; }, {}),
  };
}
