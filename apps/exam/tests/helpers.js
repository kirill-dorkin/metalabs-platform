import { ITEM_BY_ID, uniqueChoices } from '../src/grading/grade.js';
import { SOLUTIONS } from '../src/bank/solutions.js';

// Правильный ответ в «экранных» индексах для данной раскладки.
export function correctAnswer(entry) {
  const q = ITEM_BY_ID[entry.id];
  if (q.type === 'single') return entry.perm.indexOf(q.correct);
  if (q.type === 'multi') return q.correct.map((c) => entry.perm.indexOf(c));
  if (q.type === 'text') return q.accept[0];
  if (q.type === 'order') return q.items.map((_, i) => entry.perm.indexOf(i));
  if (q.type === 'match') {
    const choices = uniqueChoices(q);
    return Object.fromEntries(entry.rows.map((pairIdx, row) => [row, entry.perm.indexOf(choices.indexOf(q.pairs[pairIdx][1]))]));
  }
  if (q.type === 'code') return SOLUTIONS[q.id];
  return null;
}

