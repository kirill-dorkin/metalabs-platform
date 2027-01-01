// Платформа целиком: сборка сайта, страницы и API по своим адресам, один вход, общие ученики, перенос итоговых тестов.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

// тесты не трогают настоящие базы и не ведут себя как сайт на Vercel (сборка на Vercel запускает тесты)
for (const k of ['VERCEL', 'DATABASE_URL', 'EXAM_SOURCE_DATABASE_URL', 'ABLY_API_KEY']) delete process.env[k];
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mlp-'));
process.env.SQLITE_PATH = path.join(TMP, 'platform.sqlite'); // одна база на всё, как Neon в проде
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
  for (const p of ['quiz/index.html', 'quiz/test.html', 'exam/index.html', 'exam/test.html', 'teacher/index.html', 'app/core.js']) assert.ok(fs.existsSync(path.join(dist, p)), p);
  // банк тестов уроков ссылается на слайды этого же сайта
  const bank = JSON.parse(fs.readFileSync(path.join(ROOT, 'engine', 'banks', 'lessons.json'), 'utf8'));
  assert.equal(bank.slidesUrl, '');
});

test('курс, страницы тестов и API — по своим адресам', async () => {
  assert.equal((await call('GET', '/')).status, 200);
  assert.equal((await call('GET', '/html/01/')).status, 200);
  const lessons = await call('GET', '/api/lesson/lessons');
  assert.equal(lessons.status, 200);
  assert.ok(lessons.data.some((l) => l.id === 'html/01'));
  for (const p of ['/quiz/', '/quiz/test', '/exam/', '/exam/test', '/teacher/']) assert.match((await call('GET', p)).type, /html/, p);
  assert.equal((await call('GET', '/app/core.js')).status, 200);
  // старые адреса кабинетов ведут в общий
  const old = await call('GET', '/exam/teacher');
  assert.equal(old.status, 301);
  assert.equal((await call('GET', '/nest/12/quiz.json')).status, 404);
  assert.equal((await call('GET', '/zzz')).status, 404);
  assert.equal((await call('GET', '/api/zzz')).status, 404);
  const health = await call('GET', '/api/health');
  // тесты разделов и (с 25.11) семь тестирований курса, которые собирает движок-конструктор
  assert.deepEqual(health.data.exams, ['html', 'git', 'b1', 'js', 'ts', 'b2', 'b3', 'b4', 't1', 't2', 't3', 't4', 't5', 't6', 't7']);
});

test('один вход учителя на весь кабинет', async () => {
  assert.equal((await call('GET', '/api/teacher/me')).data.teacher, false);
  assert.equal((await call('GET', '/api/teacher/sessions')).status, 401);
  assert.equal((await call('GET', '/api/teacher/groups-board')).status, 401);
  assert.equal((await call('POST', '/api/teacher/login', { password: 'nope' })).status, 401);
  assert.equal((await call('POST', '/api/teacher/login', { password: 'test-pass' })).status, 200);
  assert.equal((await call('GET', '/api/teacher/me')).data.teacher, true);
  assert.equal((await call('GET', '/api/teacher/sessions')).status, 200);
  assert.equal((await call('GET', '/api/teacher/groups-board')).status, 200);
});

test('итоговый тест: сессия знает свой блок, неизвестный блок — ошибка', async () => {
  const exams = (await call('GET', '/api/teacher/exams')).data;
  assert.equal(exams[0].id, 'html');
  assert.equal(exams.find((b) => b.id === 'b1').legacy, true);
  // 24.11: JavaScript и TypeScript — отдельные тесты; общий b2 — только для старых попыток
  assert.equal(exams.find((b) => b.id === 'b2').legacy, true);
  assert.equal((await call('POST', '/api/teacher/sessions', { title: 'Старый JS и TS', block: 'b2' })).status, 400);
  const js = exams.find((b) => b.id === 'js'), ts = exams.find((b) => b.id === 'ts');
  assert.ok(!js.legacy && !ts.legacy);
  assert.deepEqual([js.tracks, ts.tracks], [['js'], ['ts']]);
  assert.ok(exams[0].stats.minutes >= 105 && exams[0].stats.minutes <= 135);
  assert.equal((await call('POST', '/api/teacher/sessions', { title: 'Тест блока', block: 'b9' })).status, 400);
  const s = (await call('POST', '/api/teacher/sessions', { title: 'FS-20 · итоговый', block: 'html' })).data;
  assert.equal(s.block, 'html');
  assert.equal((await call('POST', '/api/teacher/sessions', { title: 'Старый общий', block: 'b1' })).status, 400);
  assert.equal(s.variants, false);
  // «разные вопросы у соседей»: раскладка ученика строится с вариантами
  const sv = (await call('POST', '/api/teacher/sessions', { title: 'FS-20 · варианты', block: 'b3', variants: 'on' })).data;
  assert.equal(sv.variants, true);
  const tok = (await call('POST', '/api/exam/join', { code: sv.code, lastName: 'Сатыбалдиева', firstName: 'Мээрим', confirm: true, device: 'v1' })).data.token;
  const { getDb } = await import('../server/db.js');
  const lay = JSON.parse((await (await getDb()).get('SELECT layout FROM exam_attempts WHERE token = ?', [tok])).layout);
  assert.equal(lay.variants, true);
  assert.equal(lay.bank, 'b3');
  const bank = (await call('GET', '/api/teacher/exams/b1/bank')).data;
  assert.equal(bank.block, 1);
  assert.ok(bank.questions.length > 50);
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
  const st = await call('GET', '/api/teacher/admin/status');
  assert.deepEqual(st.data.source, { sessions: 1, attempts: 1 });
  const backup = await call('GET', '/api/teacher/admin/backup/source');
  assert.equal(backup.data.tables.attempts[0].full_name, 'Асанова Алина');
  const r1 = await call('POST', '/api/teacher/admin/sync');
  assert.deepEqual(r1.data.copied, { exam_sessions: 1, exam_attempts: 1 });
  assert.ok(Number.isInteger(r1.data.target.quiz_attempts));
  const r2 = await call('POST', '/api/teacher/admin/sync');
  assert.deepEqual(r2.data.target, r1.data.target, 'повтор не создаёт дублей');
  const list = await call('GET', '/api/teacher/sessions');
  assert.ok(JSON.stringify(list.data).includes('FS-16 · урок 15'));
  delete process.env.EXAM_SOURCE_SQLITE;
});

test('итоговый JavaScript: вход, «Запустить», идеальные ответы = 100%, PDF', async () => {
  const { examBank } = await import('../engine/banks/index.js');
  const { correctAnswer } = await import('./exam/helpers.js');
  const b2 = examBank('js');
  const s = (await call('POST', '/api/teacher/sessions', { title: 'FS-22 · JavaScript', block: 'js', durationMin: 120 })).data;
  const tok = (await call('POST', '/api/exam/join', { code: s.code, lastName: 'Жумабаева', firstName: 'Асель', confirm: true, device: 'd9' })).data.token;
  const as = (method, url, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'X-Attempt-Token': tok }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json().then((d) => ({ status: r.status, data: d })));
  const st = (await as('POST', '/api/exam/start')).data;
  assert.equal(st.block, 2);
  const code = st.items.find((x) => x.type === 'code' && x.page);
  assert.ok(code.runnable && code.requirements.length);
  // запуск: консоль и страница, но без результатов критериев
  const run = (await as('POST', '/api/exam/run', { itemId: code.id, code: "console.log('привет'); document.querySelector('h3, p, ul, form').append('!')" })).data;
  assert.deepEqual(run.logs, ['привет']);
  assert.ok(run.html.includes('!'));
  assert.equal(run.r, undefined);
  // идеальные ответы
  const { getDb } = await import('../server/db.js');
  const row = await (await getDb()).get('SELECT layout FROM exam_attempts WHERE token = ?', [tok]);
  const layout = JSON.parse(row.layout);
  assert.equal(layout.bank, 'js');
  assert.ok(layout.items.every((e) => !/^ts/.test(b2.itemById[e.id]?.topic || '')), 'в тесте JavaScript нет вопросов TypeScript');
  const answers = Object.fromEntries(layout.items.map((e) => [e.id, correctAnswer(e, b2)]));
  assert.equal((await as('PUT', '/api/exam/answers', { answers, rev: 1 })).status, 200);
  const done = (await as('POST', '/api/exam/finish')).data;
  assert.equal(done.status, 'submitted');
  assert.equal((await as('POST', '/api/exam/run', { itemId: code.id, code: '1' })).status, 409);
  const stats = (await call('GET', `/api/teacher/sessions/${s.id}/stats`)).data;
  assert.equal(stats.students[0].percent, 100);
  assert.equal(stats.topicStats.length, b2.topics.length);
  const pdf = await fetch(`${base}/api/teacher/sessions/${s.id}/report.pdf`, { headers: { cookie } });
  assert.equal(pdf.headers.get('content-type'), 'application/pdf');
  assert.ok((await pdf.arrayBuffer()).byteLength > 15000);
});

test('возврат: худшие вопросы прошлых уроков, ≤ 2 из урока, проходится как тест урока', async () => {
  const { loadBank } = await import('../engine/lessons.js');
  const bank = loadBank().byId;
  const as = (method, url, tok, body) => fetch(base + url, { method, headers: { 'Content-Type': 'application/json', 'X-Attempt-Token': tok }, body: body ? JSON.stringify(body) : undefined }).then((r) => r.json());
  // трое учеников проходят HTML&CSS #5: первый вопрос все решают неверно, остальные верно
  const target = bank['html/05'];
  const hard = target.questions[0];
  for (const name of ['Асанов Бакыт', 'Беков Эмир', 'Курманова Айгерим']) {
    const { token } = await as('POST', '/api/lesson/start', '', { lessonId: 'html/05', fullName: name });
    const st = await as('GET', '/api/lesson/state', token);
    for (const q of st.questions) {
      const orig = target.questions.find((x) => x.id === q.id);
      const right = [].concat(orig.correct);
      const wrong = orig.options.map((_, i) => i).filter((i) => !right.includes(i));
      const pickOrig = q.id === hard.id ? [wrong[0]] : right;
      // экранный номер варианта = позиция исходного в перестановке: ищем по тексту
      const choice = pickOrig.map((o) => q.options.indexOf(orig.options[o]));
      await as('PUT', '/api/lesson/answer', token, { id: q.id, choice });
    }
    await as('POST', '/api/lesson/finish', token);
  }
  assert.equal((await call('POST', '/api/teacher/reviews', { lessonId: 'html/01' })).status, 400, 'перед первым уроком возвращаться не к чему');
  const r = (await call('POST', '/api/teacher/reviews', { lessonId: 'html/12' })).data;
  assert.equal(r.questions.length, 5);
  assert.equal(r.questions[0].id, `html/05:${hard.id}`, 'самый трудный вопрос — первым');
  assert.equal(r.questions[0].stat.rate, 100);
  const per = {};
  for (const q of r.questions) per[q.from] = (per[q.from] || 0) + 1;
  assert.ok(Object.values(per).every((n) => n <= 2), 'не больше двух вопросов из урока');
  assert.ok(!r.questions.some((q) => q.from === 'html/11'), 'вчерашний урок не берём');
  // ученик проходит набор по ссылке
  const info = (await call('GET', `/api/lesson/info?id=review/${r.rid}`)).data;
  assert.equal(info.review, true);
  const { token } = await as('POST', '/api/lesson/start', '', { lessonId: `review/${r.rid}`, fullName: 'Асанов Бакыт' });
  const st = await as('GET', '/api/lesson/state', token);
  assert.equal(st.questions.length, 5);
  for (const q of st.questions) await as('PUT', '/api/lesson/answer', token, { id: q.id, choice: [0] });
  const done = await as('POST', '/api/lesson/finish', token);
  assert.equal(done.status, 'done');
  assert.ok(done.review.items.every((it) => it.slideUrl && !it.slideUrl.includes('review')), 'слайд — урока-источника');
  const res = (await call('GET', `/api/teacher/lessons/review/${r.rid}/results`)).data;
  assert.equal(res.students.length, 1);
  // повторный набор не берёт те же вопросы (14 дней)
  const r2 = (await call('POST', '/api/teacher/reviews', { lessonId: 'html/12' })).data;
  assert.ok(!r2.questions.some((q) => r.questions.some((x) => x.id === q.id)));
});

test('подбор пароля: 5 ошибок с одного адреса закрывают вход с него (счётчик в базе), другие адреса входят', async () => {
  const login = (password, ip) => fetch(base + '/api/teacher/login', { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-real-ip': ip }, body: JSON.stringify({ password }) });
  for (let i = 0; i < 4; i++) assert.equal((await login('wrong', '203.0.113.7')).status, 401);
  const locked = await login('wrong', '203.0.113.7');
  assert.equal(locked.status, 429);
  assert.ok(Number(locked.headers.get('retry-after')) > 0);
  assert.equal((await login('test-pass', '203.0.113.7')).status, 429, 'даже верный пароль не принимается, пока адрес закрыт');
  assert.equal((await login('test-pass', '203.0.113.8')).status, 200, 'другой адрес входит');
  const { getDb } = await import('../server/db.js');
  const row = await (await getDb()).get('SELECT fails, locked_until FROM login_attempts WHERE ip = ?', ['203.0.113.7']);
  assert.ok(Number(row.locked_until) > Date.now(), 'блокировка записана в базу — общая для всех копий сервера');
});

test('слайды: сервер берёт уроки из course/ — они попадают в функцию Vercel, версия без ответов совпадает по смыслу', async () => {
  const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'vercel.json'), 'utf8'));
  assert.match(cfg.functions['api/index.js'].includeFiles, /course\/\*\/\*\/lesson\.js/, 'lesson.js включены в функцию');
  const { lessonSource } = await import('../server/slides/index.js');
  const full = lessonSource('js/20', 'full'), live = lessonSource('js/20', 'live');
  assert.equal(full, fs.readFileSync(path.join(ROOT, 'course/js/20/lesson.js'), 'utf8'));
  assert.match(live, /correct: -1/);
  assert.ok(!/correct: [0-9]/.test(live), 'ни одного правильного ответа');
  // 27.12: решение «Попробуйте» с пометками и разбор по строкам — тоже ответ; ученик получает их с нажатием преподавателя
  for (const f of fs.globSync('course/*/*/lesson.js', { cwd: ROOT })) {
    const w = {};
    new Function('window', lessonSource(f.split('/').slice(1, 3).join('/'), 'live'))(w);
    // 02.01: страница после решения (pageOpen) и «Почему так» (вторая фраза say) это тоже решение
    for (const s of w.LESSON.slides) if (s.type === 'try') assert.ok(!s.answer && !s.answerNotes && !s.lines && !s.pageOpen && !s.say?.[1], f + ': в уроке ученика есть решение «' + s.title + '»');
  }
  assert.equal(lessonSource('js/99', 'full'), null);
  assert.equal((await call('GET', '/api/health')).data.slides, 'ok', '/api/health видит уроки');
  assert.equal(lessonSource('../../server/auth', 'full'), null, 'путь за пределы курса не читается');
});

// 26.11 (Кирилл: «Акцентный цвет компании же не зелёный. Надо, чтобы цвета можно было указать в коде и они использовались везде»).
// Цвет компании записан в одном файле: web/app/colors.css. Кабинеты, страницы тестов и презентации берут его оттуда.
// 30.11 приложение учеников (mobile/, Expo): React Native не понимает var() и color-mix(), поэтому цвета вычисляет
// mobile/scripts/colors.mjs из того же web/app/colors.css; поменяли цвет компании и не запустили скрипт — тест упадёт
test('приложение: цвета вычислены из web/app/colors.css и с ним совпадают', async () => {
  const { resolve, render } = await import(path.join(ROOT, 'mobile/scripts/colors.mjs'));
  const want = render(resolve(fs.readFileSync(path.join(ROOT, 'web/app/colors.css'), 'utf8')));
  assert.equal(fs.readFileSync(path.join(ROOT, 'mobile/src/theme/colors.ts'), 'utf8'), want, 'запустите: cd mobile && node scripts/colors.mjs');
  assert.match(want, /"brand": "#7152f7"/);
});

test('цвета компании: один файл; мимо него фирменный цвет нигде не записан; текст на этих цветах читается', () => {
  const colors = fs.readFileSync(path.join(ROOT, 'web/app/colors.css'), 'utf8').split('@supports not')[0]; // запасные числа для старых телефонов: old-phones.test.js
  // значение роли: цвет #xxxxxx или смешение color-mix(in srgb, A p%, B), где A и B это цвет или другая роль (как считает браузер)
  const raw = Object.fromEntries([...colors.matchAll(/(--ml-[\w-]+):\s*([^;]+);/g)].map((m) => [m[1], m[2].trim()]));
  const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16));
  const hexOf = (c) => '#' + c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('');
  const value = (v) => {
    if (/^#[0-9a-fA-F]{6}$/.test(v)) return v.toLowerCase();
    const ref = v.match(/^var\((--ml-[\w-]+)\)$/); if (ref) return value(raw[ref[1]]);
    const m = v.match(/^color-mix\(in srgb,\s*([^,]+?)\s+(\d+(?:\.\d+)?)%,\s*(.+)\)$/);
    assert.ok(m, 'роль записана понятным образом: ' + v);
    const [a, b, p] = [rgb(value(m[1])), rgb(value(m[3])), Number(m[2]) / 100];
    return hexOf(a.map((x, k) => x * p + b[k] * (1 - p)));
  };
  const C = Object.fromEntries(Object.keys(raw).map((k) => [k, value(raw[k])]));
  const brandRoles = ['--ml-brand', '--ml-brand-dual-dark', '--ml-brand-dual-light', '--ml-brand-hover-dark', '--ml-brand-hover-light', '--ml-brand-soft-dark', '--ml-brand-soft-light', '--ml-brand-text-dark', '--ml-brand-text-light', '--ml-on-brand'];
  assert.deepEqual(brandRoles.filter((k) => !/^#[0-9a-f]{6}$/i.test(raw[k] || '')), [], 'фирменный цвет и его роли записаны числом');
  // нейтральные цвета презентаций (26.11, «чтобы страницы не выглядели сухо и серо»): смешаны с фирменным цветом, а не записаны серым
  const neutral = ['outer', 'bg', 'surface-2', 'line', 'line-2', 'ink', 'soft', 'muted', 'on-soft'].flatMap((r) => [`--ml-${r}-light`, `--ml-${r}-dark`]);
  assert.deepEqual(neutral.filter((k) => !/color-mix\(in srgb, var\(--ml-brand\)/.test(raw[k] || '')), [], 'нейтральные цвета берут оттенок фирменного цвета');
  // контраст по WCAG: текст не ниже 4,5:1 (docs/UX.md: «любой текст не ниже 4,5:1 к своему фону»)
  const lum = (hex) => { const [r, g, b] = rgb(hex).map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  const over = (top, p, bottom) => hexOf(rgb(top).map((x, k) => x * p + rgb(bottom)[k] * (1 - p)));
  // мягкая фирменная подложка на слайде: фирменный цвет 13 % на светлом фоне, 22 % на тёмном (course/engine/engine.css, --accent-soft)
  const softL = over(C['--ml-brand'], 0.13, C['--ml-bg-light']), softD = over(C['--ml-brand'], 0.22, C['--ml-bg-dark']);
  const LIGHT = ['#ffffff', C['--ml-bg-light'], C['--ml-surface-2-light'], '#f7f7f9'], DARK = [C['--ml-bg-dark'], C['--ml-surface-dark'], C['--ml-surface-2-dark'], '#101115', '#18181d', '#222229']; // фоны слайда и его слоёв; страница теста и панели кабинета
  const pairs = [
    ['текст на заливке', C['--ml-on-brand'], [C['--ml-brand'], C['--ml-brand-hover-light']]],
    ['цветной текст на светлом', C['--ml-brand-text-light'], LIGHT],
    ['цветной текст на тёмном', C['--ml-brand-text-dark'], DARK],
    ['двойной оттенок на светлом: как текст', C['--ml-brand-dual-light'], LIGHT],
    ['двойной оттенок на тёмном: как текст', C['--ml-brand-dual-dark'], DARK],
    // «верно» и «неверно»: рамкой и текстом на фоне, карточке, втором слое и своей подложке; надпись на их заливке
    ...['good', 'bad'].flatMap((r) => [
      [`«${r}» в светлой теме`, C[`--ml-${r}-light`], [C['--ml-surface-light'], C['--ml-bg-light'], C['--ml-surface-2-light'], C[`--ml-${r}-soft-light`]]],
      [`«${r}» в тёмной теме`, C[`--ml-${r}-dark`], [C['--ml-surface-dark'], C['--ml-bg-dark'], C['--ml-surface-2-dark'], C[`--ml-${r}-soft-dark`]]],
      [`белая надпись на заливке «${r}» (одна на обе темы)`, C['--ml-on-status'], [C[`--ml-${r}-fill`]]],
      [`основной текст на подложке «${r}»`, C['--ml-ink-light'], [C[`--ml-${r}-soft-light`]]],
      [`основной текст на подложке «${r}», тёмная тема`, C['--ml-ink-dark'], [C[`--ml-${r}-soft-dark`]]],
    ]),
    ...['ink', 'soft', 'muted'].flatMap((r) => [
      [`текст «${r}» в светлой теме`, C[`--ml-${r}-light`], [C['--ml-surface-light'], C['--ml-bg-light'], C['--ml-surface-2-light'], softL]],
      [`текст «${r}» в тёмной теме`, C[`--ml-${r}-dark`], [C['--ml-surface-dark'], C['--ml-bg-dark'], C['--ml-surface-2-dark'], softD]],
    ]),
  ];
  const weak = pairs.flatMap(([name, fg, bgs]) => bgs.filter((bg) => ratio(fg, bg) < 4.5).map((bg) => `${name}: ${fg} на ${bg} это ${ratio(fg, bg).toFixed(2)}:1`));
  assert.deepEqual(weak, [], 'сочетания, которые читаются хуже 4,5:1');
  // текст на мягкой фирменной подложке: тёмный (светлый) оттенок фирменного, не ниже 7:1, как пара «on-container» в Material 3
  const onSoft = [['светлая', C['--ml-on-soft-light'], softL], ['тёмная', C['--ml-on-soft-dark'], softD]].filter(([, fg, bg]) => ratio(fg, bg) < 7).map(([t, fg, bg]) => `${t}: ${fg} на ${bg} это ${ratio(fg, bg).toFixed(2)}:1`);
  assert.deepEqual(onSoft, [], 'текст на мягкой фирменной подложке читается хуже 7:1');
  // каждое семейство стилей берёт цвет из этого файла
  for (const f of ['web/app/app.css', 'web/app/shell.css', 'web/app/theme.css', 'course/engine/engine.css']) assert.match(fs.readFileSync(path.join(ROOT, f), 'utf8'), /@import url\("\/app\/colors\.css"\)/, f + ' подключает цвета компании');
  assert.match(fs.readFileSync(path.join(ROOT, 'web/teacher/presenter.html'), 'utf8'), /href="\/app\/colors\.css"/, 'пульт презентации подключает цвета компании');
  // мимо файла фирменный цвет и прежний лаймовый не записаны: ни в стилях, ни в скриптах, ни в страницах платформы и движка презентаций.
  // Не смотрим: рисунки цели ученика (scene.js: три оттенка машины это краски рисунка), чужие палитры (vendor) и сами уроки
  // (course/<раздел>/…: страницы-примеры и учебные проекты, там цвет это содержание задания)
  const brandish = brandRoles.filter((k) => !k.startsWith('--ml-on-')).map((k) => C[k].slice(1));
  const banned = new RegExp('#(?:' + [...brandish, 'c8f25a', 'd7ff6a', '86a91a', '9cbf2e', '5b7d00'].join('|') + ')', 'i');
  const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'vendor') walk(f, out); } else if (/\.(css|js|html|svg)$/.test(e.name)) out.push(f); } return out; };
  const files = [...walk(path.join(ROOT, 'web')), ...walk(path.join(ROOT, 'course/engine'))].filter((f) => !/web\/app\/(colors\.css|scene\.js)$/.test(f));
  const found = files.flatMap((f) => fs.readFileSync(f, 'utf8').split('\n').map((line, i) => (banned.test(line) ? `${path.relative(ROOT, f)}:${i + 1}: ${line.match(banned)[0]}` : null)).filter(Boolean));
  assert.deepEqual(found, [], 'фирменный цвет записан мимо web/app/colors.css');
  // слайды: прежние жёлто-серые нейтральные и почти чёрный текст на фиолетовой заливке больше не записаны
  const engine = fs.readFileSync(path.join(ROOT, 'course/engine/engine.css'), 'utf8');
  assert.deepEqual([...engine.matchAll(/#(?:f6f6f1|fafaf6|efefe8|e2e2da|d1d1c8|d9d9cf|d9d9d2|f3f3ee|ecece4)\b/gi)].map((m) => m[0]), [], 'слайды: тёплые жёлто-серые оттенки прежней палитры');
  const onFill = [...engine.matchAll(/([^{}]+)\{([^{}]*)\}/g)].filter(([, , b]) => /background:var\(--accent\)/.test(b) && /(?<![\w-])color:#(?:101114|1b2310|101115)\b/.test(b)).map(([, a]) => a.trim());
  assert.deepEqual(onFill, [], 'слайды: тёмный текст на фирменной заливке');
});

// 02.12 (Кирилл по снимкам вкладок «JavaScript» и «React» и плашек групп в тёмной теме: «Ну вот не подходит же чёрный, на белый
// надо. Проверь и выяви все места, где такая проблема»). Правило: на цветной заливке текст белый; если белый на ней не читается,
// темнеет заливка, а не текст. Причины и список мест: docs/UX.md §5з42
test('на цветной заливке текст белый: в стилях нет яркой заливки с тёмным текстом', () => {
  const walk = (d, out = []) => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) { if (e.name !== 'vendor') walk(f, out); } else if (/\.(css|js|html)$/.test(e.name)) out.push(f); } return out; };
  // web/free: презентация пробного урока, собирается из чужого проекта ml-free (scripts/free-deck.mjs)
  const files = [...walk(path.join(ROOT, 'web')), ...walk(path.join(ROOT, 'course/engine'))].filter((f) => !f.includes(path.join('web', 'free') + path.sep));
  const rgb = (h) => (h.length === 4 ? [1, 2, 3].map((k) => parseInt(h[k] + h[k], 16)) : [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16))).map((v) => v / 255);
  const lum = (h) => rgb(h).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const vivid = (h) => { const c = rgb(h), mx = Math.max(...c), mn = Math.min(...c), l = (mx + mn) / 2; return mx !== mn && (mx - mn) / (1 - Math.abs(2 * l - 1)) >= 0.3 && l >= 0.3 && l <= 0.8; };
  const HEX = /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i;
  // заливки-роли: фирменный цвет, «верно», «неверно», «внимание», цвет технологии
  const FILL = /^var\(--(?:lime|accent|bar-accent|brand|ml-brand|ml-brand-dual-(?:dark|light)|good|bad|ok|warn|red|orange|violet|ml-good-fill|ml-bad-fill|fill|c|tc)\)$/;
  const WHITE = /^(?:var\(--(?:ml-on-brand|on-accent|ml-on-status|on|on-hero)\)|#fff(?:fff)?|white)$/i; // --on: белый из tabColors (web/teacher/course.js)
  const DRAWING = ['.sh-box b']; // рисунок картонной коробки на полке: краски рисунка, не плашка интерфейса
  const val = (body, prop) => body.match(new RegExp('(?<![-\\w])' + prop + '\\s*:\\s*([^;]+)'))?.[1].replace('!important', '').trim();
  const bad = [];
  for (const f of files) {
    const text = fs.readFileSync(f, 'utf8');
    for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const bg = val(m[2], 'background(?:-color)?'), col = val(m[2], 'color');
      if (!bg || !col || !(FILL.test(bg) || (HEX.test(bg) && vivid(bg)))) continue;
      if (WHITE.test(col) || (HEX.test(col) && lum(col) >= 0.5) || DRAWING.includes(m[1].trim())) continue;
      bad.push(`${path.relative(ROOT, f)}:${text.slice(0, m.index).split('\n').length}: ${m[1].trim().slice(-60)} { ${bg} / ${col} }`);
    }
    const role = text.match(/--lime-ink|--ml-on-brand-dual-dark|--bar-on-accent|--ml-on-status-(?:dark|light)/); // роли «тёмный текст на заливке» убраны 02.12
    if (role) bad.push(`${path.relative(ROOT, f)}: роль ${role[0]}`);
  }
  assert.deepEqual(bad, [], 'яркая заливка с тёмным текстом');
});

// 26.11 (Кирилл: «серым отвратительно выглядит» — про подпись слайда и подпись под темой): текст, который читают вслух,
// основным цветом; серый (--muted, --soft) — только для служебных подписей
test('презентации: подпись слайда и подписи обложки — основным цветом, не серым', () => {
  const css = fs.readFileSync(path.join(ROOT, 'course', 'engine', 'engine.css'), 'utf8');
  const bad = [];
  for (const sel of ['.intro p', '.cover-why', '.cover-copy p', 'body.look-pill .intro p', 'body.look-pill .cover-why'])
    for (const m of css.matchAll(new RegExp('(^|\\n)' + sel.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\{([^}]*)\\}', 'g'))) if (/color:var\(--(muted|soft)\)/.test(m[2])) bad.push(sel + ' {' + m[2] + '}');
  assert.deepEqual(bad, []);
});

// 01.12 (Кирилл: «водяной знак… чтобы после передачи кода помарка оставалась… не навязчиво», согласовано с компанией):
// подпись разработчика стоит на каждой странице сайта, кроме презентаций и инструментов на весь экран.
// Убрать её можно только осознанно: вместе с этим тестом. Скрытых механизмов нет, это и есть вся защита.
test('подпись разработчика: на каждой странице сайта, кроме презентаций и инструментов', () => {
  const read = (f) => fs.readFileSync(path.join(ROOT, f), 'utf8');
  const URL = 'https://www.instagram.com/microstudio_official/';
  const core = read('web/app/core.js');
  assert.ok(core.includes(`export const IG_URL = '${URL}';`), 'адрес студии записан один раз: IG_URL в web/app/core.js');
  for (const fn of ['credit', 'creditLine']) assert.match(core, new RegExp('export const ' + fn + ' = \\(\\) => `<a class="credit[^`]*href="\\$\\{IG_URL\\}"[^`]*MicroStudio'), fn + '() ведёт на IG_URL и называет студию');
  // страница → файлы, которые рисуют на ней подпись
  const WITH = {
    me: ['web/me/enter.js', 'web/me/me.js'], parent: ['web/parent/parent.js'], teacher: ['web/app/shell.js'], manager: ['web/app/shell.js'], clients: ['web/app/shell.js'],
    anketa: ['web/anketa/anketa.js'], quiz: ['web/quiz/join.js'], exam: ['web/exam/join.js', 'web/exam/test.js'], att: ['web/att/att.js'],
    program: ['web/program/index.html'], vscode: ['web/vscode/index.html'], ui: ['web/ui/index.html'],
  };
  const WITHOUT = { practice: 'инструмент на весь экран', project: 'инструмент на весь экран', gitsim: 'инструмент на весь экран', free: 'презентация пробного урока (свой просмотр, не наш движок)', app: 'общие файлы, не страница' };
  WITH.kit = []; // презентация, собранная движком курса: подпись рисует сам движок презентаций (ниже)
  for (const [page, files] of Object.entries(WITH)) for (const f of files) {
    const src = read(f);
    const has = f.endsWith('.html') ? src.includes(`href="${URL}"`) && src.includes('MicroStudio') : /\$\{credit(Line)?\(\)\}|= credit(Line)?\(\)|\+ creditLine\(\) \+/.test(src);
    assert.ok(has, `/${page}/: в ${f} нет подписи разработчика`);
  }
  // Презентации (01.12, Кирилл: «В меню»): движок не подключает /app/core.js, у него своя подпись msCredit с тем же адресом.
  // На слайде её нет: она в меню последней строкой, под слайдом на телефоне и в режиме «сам»
  const eng = read('course/engine/engine.js');
  assert.deepEqual([...new Set(eng.match(/https:\/\/www\.instagram\.com\/[\w.]+\/?/g))], [URL], 'в движке презентаций адрес студии тот же, что в IG_URL');
  assert.match(eng, /const msCredit = [^\n]*\n[^\n]*Разработано <b>MicroStudio<\/b>/, 'msCredit называет студию');
  for (const use of ["msCredit('mn-credit')", "msCredit('self-credit')", 'msCredit()']) assert.ok(eng.includes(use), 'презентация: нет подписи ' + use);
  const pages = fs.readdirSync(path.join(ROOT, 'web'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
  assert.deepEqual(pages.filter((p) => !WITH[p] && !WITHOUT[p]), [], 'новая страница: поставьте подпись (credit или creditLine из /app/core.js) или впишите страницу в «без подписи» с причиной');
  assert.ok(String(JSON.parse(read('package.json')).author).includes(URL), 'автор записан в package.json');
});
