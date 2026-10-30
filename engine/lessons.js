// Тесты после уроков: banks/lessons.json — его собирает курс (course/scripts/export-quizzes.mjs) из quiz.json уроков.
// Вопрос: { id, skill, slide, type: single | multi, text, code?, options[], correct: число | [числа], explain }
// Оценка строгая: вопрос засчитан, только если выбраны ровно верные варианты.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = process.env.QUIZ_BANK || path.join(path.dirname(fileURLToPath(import.meta.url)), 'banks', 'lessons.json');

let cache = null;
export function loadBank() {
  if (cache) return cache;
  const raw = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { slidesUrl: '', lessons: [] };
  const lessons = raw.lessons.filter((l) => l.questions?.length);
  const byId = Object.fromEntries(lessons.map((l) => [l.id, l]));
  cache = { slidesUrl: process.env.SLIDES_URL || raw.slidesUrl || '', lessons, byId };
  return cache;
}

// Для тестов: подменить банк
export function setBankForTests(bank) {
  cache = { slidesUrl: bank.slidesUrl || '', lessons: bank.lessons, byId: Object.fromEntries(bank.lessons.map((l) => [l.id, l])) };
}

export const correctSet = (q) => [].concat(q.correct).sort((a, b) => a - b);

// Ссылка на слайд урока: /js/14/#5 (курс на том же сайте) или https://…/js/14/#5
export function slideUrl(lessonId, slide) {
  const base = loadBank().slidesUrl.replace(/\/$/, '');
  return base + '/' + lessonId + '/' + (slide ? '#' + slide : '');
}

export function gradeQuestion(q, chosen) {
  const want = correctSet(q);
  const got = [...new Set(chosen || [])].sort((a, b) => a - b);
  return got.length === want.length && got.every((v, i) => v === want[i]);
}
