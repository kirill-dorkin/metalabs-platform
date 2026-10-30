// Все банки итоговых тестов. Новый блок: папка banks/bN с index.js (defineExam) и строка здесь.
import b1 from './b1/index.js';
import b2 from './b2/index.js';
import b3 from './b3/index.js';
import b4 from './b4/index.js';

export const EXAMS = [b1, b2, b3, b4];
export const EXAM_BY_ID = Object.fromEntries(EXAMS.map((b) => [b.id, b]));
export const DEFAULT_EXAM = 'b1';

export function examBank(id) {
  return EXAM_BY_ID[id || DEFAULT_EXAM] || null;
}
