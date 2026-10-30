import express from 'express';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as svc from './service.js';
import { checkPassword, issueCookie, clearCookie, isTeacher, requireTeacher, usingDefaultPassword } from './auth.js';
import { buildStats } from './report/stats.js';
import { renderPdf } from './report/pdf.js';
import { renderCsv } from './report/csv.js';
import { QUESTIONS } from './bank/questions.js';
import { PRACTICE } from './bank/practice.js';
import { SOLUTIONS } from './bank/solutions.js';
import { SKILLS } from './bank/skills.js';
import { TOPICS, LEVELS } from './bank/topics.js';
import { bankStats, pointsOf, uniqueChoices, gradeAttempt, ITEM_BY_ID, publicItem } from './grading/grade.js';
import { getDb } from './db.js';
import * as admin from './admin.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const isDeployed = () => !!(process.env.VERCEL || process.env.NODE_ENV === 'production');

const wrap = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const clientIp = (req) => String(req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').split(',')[0].trim();
const studentToken = (req) => String(req.headers['x-attempt-token'] || '').trim();

function safeFileName(s) {
  return String(s).replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, '_').slice(0, 80) || 'report';
}

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', true);
  app.use(express.json({ limit: '400kb' }));
  app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'same-origin');
    if (req.path.startsWith('/api/')) res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // ───────── Ученик
  const codeTries = new Map();
  app.post('/api/student/check-code', wrap(async (req, res) => {
    const ip = clientIp(req);
    const rec = codeTries.get(ip) || { n: 0, t: Date.now() };
    if (Date.now() - rec.t > 60_000) { rec.n = 0; rec.t = Date.now(); }
    if (rec.n >= 25) return res.status(429).json({ error: 'Слишком много попыток. Подождите минуту.' });
    try { res.json(await svc.checkCode(req.body?.code)); } catch (e) { rec.n++; codeTries.set(ip, rec); throw e; }
  }));
  app.post('/api/student/join', wrap(async (req, res) => {
    const b = req.body || {};
    const r = await svc.join({ ...b, ip: clientIp(req), ua: req.headers['user-agent'] });
    res.json(r);
  }));
  app.get('/api/student/state', wrap(async (req, res) => res.json(await svc.studentState(studentToken(req)))));
  app.post('/api/student/start', wrap(async (req, res) => res.json(await svc.startAttempt(studentToken(req)))));
  app.put('/api/student/answers', wrap(async (req, res) => res.json(await svc.saveAnswers(studentToken(req), req.body || {}))));
  app.post('/api/student/event', wrap(async (req, res) => res.json(await svc.logEvent(studentToken(req), req.body || {}))));
  app.post('/api/student/finish', wrap(async (req, res) => {
    const b = req.body || {};
    if (b.answers) { try { await svc.saveAnswers(studentToken(req), b); } catch (e) { if (!e.finished) throw e; } }
    res.json(await svc.finishByStudent(studentToken(req)));
  }));

  // ───────── Учитель: вход
  app.get('/api/teacher/me', (req, res) => res.json({ teacher: isTeacher(req), defaultPassword: usingDefaultPassword(), deployed: isDeployed() }));
  app.post('/api/teacher/login', (req, res) => {
    if (usingDefaultPassword() && isDeployed()) {
      return res.status(503).json({ error: 'На сервере не задан пароль. Добавьте переменную окружения TEACHER_PASSWORD и перезапустите.' });
    }
    const r = checkPassword(req.body?.password, clientIp(req));
    if (r.locked) return res.status(429).json({ error: 'Слишком много попыток. Подождите минуту.' });
    if (!r.ok) return res.status(401).json({ error: 'Неверный пароль' });
    issueCookie(res, req.secure);
    res.json({ ok: true });
  });
  app.post('/api/teacher/logout', (req, res) => { clearCookie(res); res.json({ ok: true }); });

  // ───────── Учитель: тестирования
  const t = express.Router();
  t.use(requireTeacher);

  t.get('/sessions', wrap(async (req, res) => { await svc.expireDue(); res.json({ sessions: await svc.listSessions(), bank: bankStats() }); }));
  t.post('/sessions', wrap(async (req, res) => res.json(await svc.createSession(req.body || {}))));
  t.get('/sessions/:id', wrap(async (req, res) => {
    const s = await svc.getSession(req.params.id);
    const attempts = await svc.attemptsOfSession(s.id);
    res.json({ session: svc.sessionView(await svc.getSession(s.id)), attempts: attempts.map(svc.attemptSummary), serverNow: Date.now(), bank: bankStats() });
  }));
  t.patch('/sessions/:id', wrap(async (req, res) => res.json(await svc.updateSession(req.params.id, req.body || {}))));
  t.delete('/sessions/:id', wrap(async (req, res) => { await svc.deleteSession(req.params.id); res.json({ ok: true }); }));
  t.post('/sessions/:id/finish-all', wrap(async (req, res) => res.json({ finished: await svc.finishAll(req.params.id) })));
  t.get('/sessions/:id/stats', wrap(async (req, res) => {
    const s = await svc.getSession(req.params.id);
    const st = buildStats(s, await svc.attemptsOfSession(s.id));
    // В браузер — облегчённая версия: без дублей и полного списка навыков каждого ученика
    const slimSkill = ({ id, title, percent, lost }) => ({ id, title, percent, lost });
    st.students = st.students.map(({ skills, strongSkills, gapSkills, weakSkills, failedChecks, ...rest }) => ({
      ...rest, weakSkills: weakSkills.slice(0, 6).map(slimSkill), weakSkillsCount: weakSkills.length, gapCount: gapSkills.length,
    }));
    st.rosterRows = st.rosterRows.map((r) => ({ ...r, student: r.student ? { percent: r.student.percent, grade: r.student.grade } : null }));
    st.problemSkills = st.problemSkills.map((k) => k.id);
    res.json(st);
  }));
  t.get('/sessions/:id/report.pdf', wrap(async (req, res) => {
    const s = await svc.getSession(req.params.id);
    const stats = buildStats(s, await svc.attemptsOfSession(s.id));
    const name = `${safeFileName(s.title)}_отчёт.pdf`;
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="report.pdf"; filename*=UTF-8''${encodeURIComponent(name)}`);
    renderPdf(stats).pipe(res);
  }));
  t.get('/sessions/:id/export.csv', wrap(async (req, res) => {
    const s = await svc.getSession(req.params.id);
    const attempts = await svc.attemptsOfSession(s.id);
    const name = `${safeFileName(s.title)}_данные.csv`;
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="data.csv"; filename*=UTF-8''${encodeURIComponent(name)}`);
    res.send(renderCsv(buildStats(s, attempts), attempts));
  }));

  t.get('/attempts/:id', wrap(async (req, res) => {
    const a = await svc.getAttempt(req.params.id);
    await svc.expireDue(a.session_id);
    const fresh = await svc.getAttempt(a.id);
    const layout = svc.parse(fresh.layout, { items: [] });
    const answers = svc.parse(fresh.answers, {});
    let result = svc.parse(fresh.result, null);
    const live = !result;
    if (!result) result = gradeAttempt(layout, answers, svc.parse(fresh.overrides, {}));
    const items = layout.items.map((e, i) => {
      const q = ITEM_BY_ID[e.id];
      return { ...publicItem(e, i), answer: answers[e.id] ?? null, grade: result.items[e.id], solution: q.type === 'code' ? SOLUTIONS[q.id] : null };
    });
    const skills = Object.entries(result.bySkill || {}).filter(([k]) => SKILLS[k]).map(([k, v]) => ({
      id: k, title: SKILLS[k].title, advice: SKILLS[k].advice, topic: SKILLS[k].topic,
      percent: v.percent ?? 0, theory: v.theory, practice: v.practice, lost: Math.round((v.max - v.earned) * 10) / 10,
    }));
    res.json({ attempt: svc.attemptSummary(fresh), live, result: { ...result, items: undefined, bySkill: undefined }, skills, items, events: svc.parse(fresh.events, []).slice(-150) });
  }));
  t.post('/attempts/:id/:action', wrap(async (req, res) => res.json(await svc.teacherAction(req.params.id, req.params.action, req.body || {}))));

  // Просмотр всего банка с ответами — чтобы учитель мог проверить тест заранее.
  t.get('/bank', (req, res) => {
    const view = (q) => ({
      id: q.id, type: q.type, level: q.level, topic: q.topic, points: pointsOf(q), reserve: !!q.reserve,
      text: q.text, code: q.code || null, explain: q.explain || null,
      options: q.options || null, correct: q.correct ?? null, accept: q.accept || null, items: q.items || null,
      pairs: q.pairs || null, choices: q.pairs ? uniqueChoices(q) : null,
    });
    res.json({
      topics: TOPICS, levels: LEVELS, stats: bankStats(),
      questions: QUESTIONS.map(view),
      practice: PRACTICE.map((p) => ({ id: p.id, title: p.title, text: p.text, mode: p.mode, topic: p.topic, minutes: p.minutes, points: pointsOf(p), givenHtml: p.givenHtml || null, starter: p.starter, requirements: p.checks.map((c) => ({ label: c.label, topic: c.topic })), solution: SOLUTIONS[p.id] })),
    });
  });
  // Перенос из старой базы ml-program: статус, резервная копия, «вставить или обновить»
  t.get('/admin/status', wrap(async (req, res) => res.json(await admin.status())));
  t.get('/admin/backup/:which', wrap(async (req, res) => {
    const which = req.params.which === 'source' ? 'source' : 'target';
    const dump = await admin.backup(which);
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="backup-${which}-${dump.createdAt.slice(0, 19).replace(/[:T]/g, '-')}.json"`);
    res.send(JSON.stringify(dump));
  }));
  t.post('/admin/sync', wrap(async (req, res) => res.json(await admin.syncFromSource())));
  app.use('/api/teacher', t);

  app.get('/api/health', wrap(async (req, res) => { const db = await getDb(); res.json({ ok: true, db: db.kind }); }));

  // ───────── Статика и страницы
  app.use(express.static(path.join(ROOT, 'public'), { extensions: ['html'] }));
  app.get('/teacher', (req, res) => res.sendFile(path.join(ROOT, 'public', 'teacher.html')));
  app.get('/test', (req, res) => res.sendFile(path.join(ROOT, 'public', 'test.html')));

  app.use('/api', (req, res) => res.status(404).json({ error: 'Не найдено' }));

  // eslint-disable-next-line no-unused-vars
  app.use((err, req, res, next) => {
    const status = err.status || (err.type === 'entity.too.large' ? 413 : 500);
    if (status >= 500) console.error(err);
    res.status(status).json({ error: status >= 500 ? 'Ошибка сервера. Попробуйте ещё раз.' : err.message, field: err.field, finished: err.finished, lines: err.lines });
  });
  return app;
}
