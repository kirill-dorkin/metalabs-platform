// Платформа MetaLabs — одно приложение:
//   /api/…                  сервер (server/api.js)
//   /quiz/ /exam/ /teacher/  страницы тестов и кабинета (web/ → dist/)
//   /, /html/01/ …          курс: презентации и материалы (course/ → dist/)
// На Vercel страницы и курс отдаёт CDN из dist/, а функция api/index.js обслуживает только /api.
// Локально (server/dev.mjs и тесты) всё отдаёт это приложение.
import express from 'express';
import { createApi } from './api.js';

export function createPlatform({ staticDir } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
  });
  app.use('/api', createApi());
  // короткая ссылка пробного урока (24.12, Кирилл: «у пробного урока простая ссылка должна быть, которую легко открыть»):
  // /p/код → презентация показа; то же правило в vercel.json
  app.get(/^\/p\/([a-z0-9]{8})\/?$/, (req, res) => res.redirect(302, '/free/01/?live=' + req.params[0]));
  if (staticDir) {
    // те же правила, что routes в vercel.json
    app.get(/^\/(quiz|exam)\/teacher\/?$/, (req, res) => res.redirect(301, '/teacher/' + (req.path.startsWith('/quiz') ? 'lessons' : 'exams')));
    app.get(/^\/teacher$/, (req, res) => res.redirect(301, '/teacher/'));
    app.get(/^\/manager$/, (req, res) => res.redirect(301, '/manager/'));
    app.get(/^\/clients$/, (req, res) => res.redirect(301, '/clients/'));
    app.get(/^\/(quiz|exam)\/test\/?$/, (req, res) => res.sendFile(req.path.split('/')[1] + '/test.html', { root: staticDir }));
    app.use(express.static(staticDir, { extensions: ['html'] }));
    // раздел кабинета в пути (/me/train/typing, /teacher/groups/7): та же страница кабинета, раздел она выберет сама (web/app/core.js cleanUrls)
    app.get(/^\/(me|teacher|manager|clients)\/[^.]+$/, (req, res) => res.sendFile(req.path.split('/')[1] + '/index.html', { root: staticDir }));
    app.use((req, res) => res.status(404).sendFile('404.html', { root: staticDir }));
  }
  return app;
}
