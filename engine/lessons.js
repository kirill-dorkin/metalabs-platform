// Тесты после уроков: banks/lessons.json — его собирает курс (course/scripts/export-quizzes.mjs) из quiz.json уроков.
// Вопрос: { id, skill, slide, type: single | multi, text, code?, options[], correct: число | [числа], explain }
// Оценка строгая: вопрос засчитан, только если выбраны ровно верные варианты.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const FILE = process.env.QUIZ_BANK || path.join(path.dirname(fileURLToPath(import.meta.url)), 'banks', 'lessons.json');

// Git вынесен из HTML&CSS в свой курс: старые результаты (html/14–17) — те же уроки git/01–04.
// В базе ничего не переписываем: при чтении старый id считается новым.
export const LEGACY = { 'html/14': 'git/01', 'html/15': 'git/02', 'html/16': 'git/03', 'html/17': 'git/04' };
export const canon = (id) => LEGACY[id] || id;
export const idsOf = (id) => [id, ...Object.keys(LEGACY).filter((k) => LEGACY[k] === id)];

let cache = null;
export function loadBank() {
  if (cache) return cache;
  const raw = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : { slidesUrl: '', lessons: [] };
  const lessons = raw.lessons.filter((l) => l.questions?.length);
  const byId = Object.fromEntries(lessons.map((l) => [l.id, l]));
  for (const [old, now] of Object.entries(LEGACY)) if (byId[now]) byId[old] = byId[now];
  cache = { slidesUrl: process.env.SLIDES_URL || raw.slidesUrl || '', lessons, byId };
  return cache;
}

// Для тестов: подменить банк
export function setBankForTests(bank) {
  cache = { slidesUrl: bank.slidesUrl || '', lessons: bank.lessons, byId: Object.fromEntries(bank.lessons.map((l) => [l.id, l])) };
}

export const correctSet = (q) => [].concat(q.correct).sort((a, b) => a - b);

// Ссылка на слайд урока: /js/14/#s5 (курс на том же сайте) или https://…/js/14/#s5. Номер из файла урока, поэтому «s» (engine.js, fromHash)
// path — адрес урока для этого ученика, с кодом ссылки (cabinet.selfLink): без кода презентация на новом устройстве не открывается (02.01)
export function slideUrl(lessonId, slide, path = `/${lessonId}/`) {
  const base = loadBank().slidesUrl.replace(/\/$/, '');
  return base + path + (slide ? '#' + (Number(slide) ? 's' : '') + slide : '');
}

export function gradeQuestion(q, chosen) {
  const want = correctSet(q);
  const got = [...new Set(chosen || [])].sort((a, b) => a - b);
  return got.length === want.length && got.every((v, i) => v === want[i]);
}
