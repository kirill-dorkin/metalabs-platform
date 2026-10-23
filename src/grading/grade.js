import { QUESTIONS } from '../bank/questions.js';
import { PRACTICE, runPractice } from '../bank/practice.js';
import { TOPICS, LEVELS, TOPIC_BY_ID } from '../bank/topics.js';
import { SKILLS, skillsOfQuestion, skillOfCheck } from '../bank/skills.js';

export const BANK_VERSION = '2026.10-l15';

export const ACTIVE_QUESTIONS = QUESTIONS.filter((q) => !q.reserve);
export const ALL_ITEMS = [...ACTIVE_QUESTIONS, ...PRACTICE];
const ANY_BY_ID = Object.fromEntries([...QUESTIONS, ...PRACTICE].map((q) => [q.id, q]));
export const ITEM_BY_ID = ANY_BY_ID;

const TOPIC_ORDER = Object.fromEntries(TOPICS.map((t, i) => [t.id, i]));

export const pointsOf = (item) => LEVELS[item.level].points;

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
export function buildLayout(seed) {
  const rand = rng(seed);
  const groups = new Map();
  for (const q of ACTIVE_QUESTIONS) {
    const key = `${q.level}-${String(TOPIC_ORDER[q.topic]).padStart(2, '0')}`;
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(q);
  }
  const ordered = [];
  for (const key of [...groups.keys()].sort()) {
    const list = groups.get(key);
    for (const i of shuffledIndexes(list.length, rand)) ordered.push(list[i]);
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
  for (const p of PRACTICE) entries.push({ id: p.id });
  return { version: BANK_VERSION, items: entries };
}

// Вопрос в том виде, в каком его видит ученик (без правильных ответов).
export function publicItem(entry, index) {
  const q = ITEM_BY_ID[entry.id];
  const base = {
    id: q.id, n: index + 1, type: q.type, level: q.level, topic: q.topic,
    topicTitle: TOPIC_BY_ID[q.topic]?.title, points: pointsOf(q),
    text: q.text, code: q.code || null, codeLang: q.codeLang || (q.code ? 'html' : null),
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
    });
  }
  return base;
}

function normText(v, q) {
  let s = String(v ?? '').toLowerCase().replace(/ё/g, 'е').trim();
  if (q.stripProperty) s = s.replace(new RegExp(`^${q.stripProperty}\\s*:`), '');
  s = s.replace(/;+\s*$/, '').replace(/\s+/g, ' ').replace(/\s*,\s*/g, ', ').replace(/\(\s+/g, '(').replace(/\s+\)/g, ')').trim();
  if (q.numeric) s = s.replace(/\s*px$/, '').replace(',', '.');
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
    const choices = uniqueChoices(q);
    out.expected = q.pairs.map(([l, r]) => `${l} → ${r}`).join('; ');
    if (isEmpty(answer)) return out;
    let good = 0;
    const given = [];
    entry.rows.forEach((pairIdx, displayRow) => {
      const a = answer[displayRow];
      const choice = a === undefined || a === null || a === '' ? null : choices[entry.perm[Number(a)]];
      given.push(`${q.pairs[pairIdx][0]} → ${choice ?? '—'}`);
      if (choice === q.pairs[pairIdx][1]) good++;
    });
    out.given = given.join('; ');
    out.points = (good / q.pairs.length) * max;
  }
  out.points = Math.round(out.points * 100) / 100;
  out.status = out.points >= max - 1e-9 ? 'correct' : out.points > 0 ? 'partial' : 'wrong';
  return out;
}

export function gradePractice(task, answer, override) {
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
    r.skill = skillOfCheck(task.id, r.id);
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

// Итог по попытке.
export function gradeAttempt(layout, answers = {}, overrides = {}) {
  const items = {};
  const byTopic = Object.fromEntries(TOPICS.map((t) => [t.id, { earned: 0, max: 0 }]));
  const byLevel = { 1: { earned: 0, max: 0 }, 2: { earned: 0, max: 0 }, 3: { earned: 0, max: 0 }, 4: { earned: 0, max: 0 } };
  // По навыкам отдельно считаем теорию (вопросы) и практику (код) — видно, «знает, но не применяет».
  const bySkill = {};
  const addSkill = (id, earned, mx, practice) => {
    if (!id || !SKILLS[id]) return;
    const s = (bySkill[id] ??= { earned: 0, max: 0, qEarned: 0, qMax: 0, pEarned: 0, pMax: 0 });
    s.earned += earned; s.max += mx;
    if (practice) { s.pEarned += earned; s.pMax += mx; } else { s.qEarned += earned; s.qMax += mx; }
  };
  let total = 0, max = 0, answered = 0;
  for (const entry of layout.items) {
    const item = ITEM_BY_ID[entry.id];
    if (!item) continue;
    let r;
    if (item.type === 'code') {
      r = gradePractice(item, answers[item.id], overrides[item.id]);
      for (const [t, v] of Object.entries(r.topics)) { byTopic[t].earned += v.earned; byTopic[t].max += v.max; }
      for (const [k, v] of Object.entries(r.skills)) addSkill(k, v.earned, v.max, true);
    } else {
      r = gradeQuestion(item, entry, answers[item.id]);
      if (overrides[item.id] && Number.isFinite(overrides[item.id].points)) {
        r.auto = r.points;
        r.points = Math.min(r.max, Math.max(0, overrides[item.id].points));
        r.override = overrides[item.id];
        r.status = r.points >= r.max - 1e-9 ? 'correct' : r.points > 0 ? 'partial' : 'wrong';
      }
      byTopic[item.topic].earned += r.points;
      byTopic[item.topic].max += r.max;
      const sk = skillsOfQuestion(item.id);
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
  { min: 0, label: 'Не сдал', short: '2', level: 'Низкий' },
];

export function gradeFor(percent) {
  return GRADES.find((g) => percent >= g.min);
}

export function masteryLabel(percent) {
  if (percent >= 80) return 'усвоено';
  if (percent >= 60) return 'частично';
  return 'слабо';
}

export function bankStats() {
  const perLevel = { 1: 0, 2: 0, 3: 0, 4: 0 };
  let minutes = 0, points = 0;
  for (const q of ALL_ITEMS) {
    perLevel[q.level]++;
    minutes += q.minutes || LEVELS[q.level].minutes;
    points += pointsOf(q);
  }
  return { total: ALL_ITEMS.length, questions: ACTIVE_QUESTIONS.length, reserve: QUESTIONS.length - ACTIVE_QUESTIONS.length, practice: PRACTICE.length, perLevel, minutes: Math.round(minutes), points };
}
