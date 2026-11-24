// Все банки итоговых тестов. Новый блок: папка banks/bN с index.js (defineExam) и строка здесь.
import html from './html/index.js';
import git from './git/index.js';
import b1 from './b1/index.js';
import b2 from './b2/index.js';
import js from './js/index.js';
import ts from './ts/index.js';
import b3 from './b3/index.js';
import b4 from './b4/index.js';

// b1 «Вёрстка и Git» — с 20.11 только для старых попыток (legacy): новые тестирования — html и git отдельно;
// b2 «JavaScript и TypeScript» — так же с 24.11: новые — js и ts отдельно
export const EXAMS = [html, git, b1, js, ts, b2, b3, b4];
export const EXAM_BY_ID = Object.fromEntries(EXAMS.map((b) => [b.id, b]));
export const DEFAULT_EXAM = 'b1';

export function examBank(id) {
  return EXAM_BY_ID[id || DEFAULT_EXAM] || null;
}
