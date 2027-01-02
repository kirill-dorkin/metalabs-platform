// Итоговый тест блока: раскладка (порядок и перемешивание), вопрос для ученика, проверка, итог по темам и навыкам.
// Всё считается от банка блока (defineExam) — сам движок ни про HTML, ни про JS не знает.
import { runPractice, preparePractice } from './practice.js';

// Части теста одинаковы для всех блоков: баллы и примерное время на задание
export const LEVELS = {
  1: { title: 'Часть 1. Базовые понятия', short: 'База', points: 1, minutes: 0.5 },
  2: { title: 'Часть 2. Чтение кода', short: 'Понимание', points: 2, minutes: 1 },
  3: { title: 'Часть 3. Анализ и ошибки', short: 'Анализ', points: 3, minutes: 1.5 },
  4: { title: 'Часть 4. Практика: пишем код', short: 'Практика', points: 10, minutes: 9 },
};

// Банк блока. spec: { id, block, title, version, topics, questions, practice, skills, questionSkills, checkSkills, solutions }
// Вопрос с reserve: true в тест не попадает, но старые попытки с ним проверяются.
export function defineExam(spec) {
  const active = spec.questions.filter((q) => !q.reserve);
  const practice = spec.practice || [];
  const topicById = Object.fromEntries(spec.topics.map((t) => [t.id, t]));
  const bank = {
    ...spec,
    levels: LEVELS,
    practice,
    active,
    items: [...active, ...practice],
    itemById: Object.fromEntries([...spec.questions, ...practice].map((q) => [q.id, q])),
    topicById,
    topicOrder: Object.fromEntries(spec.topics.map((t, i) => [t.id, i])),
    skills: spec.skills || {},
    solutions: spec.solutions || {},
    skillsOfQuestion: (id) => [].concat(spec.questionSkills?.[id] || []),
    skillOfCheck: (taskId, checkId) => spec.checkSkills?.[`${taskId}:${checkId}`],
    topicLabel: (id) => (topicById[id] ? `Урок ${topicById[id].lesson}. ${topicById[id].title}` : id),
  };
  return bank;
}

// баллы задания: свои (тестирование из тестов уроков: вопрос 1 балл, задача 5 — по времени 2 и 10 минут) или по части теста
export const pointsOf = (item) => item.points ?? LEVELS[item.level].points;

// ── детерминированный генератор случайных чисел (одинаковый порядок при перезагрузке)
function hashString(s) {
  let h = 1779033703 ^ s.length;
  for (let i = 0; i < s.length; i++) {
    h = Math.imul(h ^ s.charCodeAt(i), 3432918353);
    h = (h << 13) | (h >>> 19);
  }
  return () => {
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
}

export function rng(seed) {
  let a = hashString(String(seed))();
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffledIndexes(n, rand, { avoidIdentity = false } = {}) {
  const idx = Array.from({ length: n }, (_, i) => i);
  for (let attempt = 0; attempt < 10; attempt++) {
    for (let i = n - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      [idx[i], idx[j]] = [idx[j], idx[i]];
    }
    if (!avoidIdentity || n < 2 || idx.some((v, i) => v !== i)) break;
  }
  return idx;
}

export const uniqueChoices = (q) => [...new Set(q.pairs.map((p) => p[1]))];

// Порядок теста: от простого к сложному (по уровням), внутри уровня — по урокам,
// внутри урока вопросы перемешаны. Варианты ответов тоже перемешаны.
// variants: true — «разные вопросы у соседей»: в каждой ячейке «часть × тема» берётся столько же вопросов,
// сколько основных, но из основных и запасных (reserve) вместе. Баллы по темам и частям у всех одинаковые.
// Выведенные вопросы (retired) в варианты не попадают.
export function buildLayout(bank, seed, { variants = false } = {}) {
  const rand = rng(seed);
  const cell = (q) => `${q.level}-${String(bank.topicOrder[q.topic]).padStart(2, '0')}`;
  const groups = new Map();
  const counts = new Map();
  for (const q of bank.active) counts.set(cell(q), (counts.get(cell(q)) || 0) + 1);
  for (const q of variants ? bank.questions.filter((x) => !x.retired) : bank.active) {
    if (!counts.has(cell(q))) continue;
    if (!groups.has(cell(q))) groups.set(cell(q), []);
    groups.get(cell(q)).push(q);
  }
  const ordered = [];
  for (const key of [...groups.keys()].sort()) {
    const list = groups.get(key);
    for (const i of shuffledIndexes(list.length, rand).slice(0, counts.get(key))) ordered.push(list[i]);
  }
  const entries = ordered.map((q) => {
    const e = { id: q.id };
    if (q.type === 'single' || q.type === 'multi') e.perm = shuffledIndexes(q.options.length, rand);
    if (q.type === 'order') e.perm = shuffledIndexes(q.items.length, rand, { avoidIdentity: true });
    if (q.type === 'match') {
      e.rows = shuffledIndexes(q.pairs.length, rand);
      e.perm = shuffledIndexes(uniqueChoices(q).length, rand);
    }
    return e;
  });
  for (const p of bank.practice) entries.push({ id: p.id });
  return { bank: bank.id, version: bank.version, ...(variants ? { variants: true } : {}), items: entries };
}

// Тестирование из тестов уроков (28.11, Кирилл: «из тестов на каждом уроке и из задач собирался тест… только то, что проходили,
// и рандомным… 30 вопросов и 2 задания»; SPEC.md §7.25). У каждого ученика свой набор (seed: попытка):
//   вопросы — поровну с каждого урока, который группа прошла (passed; нет группы — все уроки тестирования); когда у тестирования
//   есть повторение прошлого раздела (sample.again), на него треть вопросов; внутри урока вопросы случайные; порядок — по урокам;
//   задачи на код — те, все уроки которых пройдены: первая из новых уроков, остальные из любых пройденных, по возможности
//   из разных тем. Вопросов или задач меньше, чем нужно, — берутся все, что есть.
export function sampleLayout(bank, seed, { passed = null } = {}) {
  const S = bank.sample, rand = rng(seed);
  const ok = (l) => !passed || passed.has(l);
  const fresh = S.fresh.filter(ok), again = S.again.filter(ok);
  const byLesson = new Map();
  for (const q of bank.active) if (!q.retired && ok(q.topic)) (byLesson.get(q.topic) || byLesson.set(q.topic, []).get(q.topic)).push(q);
  // один и тот же код с тем же ответом под двумя формулировками («В каком порядке выведутся буквы?»): в варианте один из них (02.01)
  const same = (q) => q.code && q.code.trim() + '|' + [].concat(q.correct).map((i) => q.options?.[i]).join('|');
  for (const [l, list] of byLesson) { const seen = new Set(); byLesson.set(l, shuffledIndexes(list.length, rand).map((i) => list[i]).filter((q) => !q.code || !seen.has(same(q)) && seen.add(same(q)))); }
  // по кругу: в каждом круге по вопросу с урока, уроки круга в случайном порядке (остаток делится случайно, а не первым урокам)
  const take = (lessons, n) => {
    const out = [], left = lessons.filter((l) => byLesson.get(l)?.length).map((l) => ({ l, k: 0 }));
    while (out.length < n && left.length) {
      for (const i of shuffledIndexes(left.length, rand)) {
        const x = left[i];
        if (out.length >= n || x.k >= byLesson.get(x.l).length) continue;
        out.push(byLesson.get(x.l)[x.k++]);
      }
      for (let i = left.length - 1; i >= 0; i--) if (left[i].k >= byLesson.get(left[i].l).length) left.splice(i, 1);
    }
    return out;
  };
  const size = (ls) => ls.reduce((s, l) => s + (byLesson.get(l)?.length || 0), 0);
  const nAgain = again.length ? Math.min(size(again), fresh.length ? Math.round(S.questions / 3) : S.questions) : 0;
  const picked = [...take(fresh, S.questions - nAgain), ...take(again, nAgain)];
  if (picked.length < S.questions) picked.push(...take(again, S.questions - picked.length).filter((q) => !picked.includes(q))); // новых мало — добрать повторением
  const order = new Map([...S.fresh, ...S.again].map((l, i) => [l, i]));
  picked.sort((a, b) => order.get(a.topic) - order.get(b.topic));
  // задачи: все их уроки (и уроки критериев) пройдены
  const freshSet = new Set(S.fresh);
  const can = bank.practice.filter((t) => !t.retired && [...t.lessons, ...(t.needs || [])].every(ok));
  const pile = shuffledIndexes(can.length, rand).map((i) => can[i]);
  const tasks = [];
  const add = (pred) => { const t = pile.find((x) => !tasks.includes(x) && pred(x)); if (t) tasks.push(t); return !!t; };
  add((t) => t.lessons.some((l) => freshSet.has(l)));
  while (tasks.length < S.tasks && (add((t) => !tasks.some((x) => x.topic === t.topic)) || add(() => true)));
  const entries = picked.map((q) => {
    const e = { id: q.id };
    if (q.type === 'single' || q.type === 'multi') e.perm = shuffledIndexes(q.options.length, rand);
    return e;
  });
  for (const t of tasks) entries.push({ id: t.id });
  return { bank: bank.id, version: bank.version, sample: true, items: entries };
}

// Вопрос в том виде, в каком его видит ученик (без правильных ответов).
export function publicItem(bank, entry, index) {
  const q = bank.itemById[entry.id];
  const base = {
    id: q.id, n: index + 1, type: q.type, level: q.level, topic: q.topic,
    topicTitle: bank.topicById[q.topic]?.title, lesson: bank.topicById[q.topic]?.lesson, points: pointsOf(q),
    text: q.text, code: q.code || null, codeLang: q.codeLang || (q.code ? bank.codeLang || 'html' : null),
  };
  if (q.type === 'single' || q.type === 'multi') base.options = entry.perm.map((i) => q.options[i]);
  if (q.type === 'order') base.items = entry.perm.map((i) => q.items[i]);
  if (q.type === 'match') {
    const choices = uniqueChoices(q);
    base.rows = entry.rows.map((i) => q.pairs[i][0]);
    base.choices = entry.perm.map((i) => choices[i]);
  }
  if (q.type === 'text') base.placeholder = q.placeholder || '';
  if (q.type === 'code') {
    Object.assign(base, {
      title: q.title, mode: q.mode, minutes: q.minutes, givenHtml: q.givenHtml || null,
      starter: q.starter || '', requirements: q.checks.map((c) => c.label),
      // JS/TS: страница задания и что отвечает «сервер» (ученик видит, критерии — нет)
      page: q.page || null,
      server: q.fetch ? Object.entries(q.fetch).map(([url, v]) => ({ url, status: v?.__status || 200, body: v?.__status ? v.data : v })) : null,
      runnable: q.mode === 'js' || q.mode === 'ts',
      lang: q.lang || null,
    });
  }
  return base;
}

function normText(v, q) {
  let s = String(v ?? '').toLowerCase().replace(/ё/g, 'е').trim();
  // верный ответ с кавычками, точкой в конце или «$ » из терминала — тот же ответ (27.12)
  s = s.replace(/^\$\s+/, '').replace(/[.;\s]+$/, '').replace(/^(["'`])(.*)\1$/, '$2').replace(/^«(.*)»$/, '$1').replace(/[.\s]+$/, '').trim();
  if (q.stripProperty) s = s.replace(new RegExp(`^${q.stripProperty}\\s*:`), '');
  s = s.replace(/;+\s*$/, '').replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
  if (q.numeric) s = s.replace(/\s*(px|пикс\S*|сом\S*)$/, '').replace(/\s*,\s*/, '.');
  return s;
}

const isEmpty = (a) => a === undefined || a === null || a === '' || (Array.isArray(a) && a.length === 0)
  || (typeof a === 'object' && !Array.isArray(a) && Object.keys(a).length === 0);

// Проверка одного закрытого вопроса. answer — в «экранных» индексах (как видел ученик).
export function gradeQuestion(q, entry, answer) {
  const max = pointsOf(q);
  const out = { id: q.id, topic: q.topic, level: q.level, max, points: 0, status: 'empty', given: '', expected: '' };
  if (q.type === 'single') {
    out.expected = q.options[q.correct];
    if (isEmpty(answer) && answer !== 0) return out;
    const orig = entry.perm[Number(answer)];
    out.given = q.options[orig] ?? '';
    out.picked = orig === undefined ? [] : [orig];
    out.points = orig === q.correct ? max : 0;
  } else if (q.type === 'multi') {
    out.expected = q.correct.map((i) => q.options[i]).join(' · ');
    if (isEmpty(answer)) return out;
    const picked = [...new Set(answer.map((a) => entry.perm[Number(a)]).filter((x) => x !== undefined))];
    out.given = picked.map((i) => q.options[i]).join(' · ');
    out.picked = picked;
    const hits = picked.filter((i) => q.correct.includes(i)).length;
    const wrong = picked.length - hits;
    // Каждый лишний вариант отнимает столько же, сколько даёт правильный — угадывание «всё подряд» не окупается.
    out.points = Math.max(0, (hits - wrong) / q.correct.length) * max;
  } else if (q.type === 'text') {
    out.expected = q.accept[0];
    if (isEmpty(answer)) return out;
    out.given = String(answer);
    const ok = q.accept.some((a) => normText(a, q) === normText(answer, q));
    out.points = ok ? max : 0;
  } else if (q.type === 'order') {
    out.expected = q.items.join(' → ');
    if (isEmpty(answer)) return out;
    const seq = answer.map((a) => entry.perm[Number(a)]);
    out.given = seq.map((i) => q.items[i]).join(' → ');
    if (seq.length !== q.items.length || new Set(seq).size !== seq.length) { out.points = 0; }
    else {
      let good = 0, total = 0;
      for (let i = 0; i < seq.length; i++) for (let j = i + 1; j < seq.length; j++) { total++; if (seq[i] < seq[j]) good++; }
      // Случайный порядок даёт около половины пар — такой ответ оценивается в 0.
      out.points = Math.max(0, 2 * (good / total) - 1) * max;
    }
  } else if (q.type === 'match') {
    out.expected = q.pairs.map(([l, r]) => `${l} → ${r}`).join('; ');
    if (isEmpty(answer)) return out;
    const pairs = matchPairs(q, entry, answer);
    out.given = pairs.map((p) => `${p.left} → ${p.given ?? '—'}`).join('; ');
    out.points = (pairs.filter((p) => p.given === p.right).length / q.pairs.length) * max;
  }
  out.points = Math.round(out.points * 100) / 100;
  out.status = out.points >= max - 1e-9 ? 'correct' : out.points > 0 ? 'partial' : 'wrong';
  return out;
}

// вопрос на пары строками ученика: что выбрано и что верно (так же разбор показывает, какая пара неверна, 02.01)
export function matchPairs(q, entry, answer) {
  const choices = uniqueChoices(q);
  return entry.rows.map((pairIdx, row) => {
    const a = answer?.[row], [left, right] = q.pairs[pairIdx];
    return { left, right, given: a === undefined || a === null || a === '' ? null : choices[entry.perm[Number(a)]] ?? null };
  });
}

export function gradePractice(bank, task, answer, override) {
  const max = pointsOf(task);
  const { results, notes } = runPractice(task, answer);
  const per = max / results.length;
  const auto = Math.round(results.filter((r) => r.ok).length * per * 100) / 100;
  const points = override && Number.isFinite(override.points) ? Math.min(max, Math.max(0, override.points)) : auto;
  // Баллы по темам: каждый критерий отдаёт свою долю своей теме.
  // При ручной оценке учителя балл задания делится между темами пропорционально.
  const manual = !!(override && Number.isFinite(override.points));
  const topics = {};
  const skills = {};
  for (const r of results) {
    r.skill = bank.skillOfCheck(task.id, r.id);
    const got = manual ? per * (points / max) : r.ok ? per : 0;
    topics[r.topic] ??= { earned: 0, max: 0 };
    topics[r.topic].max += per;
    topics[r.topic].earned += got;
    if (r.skill) {
      skills[r.skill] ??= { earned: 0, max: 0 };
      skills[r.skill].max += per;
      skills[r.skill].earned += got;
    }
  }
  const empty = !String(answer || '').trim();
  return {
    id: task.id, topic: task.topic, level: task.level, max, points: Math.round(points * 100) / 100, auto,
    status: empty ? 'empty' : points >= max - 1e-9 ? 'correct' : points > 0 ? 'partial' : 'wrong',
    checks: results, notes, topics, skills, override: override || null,
  };
}

// Перед gradeAttempt на сервере: код практики JS / TS выполняется параллельно и без блокировки, оценка берёт его из кэша
export async function prepareAttempt(bank, layout, answers = {}) {
  const tasks = layout.items.map((e) => bank.itemById[e.id]).filter((it) => it && it.type === 'code');
  await Promise.all(tasks.map((it) => preparePractice(it, answers[it.id])));
}

// Итог по попытке.
export function gradeAttempt(bank, layout, answers = {}, overrides = {}) {
  const items = {};
  const byTopic = Object.fromEntries(bank.topics.map((t) => [t.id, { earned: 0, max: 0 }]));
  const byLevel = { 1: { earned: 0, max: 0 }, 2: { earned: 0, max: 0 }, 3: { earned: 0, max: 0 }, 4: { earned: 0, max: 0 } };
  // По навыкам отдельно считаем теорию (вопросы) и практику (код) — видно, «знает, но не применяет».
  const bySkill = {};
  const addSkill = (id, earned, mx, practice) => {
    if (!id || !bank.skills[id]) return;
    const s = (bySkill[id] ??= { earned: 0, max: 0, qEarned: 0, qMax: 0, pEarned: 0, pMax: 0 });
    s.earned += earned; s.max += mx;
    if (practice) { s.pEarned += earned; s.pMax += mx; } else { s.qEarned += earned; s.qMax += mx; }
  };
  let total = 0, max = 0, answered = 0;
  for (const entry of layout.items) {
    const item = bank.itemById[entry.id];
    if (!item) continue;
    let r;
    if (item.type === 'code') {
      r = gradePractice(bank, item, answers[item.id], overrides[item.id]);
      // тема старой попытки, которой в нынешнем банке нет (тестирование пересобрано из тестов уроков 28.11), заводится по ходу
      for (const [t, v] of Object.entries(r.topics)) { (byTopic[t] ??= { earned: 0, max: 0 }).earned += v.earned; byTopic[t].max += v.max; }
      for (const [k, v] of Object.entries(r.skills)) addSkill(k, v.earned, v.max, true);
    } else {
      r = gradeQuestion(item, entry, answers[item.id]);
      if (overrides[item.id] && Number.isFinite(overrides[item.id].points)) {
        r.auto = r.points;
        r.points = Math.min(r.max, Math.max(0, overrides[item.id].points));
        r.override = overrides[item.id];
        r.status = r.points >= r.max - 1e-9 ? 'correct' : r.points > 0 ? 'partial' : 'wrong';
      }
      (byTopic[item.topic] ??= { earned: 0, max: 0 }).earned += r.points;
      byTopic[item.topic].max += r.max;
      const sk = bank.skillsOfQuestion(item.id);
      r.skills = sk;
      for (const k of sk) addSkill(k, r.points / sk.length, r.max / sk.length, false);
    }
    if (r.status !== 'empty') answered++;
    byLevel[item.level].earned += r.points;
    byLevel[item.level].max += r.max;
    total += r.points;
    max += r.max;
    items[item.id] = r;
  }
  const round = (x) => Math.round(x * 100) / 100;
  for (const v of Object.values(byTopic)) { v.earned = round(v.earned); v.max = round(v.max); v.percent = v.max ? Math.round((v.earned / v.max) * 100) : 0; }
  for (const v of Object.values(byLevel)) { v.earned = round(v.earned); v.max = round(v.max); v.percent = v.max ? Math.round((v.earned / v.max) * 100) : 0; }
  const pct = (a, b) => (b ? Math.round((a / b) * 100) : null);
  for (const v of Object.values(bySkill)) {
    v.percent = pct(v.earned, v.max); v.theory = pct(v.qEarned, v.qMax); v.practice = pct(v.pEarned, v.pMax);
    for (const k of ['earned', 'max', 'qEarned', 'qMax', 'pEarned', 'pMax']) v[k] = round(v[k]);
  }
  return {
    total: round(total), max: round(max), percent: max ? Math.round((total / max) * 1000) / 10 : 0,
    answered, count: layout.items.length, byTopic, byLevel, bySkill, items,
  };
}

export const GRADES = [
  { min: 85, label: 'Отлично', short: '5', level: 'Высокий' },
  { min: 70, label: 'Хорошо', short: '4', level: 'Средний' },
  { min: 50, label: 'Удовлетворительно', short: '3', level: 'Базовый' },
  { min: 0, label: 'Не сдано', short: '2', level: 'Низкий' },
];

export function gradeFor(percent) {
  return GRADES.find((g) => percent >= g.min);
}

export function masteryLabel(percent) {
  if (percent >= 80) return 'усвоено';
  if (percent >= 60) return 'частично';
  return 'слабо';
}

export function bankStats(bank) {
  const perLevel = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let minutes = 0, points = 0;
  for (const q of bank.items) {
    perLevel[q.level]++;
    minutes += q.minutes || LEVELS[q.level].minutes;
    points += pointsOf(q);
  }
  return { total: bank.items.length, questions: bank.active.length, reserve: bank.questions.filter((q) => q.reserve && !q.retired).length, practice: bank.practice.length, perLevel, minutes: Math.round(minutes), points };
}
