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
  const codeTries = new Map(); // защита от перебора кодов: 20 попыток в минуту с адреса
  app.post('/api/student/check-code', wrap(async (req, res) => {
    const ip = clientIp(req);
    const rec = codeTries.get(ip) || { n: 0, at: Date.now() };
    if (Date.now() - rec.at > 60_000) Object.assign(rec, { n: 0, at: Date.now() });
    if (++rec.n > 20) return res.status(429).json({ error: 'Слишком много попыток. Подождите минуту.' });
    codeTries.set(ip, rec);
    res.json(await svc.checkCode(req.body?.code));
  }));
  app.post('/api/student/join', wrap(async (req, res) => res.json(await svc.join(req.body || {}))));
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

  const t = express.Router();
  t.use(requireTeacher);
  t.get('/lessons', (req, res) => res.json(svc.lessons()));
  t.get('/lessons/:track/:n', (req, res) => res.json(svc.lessonBank(req.params.track + '/' + req.params.n)));
  t.get('/groups', wrap(async (req, res) => res.json(await svc.listGroups())));
  t.post('/groups', wrap(async (req, res) => res.json(await svc.saveGroup(req.body || {}))));
  t.put('/groups/:id', wrap(async (req, res) => res.json(await svc.saveGroup({ ...(req.body || {}), id: req.params.id }))));
  t.delete('/groups/:id', wrap(async (req, res) => res.json(await svc.deleteGroup(req.params.id))));
  t.get('/groups/:id/journal', wrap(async (req, res) => res.json(await svc.journal(req.params.id))));
  t.get('/groups/:id/journal.csv', wrap(async (req, res) => {
    const j = await svc.journal(req.params.id);
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename*=UTF-8''${encodeURIComponent('Журнал ' + j.group.name + '.csv')}`);
    res.send(svc.journalCsv(j));
  }));
  t.get('/sessions', wrap(async (req, res) => res.json(await svc.listSessions(req.query.group ? String(req.query.group) : undefined))));
  t.post('/sessions', wrap(async (req, res) => res.json(await svc.createSession(req.body || {}))));
  t.get('/sessions/:id', wrap(async (req, res) => res.json(await svc.sessionDetail(req.params.id))));
  t.post('/sessions/:id/status', wrap(async (req, res) => res.json(await svc.setSessionStatus(req.params.id, req.body?.status))));
  t.delete('/sessions/:id', wrap(async (req, res) => res.json(await svc.deleteSession(req.params.id))));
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
