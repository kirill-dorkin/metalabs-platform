// Тестирования курса (docs/ENGINE-TZ.md, раздел 8): семь коротких тестирований, состав которых собрал движок-конструктор.
// Для страницы теста каждое из них обычный банк (engine/exam.js): вход, таймер, проверка, итоги и PDF работают как раньше.
// Вопросы и задачи берутся из банков разделов (engine/banks): выбранные движком идут в тест, остальные остаются запасными
// («разные вопросы у соседей» берут замену из той же темы и части). Сборное тестирование объединяет два банка.
import crypto from 'node:crypto';
import { EXAMS, EXAM_BY_ID } from '../../engine/banks/index.js';
import { defineExam } from '../../engine/exam.js';
import * as kit from '../../engine/kit/index.js';
import { pack } from './learn.js';

// «HTML&CSS 1–13»; у сборного: «Git 1–4 + повторение: HTML&CSS»
function scopeLabel(P, exam) {
  const name = (t) => { const x = P.tracks.find((y) => y.id === t); return x?.prefix || x?.name || t; };
  const by = new Map();
  for (const l of exam.lessons) { const L = P.lessons[l]; if (L && EXAM_TRACK(L.track)) by.set(L.track, [...(by.get(L.track) || []), L.n]); }
  const now = [...by].map(([t, ns]) => `${name(t)} ${Math.min(...ns)}–${Math.max(...ns)}`).join(', ');
  const old = [...new Set(exam.again.map((l) => P.lessons[l]?.track).filter(EXAM_TRACK))].map(name).join(', ');
  return now + (old ? ' + повторение: ' + old : '');
}
// направление, по которому есть вопросы в банках (у вводного урока их нет)
const EXAM_TRACK = (t) => !!t && EXAMS.some((b) => !b.kit && !b.legacy && b.tracks.includes(t));

function build(P, id) {
  const plan = kit.examPlan(P, id);
  const chosen = new Set([...plan.parts[0].items, ...plan.parts[2].items]); // имена вида «html:t01-tag»
  const bases = [...new Set([...chosen].map((x) => x.split(':')[0]))].map((b) => EXAM_BY_ID[b]).filter(Boolean);
  if (!bases.length) return null; // у курса нет банков разделов: тестирование проводить не из чего
  const questions = [], practice = [], spare = [], used = new Set();
  for (const b of bases) {
    for (const q of b.questions) {
      const on = chosen.has(`${b.id}:${q.id}`);
      if (on) used.add(q.topic);
      questions.push({ ...q, reserve: !on, ...(q.code && !q.codeLang ? { codeLang: b.codeLang || 'html' } : {}) }); // язык подсветки у каждого банка свой
    }
    for (const p of b.practice) {
      if (!chosen.has(`${b.id}:${p.id}`)) { spare.push(p); continue; }
      practice.push(p);
      for (const c of p.checks || []) used.add(c.topic || p.topic); // критерии задачи отдают баллы своим темам: эти темы нужны в итогах
      used.add(p.topic);
    }
  }
  const f = kit.examFrame(P.lesson);
  const bank = defineExam({
    id, kit: true, block: bases[0].block, title: P.exams[id].title, lessons: scopeLabel(P, P.exams[id]),
    about: bases.map((b) => b.about).filter(Boolean).join('; '), tracks: [...new Set(bases.flatMap((b) => b.tracks))],
    codeLang: bases[0].codeLang, version: 'kit-' + crypto.createHash('sha1').update([...chosen].sort().join('|')).digest('hex').slice(0, 8),
    needs: kit.examNeeds(P, id), duration: f.questions + f.code, // окно тестирования: вопросы и код; расчётное время в полтора раза меньше
    topics: bases.flatMap((b) => b.topics.filter((t) => used.has(t.id))), questions, practice,
    skills: Object.assign({}, ...bases.map((b) => b.skills)), questionSkills: Object.assign({}, ...bases.map((b) => b.questionSkills)),
    checkSkills: Object.assign({}, ...bases.map((b) => b.checkSkills)), solutions: Object.assign({}, ...bases.map((b) => b.solutions)),
  });
  for (const p of spare) bank.itemById[p.id] ??= p; // задача, которую движок позже заменит другой, останется проверяемой в старых попытках
  return bank;
}

// Один раз на процесс: до первого запроса к серверу. Повторный вызов ничего не делает.
let ready = null;
export const kitExamsReady = () => (ready ||= (async () => {
  const P = await pack();
  for (const id of Object.keys(P.exams || {})) {
    if (EXAM_BY_ID[id]) continue;
    const bank = build(P, id);
    if (bank) { EXAMS.push(bank); EXAM_BY_ID[id] = bank; }
  }
})());
