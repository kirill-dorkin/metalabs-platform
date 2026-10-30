// Платформа MetaLabs — одно Express-приложение:
//   /quiz/…    тесты после уроков (apps/quiz)
//   /exam/…    итоговые тесты блоков (apps/exam)
//   /teacher   общий вход учителя: ссылки в оба кабинета и перенос данных
// Курс (презентации и материалы) — статический сайт из dist/ (scripts/build-site.mjs).
// На Vercel статику отдаёт CDN, а это приложение — одна функция api/index.js.
import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApp as createQuiz } from '../apps/quiz/src/app.js';
import { createApp as createExam } from '../apps/exam/src/app.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));

export function createPlatform({ staticDir } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use('/quiz', createQuiz());
  app.use('/exam', createExam());
  app.get('/teacher', (req, res) => res.sendFile(path.join(HERE, 'pages', 'teacher.html')));
  // локально — сайт курса из dist/ (на Vercel его отдаёт CDN)
  if (staticDir) app.use(express.static(staticDir, { extensions: ['html'] }));
  return app;
}
