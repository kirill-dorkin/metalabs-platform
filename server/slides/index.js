// Файл урока для /api/slides: course/<трек>/<NN>/lesson.js — полный (преподавателю, практика, после урока)
// или версия без ответов (до урока и во время объяснения) — её делает stripAnswers при первом запросе.
// Копий уроков в git больше нет: на Vercel эти файлы попадают в функцию через includeFiles (vercel.json).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { stripAnswers } from './strip-answers.js';

// Путь через process.env — нарочно: иначе трассировка файлов Vercel (nft) видит «course/…/lesson.js» из переменных
// и кладёт в функцию весь course/ (решения, архивы — десятки МБ). Нужные файлы перечислены в includeFiles.
export const COURSE_DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), process.env.ML_COURSE_DIR || '../../course');
const ID_RE = /^([a-z]+)\/(\d{2})$/;
const cache = new Map();

export const lessonFile = (id) => { const m = ID_RE.exec(String(id)); return m ? path.join(COURSE_DIR, m[1], m[2], 'lesson.js') : null; };

// variant: 'full' | 'live' → текст файла или null, если урока нет
export function lessonSource(id, variant) {
  const key = id + ':' + variant;
  if (!cache.has(key)) {
    const f = lessonFile(id);
    let text = f && fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null;
    if (text != null && variant === 'live') text = stripAnswers(text);
    cache.set(key, text);
  }
  return cache.get(key);
}
