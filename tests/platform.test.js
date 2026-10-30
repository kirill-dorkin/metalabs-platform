// Платформа целиком: сборка сайта, оба приложения под префиксами, общий вход, перенос итоговых тестов.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mlp-'));
process.env.SQLITE_PATH = path.join(TMP, 'platform.sqlite'); // одна база на оба приложения, как Neon в проде
process.env.TEACHER_PASSWORD = 'test-pass';
delete process.env.DATABASE_URL;

let server, base, cookie = '';
const call = async (method, url, body) => {
  const r = await fetch(base + url, { method, headers: { 'Content-Type': 'application/json', cookie }, body: body ? JSON.stringify(body) : undefined, redirect: 'manual' });
  const sc = r.headers.get('set-cookie');
  if (sc && sc.startsWith('ml_teacher=') && !sc.includes('Max-Age=0')) cookie = sc.split(';')[0];
  const text = await r.text();
  let data; try { data = JSON.parse(text); } catch { data = text; }
  return { status: r.status, data, type: r.headers.get('content-type') || '' };
};

before(async () => {
  execFileSync('node', [path.join(ROOT, 'scripts', 'build-site.mjs')], { stdio: 'ignore' });
  const { createPlatform } = await import('../server/app.js');
  server = createPlatform({ staticDir: path.join(ROOT, 'dist') }).listen(0);
  await new Promise((ok) => server.once('listening', ok));
  base = 'http://localhost:' + server.address().port;
});
after(() => { server.close(); fs.rmSync(TMP, { recursive: true, force: true }); });

test('сборка: в dist/ нет решений, ответов и служебного', () => {
  const dist = path.join(ROOT, 'dist');
  assert.ok(fs.existsSync(path.join(dist, 'index.html')));
  assert.ok(fs.existsSync(path.join(dist, 'html', '01', 'index.html')));
  for (const p of ['nest/12/quiz.json', 'nest/12/teacher', 'html/01/teacher', 'scripts', 'HANDOFF.md']) assert.ok(!fs.existsSync(path.join(dist, p)), p);
});

test('курс, тесты уроков и итоговые тесты — по своим адресам', async () => {
  assert.equal((await call('GET', '/')).status, 200);
  assert.equal((await call('GET', '/html/01/')).status, 200);
  const lessons = await call('GET', '/quiz/api/lessons');
  assert.equal(lessons.status, 200);
  assert.ok(lessons.data.some((l) => l.id === 'html/01'));
  assert.match((await call('GET', '/quiz/')).type, /html/);
  assert.match((await call('GET', '/exam/')).type, /html/);
  assert.equal((await call('GET', '/teacher')).status, 200);
  assert.equal((await call('GET', '/nest/12/quiz.json')).status, 404);
});

test('один вход учителя на оба кабинета', async () => {
  assert.equal((await call('GET', '/exam/api/teacher/me')).data.teacher, false);
  assert.equal((await call('POST', '/quiz/api/teacher/login', { password: 'nope' })).status, 401);
  assert.equal((await call('POST', '/quiz/api/teacher/login', { password: 'test-pass' })).status, 200);
  assert.equal((await call('GET', '/quiz/api/teacher/me')).data.teacher, true);
  assert.equal((await call('GET', '/exam/api/teacher/me')).data.teacher, true);
});

test('перенос из старой базы: копия, «вставить или обновить», повтор без дублей', async () => {
  const { DatabaseSync } = await import('node:sqlite');
  const file = path.join(TMP, 'old.sqlite');
  const old = new DatabaseSync(file);
  old.exec(`CREATE TABLE sessions (id TEXT PRIMARY KEY, title TEXT, code TEXT, status TEXT, duration_min INTEGER, roster TEXT, created_at INTEGER, closed_at INTEGER, review_open INTEGER, review_answers INTEGER);
    CREATE TABLE attempts (id TEXT PRIMARY KEY, session_id TEXT, token TEXT, last_name TEXT, first_name TEXT, full_name TEXT, name_key TEXT, status TEXT, created_at INTEGER, layout TEXT, answers TEXT, overrides TEXT, events TEXT, percent REAL);
    INSERT INTO sessions VALUES ('s1', 'FS-16 · урок 15', '111222', 'closed', 120, '[]', 1, 2, 1, 1);
    INSERT INTO attempts VALUES ('a1', 's1', 't1', 'Асанова', 'Алина', 'Асанова Алина', 'асанова алина', 'submitted', 1, '{}', '{}', '{}', '[]', 87);`);
  old.close();
  process.env.EXAM_SOURCE_SQLITE = file;
  const st = await call('GET', '/exam/api/teacher/admin/status');
  assert.deepEqual(st.data.source, { sessions: 1, attempts: 1 });
  const backup = await call('GET', '/exam/api/teacher/admin/backup/source');
  assert.equal(backup.data.tables.attempts[0].full_name, 'Асанова Алина');
  const r1 = await call('POST', '/exam/api/teacher/admin/sync');
  assert.deepEqual(r1.data.copied, { exam_sessions: 1, exam_attempts: 1 });
  const r2 = await call('POST', '/exam/api/teacher/admin/sync');
  assert.deepEqual(r2.data.target, { exam_sessions: 1, exam_attempts: 1 });
  const list = await call('GET', '/exam/api/teacher/sessions');
  assert.ok(JSON.stringify(list.data).includes('FS-16 · урок 15'));
  delete process.env.EXAM_SOURCE_SQLITE;
});
