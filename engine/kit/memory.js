// Память: срок годности навыка (docs/ENGINE-TZ.md, раздел 6). Состояние не хранится: оно считается из ответов ученика.
// Ответ: { at: время, ok: верно ли, how: чем дан ответ (pick, build, write, make), retry: повтор того же упражнения в тот же день }.
import { HOW, strength, round1 } from './standard.js';

const DAY = 864e5;
// Ранний ответ (в первой половине срока) это тренировка, а не проверка памяти: срок и ступень не меняются.
// Иначе старательный ученик, который занимается каждый день, вечно сдвигал бы срок и не поднимался бы выше.
// Половина срока: договорённость, а не результат исследования; проверяется калибровкой ниже.
export const EARLY = 0.5;
export const TARGET = 0.85; // к проверке должны помнить 85% (середина диапазона 80–90%)

const span = (days, stage) => days[Math.min(stage, days.length) - 1] * DAY;

// Проиграть ответы по порядку. checks: проверки памяти «в срок» (для калибровки сроков).
function replay(events, skill, days) {
  const proof = strength(skill.proof || 'pick');
  let stage = 0, weak = false, since = null, lastAt = null, tries = 0, right = 0, rung = 0;
  let first = null, comeback = null, open = null; // первое подтверждение; первое подтверждение после ошибки; начало текущего провала
  const checks = [], lapses = []; // lapses: когда навык был «не получается» или просрочен: [с, по]
  for (const e of events) {
    lastAt = e.at; tries++;
    const r = Math.min(strength(e.how), 2); // ступень лестницы упражнений: 0 узнал, 1 собрал, 2 написал (и сделал в задании)
    if (e.retry) { if (e.ok) right++; continue; } // повтор в тот же день: память на ответ, а не навык
    const until = stage >= 1 && !weak ? since + span(days, stage) : null;
    if (until !== null && e.at > until && open === null) open = until; // срок истёк раньше этого ответа
    const timely = stage >= 1 && !weak && e.at - since >= EARLY * span(days, stage);
    if (timely && (e.ok ? strength(e.how) >= proof : true)) checks.push({ stage, days: (e.at - since) / DAY, ok: e.ok });
    if (!e.ok) {
      if (!weak) stage = Math.max(0, stage - 1); // одна ошибка: на ступень ниже, а не в ноль
      if (open === null && first !== null) open = e.at;
      weak = true;
      rung = Math.max(0, r - 1);
      continue;
    }
    right++;
    rung = Math.min(2, r + 1);
    if (strength(e.how) < proof) continue; // вид слабее, чем требует навык: тренировка, не подтверждение
    if (weak && comeback === null) comeback = e.at; // ошибся и исправился: и на самом первом ответе тоже
    if (weak || stage === 0) { weak = false; stage = Math.max(1, stage); since = e.at; } else if (timely) { stage++; since = e.at; }
    if (first === null) first = e.at;
    if (open !== null) { lapses.push([open, e.at]); open = null; }
  }
  return { stage, weak, since, lastAt, tries, right, rung, checks, first, comeback, open, lapses };
}

// Состояние навыка ученика на момент now.
//   level: new не начат · weak не получается · seen знакомо (верные ответы есть, подтверждения нужного вида нет) ·
//          intro знакомство (1) · consolidating закрепляется (2) · mastered освоен (3 и выше)
//   confirmed: подтверждён и срок не истёк (это и считается в «подтверждено N из M»)
export function skillState(events, skill, days, now = Date.now()) {
  const r = replay(events, skill, days);
  const validUntil = r.stage >= 1 && !r.weak ? r.since + span(days, r.stage) : null;
  const expired = validUntil !== null && now > validUntil;
  const level = !r.tries ? 'new' : r.weak ? 'weak' : r.stage === 0 ? 'seen' : r.stage === 1 ? 'intro' : r.stage === 2 ? 'consolidating' : 'mastered';
  return {
    level, stage: r.stage, weak: r.weak, expired, due: r.weak || expired, confirmed: r.stage >= 1 && !r.weak && !expired,
    validUntil, since: r.since, lastAt: r.lastAt, tries: r.tries, right: r.right,
    first: r.first, comeback: r.comeback, // когда подтверждён впервые; когда возвращён после ошибки (для ачивок)
    lapses: r.open !== null ? [...r.lapses, [r.open, null]] : expired ? [...r.lapses, [validUntil, null]] : r.lapses,
    rung: HOW[r.rung], // какой вид упражнения дать следующим
    overdue: expired ? round1((now - validUntil) / span(days, r.stage)) : 0, // на сколько сроков просрочен: кого проверять первым
  };
}

// Знакомство без давления (docs/STANDARD.md, 2.10): навык первой недели, на который ученик ещё ни разу не ответил верно.
// Ошибка возвращает его на повтор с объяснением, как всегда, но ученику его не называют «не получается»
export const gentle = (skill, state) => !!skill?.intro && !!state?.weak && !state.right;

export const LEVELS = { new: 'не начат', weak: 'не получается', seen: 'знакомо', intro: 'знакомство', consolidating: 'закрепляется', mastered: 'освоен' };

// Все навыки ученика: answers: [{ skill, at, ok, how, retry }] по времени → { навык: состояние }
export function states(pack, answers, now = Date.now()) {
  const by = new Map();
  for (const a of answers) if (pack.skills[a.skill]) (by.get(a.skill) || by.set(a.skill, []).get(a.skill)).push(a);
  return Object.fromEntries([...by].map(([id, list]) => [id, skillState(list, pack.skills[id], pack.memory.days, now)]));
}
export const NEW = Object.freeze({ level: 'new', stage: 0, weak: false, expired: false, due: false, confirmed: false, validUntil: null, tries: 0, right: 0, rung: 'pick', overdue: 0, first: null, comeback: null, lapses: [] });

// Проверки памяти «в срок» по всем ученикам: сырьё для калибровки
export function memoryChecks(pack, answersByStudent) {
  const out = [];
  for (const answers of answersByStudent) {
    const by = new Map();
    for (const a of answers) if (pack.skills[a.skill]) (by.get(a.skill) || by.set(a.skill, []).get(a.skill)).push(a);
    for (const [id, list] of by) out.push(...replay(list, pack.skills[id], pack.memory.days).checks);
  }
  return out;
}

// Калибровка сроков по данным (раздел 6). Модель забывания как у Duolingo (Settles, Meeder, 2016): доля помнящих
// падает вдвое за период полураспада h: p(t) = 2^(−t/h). По фактической доле верных на ступени находим h
// и ставим срок так, чтобы к проверке помнили target. Правим только при min ответах и не дальше чем вдвое от исходного срока.
export function calibrate(checks, days, { target = TARGET, min = 30 } = {}) {
  const next = [...days], changes = [];
  days.forEach((was, i) => {
    const list = checks.filter((c) => Math.min(c.stage, days.length) === i + 1);
    if (list.length < min) return;
    const rate = list.filter((c) => c.ok).length / list.length;
    const mean = list.reduce((a, c) => a + c.days, 0) / list.length;
    // доля 0 или 1 периода полураспада не даёт: двигаем срок до границы
    const ideal = rate <= 0 ? 0 : rate >= 1 ? Infinity : (-mean / Math.log2(rate)) * Math.log2(1 / target);
    const now = Math.max(1, Math.round(Math.min(was * 2, Math.max(was / 2, ideal))));
    if (now !== was) changes.push({ stage: i + 1, was, now, answers: list.length, rate: Math.round(rate * 100) });
    next[i] = now;
  });
  for (let i = 1; i < next.length; i++) if (next[i] <= next[i - 1]) next[i] = next[i - 1] + 1; // сроки растут от ступени к ступени
  return { days: next, changes };
}
