import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as svc from './service.js';
import { checkPassword, issueCookie, clearCookie, isTeacher, requireTeacher, usingDefaultPassword } from './auth.js';
import { getDb } from './db.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const isDeployed = () => !!(process.env.VERCEL || process.env.NODE_ENV === 'production');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const clientIp = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
const token = (req) => String(req.headers['x-attempt-token'] || '').trim();

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({ limit: '200kb' }));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // ───────── Ученик
  const tries = new Map(); // защита от спама: 30 новых попыток в минуту с адреса
  const limit = (req, res, next) => {
    const ip = clientIp(req);
    const rec = tries.get(ip) || { n: 0, at: Date.now() };
    if (Date.now() - rec.at > 60_000) Object.assign(rec, { n: 0, at: Date.now() });
    tries.set(ip, rec);
    if (++rec.n > 30) return res.status(429).json({ error: 'Слишком много попыток. Подождите минуту.' });
    next();
  };
  app.get('/api/lessons', (req, res) => res.json(svc.lessons()));
  app.post('/api/student/start', limit, wrap(async (req, res) => res.json(await svc.start(req.body || {}))));
  app.post('/api/student/retake', limit, wrap(async (req, res) => res.json(await svc.retake(token(req)))));
  app.get('/api/student/state', wrap(async (req, res) => res.json(await svc.studentState(token(req)))));
  app.put('/api/student/answer', wrap(async (req, res) => res.json(await svc.saveAnswer(token(req), req.body || {}))));
  app.post('/api/student/finish', wrap(async (req, res) => res.json(await svc.finish(token(req)))));

  // ───────── Преподаватель
  app.get('/api/teacher/me', (req, res) => res.json({ teacher: isTeacher(req), defaultPassword: usingDefaultPassword(), deployed: isDeployed() }));
  app.post('/api/teacher/login', (req, res) => {
    if (isDeployed() && usingDefaultPassword()) return res.status(403).json({ error: 'На сервере не задан TEACHER_PASSWORD — вход закрыт.' });
    const r = checkPassword(req.body?.password, clientIp(req));
    if (r.locked) return res.status(429).json({ error: 'Слишком много попыток. Подождите минуту.' });
    if (!r.ok) return res.status(401).json({ error: 'Неверный пароль' });
    issueCookie(res, req.secure);
    res.json({ ok: true });
  });
  app.post('/api/teacher/logout', (req, res) => { clearCookie(res); res.json({ ok: true }); });

  const csv = (res, name, body) => {
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent(name + '.csv')}`);
    res.send(body);
  };
  const t = express.Router();
  t.use(requireTeacher);
  t.get('/lessons', (req, res) => res.json(svc.lessons()));
  t.get('/bank/:track/:n', (req, res) => res.json(svc.lessonBank(req.params.track + '/' + req.params.n)));
  t.get('/overview', wrap(async (req, res) => res.json(await svc.overview(req.query.since))));
  t.get('/results/:track/:n', wrap(async (req, res) => res.json(await svc.lessonResults(req.params.track + '/' + req.params.n, req.query.since))));
  t.get('/results/:track/:n/csv', wrap(async (req, res) => {
    const r = await svc.lessonResults(req.params.track + '/' + req.params.n, req.query.since);
    csv(res, r.lesson.title, svc.lessonCsv(r));
  }));
  t.get('/students', wrap(async (req, res) => res.json(await svc.studentsTable(req.query.since))));
  t.get('/students/csv', wrap(async (req, res) => csv(res, 'Ученики', svc.studentsCsv(await svc.studentsTable(req.query.since)))));
  t.get('/attempts/:id', wrap(async (req, res) => res.json(await svc.attemptDetail(req.params.id))));
  t.delete('/attempts/:id', wrap(async (req, res) => res.json(await svc.deleteAttempt(req.params.id))));
  app.use('/api/teacher', t);

  app.get('/api/health', wrap(async (req, res) => { const db = await getDb(); res.json({ ok: true, db: db.kind, lessons: svc.lessons().length }); }));

  // ───────── Страницы
  app.use(express.static(path.join(ROOT, 'public'), { extensions: ['html'] }));
  app.get('/teacher', (req, res) => res.sendFile(path.join(ROOT, 'public', 'teacher.html')));
  app.get('/quiz', (req, res) => res.sendFile(path.join(ROOT, 'public', 'quiz.html')));
  app.use('/api', (req, res) => res.status(404).json({ error: 'Не найдено' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || (err.type === 'entity.too.large' ? 413 : err.type === 'entity.parse.failed' ? 400 : 500);
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Ошибка сервера. Попробуйте ещё раз.' : err.message, field: err.field, finished: err.finished });
  });
  return app;
}
