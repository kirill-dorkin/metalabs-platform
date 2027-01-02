// Интерфейс в настоящем браузере (Chrome без окна, через DevTools Protocol): страницы открываются без ошибок JavaScript,
// нужные элементы на месте, путь ученика работает (код ученика → «Вы на уроке»).
// Chrome: CHROME_PATH, иначе стандартные пути (macOS, Linux). Нет Chrome — тест пропускается (в CI он есть).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, execFileSync } from 'node:child_process';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
// слайды урока с диска и номер слайда (с 1) по содержимому: номера сдвигаются, когда урок дорабатывают (23.12 доработка всех уроков)
function lessonSlides(lesson) {
  const c = { window: {} };
  vm.runInNewContext(fs.readFileSync(path.join(ROOT, 'course', lesson, 'lesson.js'), 'utf8'), c);
  return c.window.LESSON.slides;
}
function slideNo(lesson, pick) {
  const i = lessonSlides(lesson).findIndex(pick);
  if (i < 0) throw new Error(lesson + ': нужный слайд не найден');
  return i + 1;
}
const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']
  .find((p) => p && fs.existsSync(p));
// тесты не трогают настоящие базы и не ведут себя как сайт на Vercel (сборка на Vercel запускает тесты)
for (const k of ['VERCEL', 'DATABASE_URL', 'EXAM_SOURCE_DATABASE_URL', 'ABLY_API_KEY']) delete process.env[k];
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mlp-ui-'));
process.env.SQLITE_PATH = path.join(TMP, 'ui.sqlite');
process.env.TEACHER_PASSWORD = 'ui-pass';
delete process.env.DATABASE_URL;

let server, base, cookie = '', chrome, ws, seq = 0;
const waiters = new Map(), events = [];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function call(method, p, body, headers = {}) {
  const r = await fetch(base + p, { method, headers: { 'Content-Type': 'application/json', cookie, ...headers }, body: body ? JSON.stringify(body) : undefined });
  const sc = r.headers.get('set-cookie'); if (sc && sc.startsWith('ml_teacher=')) cookie = sc.split(';')[0];
  return r.json();
}
const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  waiters.set(id, (m) => (m.error ? reject(new Error(method + ': ' + m.error.message)) : resolve(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
// настоящее нажатие мышью в центр элемента: .click() из JS обходит pointer-events и не ловит «кнопка не нажимается»
async function tap(selector) {
  await waitFor(`document.querySelector(${JSON.stringify(selector)})`); // занятый компьютер: страница ещё рисуется
  const r = await evaluate(`(() => { const e = document.querySelector(${JSON.stringify(selector)}); if (!e) return null; e.scrollIntoView({ block: 'center' }); const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
  if (!r) throw new Error('нет элемента ' + selector);
  for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: r.x, y: r.y, button: 'left', clickCount: 1 });
}
const evaluate = async (expr) => (await cdp('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.value;
async function waitFor(expr, ms = 8000) {
  const t0 = Date.now();
  while (Date.now() - t0 < ms) { if (await evaluate(`!!(${expr})`)) return true; await sleep(150); }
  return false;
}
async function open(url, { teacher = true } = {}) {
  await cdp('Network.clearBrowserCookies');
  if (teacher) { const [n, v] = cookie.split('='); await cdp('Network.setCookie', { name: n, value: v, url: base }); }
  events.length = 0;
  await cdp('Page.navigate', { url: base + url });
  await sleep(600);
}
const errors = () => events.filter((e) => e.method === 'Runtime.exceptionThrown').map((e) => e.params.exceptionDetails.exception?.description || e.params.exceptionDetails.text);
// 26.12 (Кирилл: «старый код… вообще не нужен. Теперь чисто по логину паролю»): поля кода из 6 цифр на страницах ученика нет.
// Тестам, где важно не как вошёл, а что дальше, устройство привязывается тем же запросом /beat с кодом, что слало поле кода
// (сервер его принимает: им пользуется приложение), и страница открывается заново — урок узнаёт телефон сам
async function bindByPin(room, pin) {
  assert.ok(await waitFor("document.querySelector('#attMail')"), 'окно входа телефоном и паролем');
  assert.equal(await evaluate("!!document.querySelector('#attPin')"), false, 'поля старого кода нет');
  const st = await evaluate(`fetch('/api/live/${room}/beat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: ${JSON.stringify(String(pin))}, device: localStorage.getItem('mlp_device'), visible: true }) }).then((r) => r.status)`);
  assert.equal(st, 200, 'устройство привязано');
  events.length = 0;
  await cdp('Page.reload');
  await sleep(600);
}

let seed = {};
// 23.12: в JS #14 после доработки один вопрос после разминки, на нём голосуют несколько тестов; выбор времени и разбор
// голосований проверяем на JS #2 в трансляции второй группы (у группы одна трансляция)
let js02 = null;
async function js02Room() {
  if (js02) return js02;
  const g = await call('POST', '/api/teacher/groups', { title: 'UI группа JS #2', students: 'Орозова Айпери\nСыдыков Нурбек', position: 'js/02' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/02', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  return (js02 = { g, code: room.code });
}
before(async () => {
  if (!CHROME) return;
  if (!process.env.UI_DIST_READY) execFileSync('node', [path.join(ROOT, 'scripts', 'build-site.mjs')], { stdio: 'ignore' }); // UI_DIST_READY=1: dist только что собран, несколько частей теста идут одновременно
  const { createPlatform } = await import('../../server/app.js');
  (await import('../../server/services/work.js')).setWorkSince(0); // работы в LMS (22.12): все уроки теста «свои», не зависит от сегодняшней даты
  await (await import('../../server/services/settings.js')).setHolidays([]); // 27.12: каникулы по умолчанию (31.12–03.01) убирают пары — тесты не зависят от даты прогона; сами каникулы: tests/lesson/group-dates.test.js
  server = createPlatform({ staticDir: path.join(ROOT, 'dist') }).listen(0);
  await new Promise((ok) => server.once('listening', ok));
  base = 'http://localhost:' + server.address().port;
  await call('POST', '/api/teacher/login', { password: 'ui-pass' });
  const g = await call('POST', '/api/teacher/groups', { title: 'UI группа', students: 'Асанова Алина Бакытовна\nБеков Тимур', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  const qr = await call('GET', `/api/live/${room.code}/checkin-qr`);
  const session = await call('POST', '/api/teacher/sessions', { block: 'html', groupId: g.id });
  seed = { g, code: room.code, pin: g.students[0].pin, session: session.id, qrPath: new URL(qr.url).pathname + new URL(qr.url).search };

  const port = 9400 + Math.floor(Math.random() * 400);
  chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', '--disable-features=IsolateSandboxedIframes', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(TMP, 'chrome')}`, 'about:blank'], { stdio: 'ignore', env: { ...process.env, TZ: 'Asia/Bishkek' } }); // часы как у ноутбуков школы: «Группы» считают пары по часам компьютера, на GitHub он по Гринвичу (03.12, тест падал после полуночи)
  let page;
  // 01.12: на машине GitHub Chrome однажды не успел подняться за 12 секунд — и все 97 тестов упали разом с «Cannot read properties
  // of undefined (reading 'webSocketDebuggerUrl')». Ждём до минуты и говорим причину прямо
  for (let i = 0; i < 300 && !page; i++) {
    try { page = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(200); }
  }
  assert.ok(page && page.webSocketDebuggerUrl, 'Chrome не ответил на порту отладки за минуту: тесты интерфейса не запускались, это не ошибка страниц');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id); } else if (m.method) events.push(m); });
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable');
  // подсказки «что здесь и зачем» сами всплывают при первом открытии страницы — в остальных проверках они не нужны (свой тест ниже)
  await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'if (!/tours=on/.test(location.search + location.hash)) window.ML_TOUR_OFF = true' });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
});
after(async () => {
  try { ws?.close(); } catch { /* */ }
  if (chrome && chrome.exitCode === null) await new Promise((r) => { chrome.once('exit', r); chrome.kill(); setTimeout(r, 3000); });
  server?.close();
  try { fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* временная папка — не важно */ }
});

const ui = (name, fn) => test(name, { skip: !CHROME && 'нет Chrome (CHROME_PATH)', timeout: 60_000 }, fn);

ui('кабинет: главная, группы, группа, урок, итоговые, база — без ошибок JavaScript', async () => {
  const pages = [
    ['/', '#pairs'], // преподаватель с «/» — сразу в кабинет, «Сегодня»
    ['/teacher/program', '#list .pr-row'],
    ['/teacher/groups', '.groups .grow .grow-link'],
    [`/teacher/groups/${seed.g.id}`, '.gp-students .gp-st-link'],
    [`/teacher/l/js/14?g=${seed.g.id}`, '#lpAtt .att-grid'],
    ['/teacher/exams', '#createForm .ex-block'],
    ['/teacher/admin', '#attForm input[name=presentPercent]'],
    [`/teacher/exams/s/${seed.session}`, '.ex-entry .code-digits'],
    ['/teacher/bank/exam/b1', '#bankBlock'],
  ];
  for (const [url, sel] of pages) {
    await open(url);
    assert.ok(await waitFor(`document.querySelector(${JSON.stringify(sel)})`), `${url}: нет ${sel}`);
    assert.deepEqual(errors(), [], `${url}: ошибки JavaScript`);
  }
  // 21.11: файлы стилей кабинета браузер читает целиком — синтаксическая ошибка тихо отключала всё ниже неё
  // (сколько правил верхнего уровня в файле — столько разобрано)
  const css = await evaluate(`Promise.all([...document.styleSheets].filter((s) => s.href && s.href.includes('/app/')).map(async (s) => {
    const t = (await fetch(s.href).then((r) => r.text())).replace(/\\/\\*[\\s\\S]*?\\*\\//g, '');
    let d = 0, n = (t.match(/@import\\b[^;]*;/g) || []).length; // строка подключения другого файла (цвета компании) тоже правило, хотя скобок у неё нет
    for (const ch of t) { if (ch === '{') d++; if (ch === '}') { d--; if (!d) n++; } }
    return [s.href.split('/').pop().split('?')[0], n, s.cssRules.length];
  }))`);
  assert.deepEqual(css.filter(([, n, got]) => n !== got), [], 'стили: разобрано не всё (файл, правил в файле, разобрано)');
  // пульт преподавателя во время трансляции: кнопка QR видна
  await open(`/js/14/?live=${seed.code}`);
  assert.ok(await waitFor("getComputedStyle(document.getElementById('qrBtn')).display !== 'none'"), 'у преподавателя кнопка QR видна');
  // полоска прогресса — переходы: ячейка = слайд, подсказка с номером и названием
  await open('/js/14/');
  assert.ok(await waitFor("document.querySelectorAll('#segments [data-seg]').length > 5"), 'ячейки полоски прогресса');
  assert.match(await evaluate("document.querySelector('#segments [data-seg=\"3\"]').dataset.tip"), /^4 · \S/);
  await evaluate("document.querySelector('#segments [data-seg=\"3\"]').click()");
  assert.ok(await waitFor("document.getElementById('slideCounter').textContent.startsWith('04')"), 'ячейка 4 — на слайд 4');
  assert.equal(await evaluate("document.querySelector('#segments [aria-current]').dataset.seg"), '3');
  await evaluate("document.querySelector('#segments [data-seg=\"0\"]').click()");
  assert.ok(await waitFor("document.getElementById('slideCounter').textContent.startsWith('01')"), 'ячейка 1 — обратно на слайд 1');
  // 26.12 (Кирилл: «прежний код… уже не котируется и только захламляет интерфейс»): кодов учеников на странице группы нет
  await open(`/teacher/groups/${seed.g.id}`);
  assert.ok(await waitFor("document.querySelector('.gp-students .gp-st-link')"));
  assert.equal(await evaluate("!!document.querySelector('.gp-pin, #showPins, #printCodes, [data-code]')"), false, 'кодов, их показа, печати и выдачи нет');
});

ui('ученик: урок по ссылке группы — вход один раз, дальше «Вы на уроке»; списка ФИО нет', async () => {
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('#attMail')"), 'окно кода ученика');
  assert.equal(await evaluate("getComputedStyle(document.getElementById('qrBtn')).display"), 'none', 'кнопка QR ученику не видна');
  assert.equal(await evaluate("document.body.innerText.includes('Беков')"), false, 'ФИО одноклассников не видны');
  await bindByPin(seed.code, seed.pin);
  assert.ok(await waitFor("document.querySelector('.att-chip.on')"), 'плашка «Вы на уроке»');
  assert.match(await evaluate("document.querySelector('.att-chip').innerText"), /Асанова Алина Бакытовна/);
  // ученик следует за преподавателем — ячейки полоски не листают
  const before = await evaluate("document.getElementById('slideCounter').textContent");
  await evaluate("document.querySelector('#segments [data-seg=\"5\"]').click()");
  assert.equal(await evaluate("document.getElementById('slideCounter').textContent"), before, 'во время трансляции листает только преподаватель');
  assert.deepEqual(errors(), []);
  // перезагрузка — код больше не спрашивают
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('.att-chip.on')"), 'узнал без кода');
  assert.equal(await evaluate("!!document.querySelector('#attMail')"), false);
});

ui('ученик: тест урока по ссылке группы и отметка по QR — знакомое устройство, без ошибок', async () => {
  await open(`/quiz/?lesson=js/14&g=${seed.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('.qz-opt') && /Асанова/.test(document.querySelector('.qz-who').innerText)"), 'устройство знакомо: сразу первый вопрос, имя на месте');
  await open(seed.qrPath, { teacher: false });
  assert.ok(await waitFor("document.body.innerText.includes('Готово')"), 'QR: отмечен в классе');
  assert.deepEqual(errors(), []);
});

// 02.01: вошёл в кабинет по личной ссылке (телефон к группе ещё не привязан): кнопки «Начать тест» не было, домашнее не открывалось.
// «Не вы?» звал писать имя руками: попытка терялась, а кабинет на этом компьютере оставался прежнего ученика
ui('тест урока из кабинета по личной ссылке: есть «Начать тест»; «Не вы?» ведёт ко входу, и тест с кабинетом уже другого ученика', async () => {
  const crm = await import('../../server/services/crm-events.js'), acc = await import('../../server/services/accounts.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'UI тест из кабинета', students: 'Асанова Жылдыз\nБеков Санжар', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  const [a, b] = [/Асанова/, /Беков/].map((re) => g.students.find((s) => re.test(s.fullName)));
  const la = await call('POST', `/api/teacher/students/${a.id}/report-link`, { renew: false }), lb = await call('POST', `/api/teacher/students/${b.id}/report-link`, { renew: false });
  await crm.apply('students', 'student.sale', { id: 900321, type: 'student.sale', at: '2027-01-02T01:00:00Z', code: 'Ui7Qz1', name: 'Санжар', phone: null, status: 'paid', reason: null });
  const { a: key } = await acc.register({ name: 'Беков Санжар', login: 'sanzhar.ui', password: 'ui-quiz-1' });
  assert.equal((await acc.activate(key, { code: 'Ui7Qz1', oldCode: b.pin }, '10.0.0.11')).step, 'ready');
  const shown = 'document.querySelector("#go")?.getBoundingClientRect().height > 0';
  try {
    await open('/quiz/', { teacher: false });
    for (const url of [`/quiz/?lesson=js/14&g=${room.code}&me=1`, '/quiz/?lesson=js/14&me=1']) {
      await evaluate(`localStorage.clear(); localStorage.setItem('mlp_me', ${JSON.stringify(la.token)}); localStorage.setItem('mlq_name', 'Чужое Имя')`);
      await open(url, { teacher: false });
      assert.ok(await waitFor('document.querySelector(".qz-opt") && /Асанова Жылдыз/.test(document.querySelector(".qz-who").innerText)'), 'сразу первый вопрос, без страницы входа: ' + url);
      await open(url + '&ask=1', { teacher: false });
      assert.ok(await waitFor('/Асанова Жылдыз/.test(document.querySelector("#roster .session-chip")?.innerText || "")'), 'это вы');
      assert.ok(await evaluate(shown), 'кнопка «Начать тест» видна: ' + url);
      await open(url, { teacher: false });
      assert.ok(await waitFor('document.querySelector(".qz-not")'));
      await tap('.qz-not');
      assert.ok(await waitFor('document.querySelector("#accMail")'), 'вход телефоном и паролем');
      assert.deepEqual(await evaluate(`[${shown}, document.querySelector("#nameField").checkVisibility()]`), [false, false], 'имя руками не пишут');
    }
    await evaluate("localStorage.setItem('mlp_token', 'chuzhoy'); localStorage.setItem('ml_me:x', '1')"); // следы прежнего ученика
    await evaluate("(() => { document.querySelector('#accMail').value = 'sanzhar.ui'; document.querySelector('#accPass').value = 'ui-quiz-1'; document.querySelector('#accGo').click(); })()");
    assert.ok(await waitFor('/Беков Санжар/.test(document.querySelector(".qz-title")?.innerText || "")'), 'тест начат за вошедшего');
    assert.equal(await evaluate("localStorage.getItem('mlp_me')"), lb.token, 'и кабинет теперь его');
    assert.deepEqual(await evaluate("[localStorage.getItem('mlp_token'), localStorage.getItem('ml_me:x')]"), [null, null], 'следы прежнего ученика забыты');
    // в соседней вкладке вошёл другой: ответы в тест Санжара не пишутся
    await evaluate("document.body.insertAdjacentHTML('beforeend', '<iframe id=\"two\"></iframe>'); document.querySelector('#two').contentWindow.localStorage.setItem('mlp_who', 'drugoy')");
    assert.ok(await waitFor("location.pathname === '/quiz/' && /lesson=js\\/14/.test(location.search) && !sessionStorage.getItem('mlq_token')"), 'вкладка теста ушла на вход');
    await open('/quiz/test', { teacher: false });
    assert.ok(await waitFor("document.querySelector('.qz-title')"));
    await evaluate("document.body.dataset.old = 1; sessionStorage.removeItem('mlq_token'); localStorage.removeItem('mlq_token'); dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))");
    assert.ok(await waitFor("!document.body.dataset.old && !document.querySelector('.qz-title')"), '«Назад» не показывает тест вышедшего ученика');
    assert.equal((await (await import('../../server/db.js').then((m) => m.getDb())).get("SELECT student_id FROM quiz_attempts WHERE full_name = ? ORDER BY created_at DESC", ['Беков Санжар'])).student_id, b.id);
    assert.deepEqual(errors(), []);
  } finally { await evaluate('sessionStorage.clear(); localStorage.clear()'); }
});

// 22.12 (ночной проход): у новых учеников кода из 6 цифр нет — на уроке в чужом браузере они входят логином (до 23.12 почтой) и паролем кабинета,
// телефон запоминается, урок засчитывается сам. Код из 6 цифр — свёрнутым запасным путём в том же окне
ui('ученик с аккаунтом на новом телефоне: на уроке вход логином и паролем — «Вы на уроке», дальше без вопросов', async () => {
  const crm = await import('../../server/services/crm-events.js');
  const acc = await import('../../server/services/accounts.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'UI урок аккаунт', students: 'Осмонова Бермет', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  await crm.apply('students', 'student.sale', { id: 900201, type: 'student.sale', at: '2026-12-22T01:00:00Z', code: 'Ui8Lk3', name: 'Бермет', phone: null, status: 'paid', reason: null });
  const { a } = await acc.register({ name: 'Осмонова Бермет', login: 'bermet.ui', password: 'ui-lesson-1' });
  assert.equal((await acc.activate(a, { code: 'Ui8Lk3', oldCode: g.students[0].pin }, '10.0.0.9')).step, 'ready');
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  await evaluate("localStorage.removeItem('mlp_device')");
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('#attMail') && document.querySelector('#attPass')"), 'окно входа логином');
  assert.equal(await evaluate("!!document.querySelector('#attPin')"), false, 'поля старого кода из 6 цифр нет');
  assert.match(await evaluate("document.querySelector('.att-ov a[href*=\"wa.me\"]')?.href || ''"), /wa\.me\/996990311113/, '«напишите менеджеру» — ссылкой в WhatsApp');
  // 26.12 (журнал сайта, урок 25.12 в 19:11): зажатый Enter после неверного пароля отправляет его один раз, вход не закрывается на 15 минут
  await evaluate(`(() => { document.querySelector('#attMail').value = 'Bermet.UI'; document.querySelector('#attPass').value = 'неверный-пароль'; document.querySelector('#attPass').focus(); performance.clearResourceTimings(); })()`);
  const enter = (extra) => cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13, ...extra });
  await enter({});
  for (let i = 0; i < 12; i++) { await enter({ autoRepeat: true }); await new Promise((r) => setTimeout(r, 100)); }
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  assert.ok(await waitFor("/не подошли/.test(document.querySelector('#attErr').textContent)"), 'неверный пароль — понятная ошибка, а не «Слишком много попыток»');
  assert.equal(await evaluate("performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/account/login')).length"), 1, 'зажатый Enter отправил пароль один раз');
  assert.ok(await waitFor("!document.querySelector('#attIn').disabled"), 'после паузы кнопка снова работает');
  await evaluate(`(() => { document.querySelector('#attPass').value = 'ui-lesson-1'; document.querySelector('#attIn').click(); })()`);
  assert.ok(await waitFor("/Осмонова Бермет/.test(document.querySelector('.att-chip.on')?.innerText || '')"), '«Вы на уроке» после входа логином');
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('.att-chip.on')"), 'второй раз — без вопросов');
  assert.equal(await evaluate("!!document.querySelector('#attMail')"), false);
});

// 26.12 (Кирилл: «Ученики, которые не входили в lms и сразу перешли по ссылке в вацап. Как у них это отработает?»; «старый код… вообще не нужен»):
// ученик из CRM ни разу не входил — ссылка урока, номер телефона и 0000 → «Вы на уроке»; тест урока и QR узнают телефон; старого кода нигде нет
ui('новый ученик из CRM сразу по ссылке урока: номер и 0000 — «Вы на уроке», тест и QR без вопросов, кода из 6 цифр нигде нет', async () => {
  const crm = await import('../../server/services/crm-events.js');
  const acc = await import('../../server/services/accounts.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'UI урок новичок', students: 'Осмонов Айбек', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  await crm.apply('students', 'student.sale', { id: 900261, type: 'student.sale', at: '2026-12-26T09:00:00Z', code: 'Ui9Nw4', name: 'Айбек Осмонов', phone: '+996 555 702 003', status: 'paid', reason: null });
  await acc.placeCode('Ui9Nw4', g.id, () => { throw new Error('ученик уже в списке группы'); }); // менеджер поставил в группу; аккаунта ещё нет
  // QR с экрана на незнакомом телефоне: телефон и пароль, без кода
  const qr = await call('GET', `/api/live/${room.code}/checkin-qr`);
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  await evaluate("localStorage.clear()");
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('#attMail') && document.querySelector('#attPass')"), 'окно «Вход на урок»: телефон и пароль');
  assert.equal(await evaluate("!!document.querySelector('#attPin') || /6 цифр|код ученика/i.test(document.querySelector('.att-ov').innerText)"), false, 'про старый код ни слова');
  await evaluate(`(() => { document.querySelector('#attMail').value = '0555 702 003'; document.querySelector('#attPass').value = '0000'; document.querySelector('#attIn').click(); })()`);
  assert.ok(await waitFor("/Осмонов Айбек/.test(document.querySelector('.att-chip.on')?.innerText || '')", 10000), '«Вы на уроке» с первого входа: ' + await evaluate("document.querySelector('#attErr')?.textContent || ''"));
  // тест урока по ссылке группы — «Это вы», без входа
  await open(`/quiz/?lesson=js/14&g=${room.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('.qz-not') && /Осмонов/.test(document.querySelector('.qz-who').innerText)"), 'тест урока: сразу первый вопрос');
  // «Не вы?» на тесте — снова телефон и пароль, без поля кода
  await evaluate("document.querySelector('.qz-not').click()");
  assert.ok(await waitFor("document.querySelector('#accMail') && document.querySelector('#accPass')"), 'тест урока: вход телефоном и паролем');
  assert.equal(await evaluate("!!document.querySelector('#pin') || /код ученика|6 цифр/i.test(document.querySelector('#rosterBox').innerText)"), false, 'тест урока: про старый код ни слова');
  {
    await evaluate("localStorage.clear()");
    await open(new URL(qr.url).pathname + new URL(qr.url).search, { teacher: false });
    assert.ok(await waitFor("document.querySelector('#accMail')"), 'QR: вход телефоном и паролем');
    assert.equal(await evaluate("!!document.querySelector('#pin')"), false, 'QR: поля кода нет');
    // 02.01: верный вход, а отметки нет: сказать почему, а не показать ту же пустую форму
    const enter = () => evaluate("(() => { document.querySelector('#accMail').value = '0555 702 003'; document.querySelector('#accPass').value = '0000'; document.querySelector('#accGo').click(); })()");
    const other = new URL((await call('GET', `/api/live/${seed.code}/checkin-qr`)).url); // свежий: код QR живёт полминуты
    await open(other.pathname + other.search, { teacher: false });
    assert.ok(await waitFor("document.querySelector('#accMail')")); await enter();
    assert.ok(await waitFor("/другой группе/.test(document.querySelector('#err')?.innerText || '')"), 'QR чужой группы');
    await evaluate('localStorage.clear()');
    await open(`/att/?c=${room.code}&t=xxxxxxxxxxxx`, { teacher: false });
    assert.ok(await waitFor("document.querySelector('#accMail')")); await enter();
    assert.ok(await waitFor("/Вы вошли/.test(document.querySelector('#body').innerText) && /вводить больше ничего не нужно/.test(document.querySelector('#body').innerText)"), 'QR сменился, пока вводили пароль');
  }
  assert.deepEqual(errors(), []);
});

ui('ученик в Wi-Fi класса: вход один раз — дальше «в классе» сам, без вопросов; гость — «Я гость»', async () => {
  // новое устройство (ноутбук) в той же сети, что пульт: только код ученика, «в классе» — само
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  await evaluate("localStorage.removeItem('mlp_device')");
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('#attMail')"), 'код ученика на новом устройстве');
  await bindByPin(seed.code, seed.g.students[1].pin);
  assert.ok(await waitFor("/в классе/.test(document.querySelector('.att-chip')?.innerText || '')"), '«в классе» по сети класса');
  assert.equal(await evaluate("!!document.querySelector('#attCc')"), false, 'кода с экрана не спрашивают');
  assert.match(await evaluate("document.querySelector('.att-chip').innerText"), /Беков Тимур/);
  // гость: ещё одно новое устройство — «Я гость» и имя
  await evaluate("localStorage.removeItem('mlp_device')");
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('#attGuest')"), 'кнопка «Я гость»');
  await evaluate("document.querySelector('#attGuest').click()");
  assert.ok(await waitFor("document.querySelector('#gName')"));
  // мусор вместо имени — нет
  await evaluate("document.querySelector('#gName').value = 'типо побыстрее'; document.querySelector('#gOk').click()");
  assert.ok(await waitFor("/настоящие/.test(document.querySelector('#attErr')?.innerText || '')"), 'мусор вместо имени не принят');
  // 19.11: ФИО похоже на ученика из списка (имя и фамилия наоборот, опечатка) — «Возможно, это вы: Беков Тимур?»
  const [last, first] = seed.g.students[1].fullName.split(' ');
  const typo = first + ' ' + last.slice(0, -1) + (last.endsWith('а') ? 'о' : 'а');
  const askMaybe = async () => {
    await evaluate(`document.querySelector('#gName').value = ${JSON.stringify(typo)}; document.querySelector('#gOk').click()`);
    assert.ok(await waitFor("document.querySelector('#gYes') && document.querySelector('#gNo')"), '«Возможно, это вы…»');
    assert.match(await evaluate("[...document.querySelectorAll('.att-ov h2')].map((h) => h.innerText).join(' ')"), new RegExp('Возможно, это вы: ' + last + ' ' + first));
  };
  await askMaybe();
  assert.ok(!(await evaluate("[...document.querySelectorAll('.att-ov')].map((o) => o.innerText).join(' ')")).includes(seed.g.students[1].pin), 'код ученика не показан');
  // «Да» → вход телефоном и паролем (26.12: кода из 6 цифр у новых учеников нет), прежний код свёрнут в том же окне → урок его
  await evaluate("document.querySelector('#gYes').click()");
  assert.ok(await waitFor("document.querySelector('#attMail')"), '«Да, это я» — вход телефоном и паролем');
  await bindByPin(seed.code, seed.g.students[1].pin);
  assert.ok(await waitFor("/Беков Тимур/.test(document.querySelector('.att-chip')?.innerText || '') && !/гость/.test(document.querySelector('.att-chip').innerText)"), 'урок засчитан ученику');
  // другой телефон: «Нет, я гость» — гостем
  await evaluate("localStorage.removeItem('mlp_device')");
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('#attGuest')"));
  await evaluate("document.querySelector('#attGuest').click()");
  assert.ok(await waitFor("document.querySelector('#gName')"));
  await askMaybe();
  await evaluate("document.querySelector('#gNo').click()");
  assert.ok(await waitFor("/Вы гость урока/.test(document.querySelector('.att-chip')?.innerText || '')"), 'плашка гостя');
  assert.equal(await evaluate("!!document.querySelector('#gYes')"), false, 'окно закрылось');
  assert.deepEqual(errors(), []);
});

// 02.01: смотрел урок гостем, потом на том же телефоне открыл свою личную ссылку. Номер устройства стирался раньше, чем доходил до сервера
ui('гость урока открыл свою личную ссылку: время гостя становится его временем', async () => {
  const { getDb } = await import('../../server/db.js'), KEYS = ['mlp_me', 'mlp_acc', 'mlp_who', 'mlp_device'];
  const g = await call('POST', '/api/teacher/groups', { title: 'UI гость и ссылка', students: 'Асанова Жылдыз\nТоктосунов Данияр', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id }), { token } = await call('POST', `/api/teacher/students/${g.students[1].id}/report-link`, {});
  await open('/me/', { teacher: false });
  const keep = await evaluate(`JSON.stringify(${JSON.stringify(KEYS)}.map((k) => localStorage.getItem(k)))`);
  try {
    await evaluate(`${JSON.stringify(KEYS)}.forEach((k) => localStorage.removeItem(k))`);
    await open(`/js/14/?live=${room.code}`, { teacher: false });
    assert.ok(await waitFor("document.querySelector('#attGuest')"), 'кнопка «Я гость»');
    await evaluate("document.querySelector('#attGuest').click()");
    assert.ok(await waitFor("document.querySelector('#gName')"));
    await evaluate("document.querySelector('#gName').value = 'Данияр Токтосун'; document.querySelector('#gOk').click()");
    assert.ok(await waitFor("/Вы гость/.test(document.querySelector('.att-chip')?.innerText || '')"), 'плашка гостя');
    const whose = async () => (await (await getDb()).get('SELECT student_id FROM lesson_guests WHERE group_id = ?', [g.id])).student_id;
    assert.equal(await whose(), null);
    await open('/me/?k=' + token, { teacher: false });
    for (let i = 0; i < 40 && !(await whose()); i++) await sleep(100);
    assert.equal(await whose(), g.students[1].id);
    assert.deepEqual(errors(), []);
  } finally {
    await evaluate(`(() => { const v = ${keep}; ${JSON.stringify(KEYS)}.forEach((k, i) => { if (v[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, v[i]); }); })()`);
  }
});

ui('режим «сам»: ответ — только после своего варианта («Как думаете», «Заполните пропуски»)', async () => {
  await open('/html/11/?self#' + slideNo('html/11', (x) => x.type === 'guess')); // «Как видит ученик» (без ссылки группы ученику урок не открывается)
  assert.ok(await waitFor("document.querySelector('.guess-card')"));
  assert.equal(await evaluate("!!document.querySelector('[data-action=\"guess-all\"]')"), false, '«Открыть все» в режиме «сам» нет');
  await evaluate("document.querySelector('.guess-card').click()");
  assert.ok(await waitFor("document.querySelector('.try-modal input')"), 'окно «Как думаете?»');
  await evaluate("document.querySelector('.try-modal [data-ok]').click()");
  assert.ok(await waitFor("/свой вариант/.test(document.querySelector('.try-modal-err').textContent)"), 'пустой ответ не принимается');
  await evaluate("document.querySelector('.try-modal input').value = 'стоит на месте'; document.querySelector('.try-modal [data-ok]').click()");
  assert.ok(await waitFor("document.querySelector('.guess-card.open .gc-mine')"), 'карточка открылась, свой ответ рядом');
  assert.match(await evaluate("document.querySelector('.guess-card.open .gc-mine').textContent"), /стоит на месте/);
  // «Заполните пропуски»: заготовка без изменений не принимается
  await open('/html/11/?self#' + slideNo('html/11', (x) => x.type === 'try' && /position: ___;\n  top: ___;/.test(x.how || '')));
  assert.ok(await waitFor("document.querySelector('[data-action=\"try-open\"]')"));
  await evaluate("document.querySelector('[data-action=\"try-open\"]').click()");
  assert.ok(await waitFor("document.querySelector('.try-modal textarea')"));
  assert.match(await evaluate("document.querySelector('.try-modal textarea').value"), /___/);
  // 02.01: на светлом слайде пропуски и имена были почти белыми; кнопка честно говорит, что откроет ответ
  assert.ok(await waitFor("document.querySelector('.try-modal .code-tint')"), 'код в окне цветной');
  assert.ok(await evaluate("getComputedStyle(document.querySelector('.try-modal .code-tint')).color === getComputedStyle(document.querySelector('.try-modal-card')).color"), 'обычные буквы кода цвета текста окна');
  assert.equal(await evaluate("document.querySelector('.try-modal [data-ok]').textContent"), 'Открыть ответ');
  await evaluate("document.querySelector('.try-modal [data-ok]').click()");
  assert.ok(await waitFor("/вместо ___/.test(document.querySelector('.try-modal-err').textContent)"));
  await evaluate("const t = document.querySelector('.try-modal textarea'); t.value = t.value.replace('___', 'sticky').replace('___', '0'); document.querySelector('.try-modal [data-ok]').click()");
  assert.ok(await waitFor("document.querySelector('.try-mine') && /sticky/.test(document.querySelector('.try-mine').textContent)"), 'свой вариант рядом с решением');
  assert.deepEqual(errors(), []);
});

// 15.11 (решение преподавателя): голосование не начинается само — по кнопке «Начать», 1 минута
ui('преподаватель открыл слайд-вопрос на трансляции — голосование само не начинается; «Начать» — 1 минута', async () => {
  await open(`/js/14/?live=${seed.code}#2`);
  assert.ok(await waitFor("document.querySelector('[data-action=\"poll-start\"]')", 8000), 'кнопка «Начать»');
  await sleep(2500);
  assert.equal((await call('GET', `/api/live/${seed.code}/poll?slide=1&peek=1`)).open, false, 'само не началось');
  await tap('[data-action="poll-start"]');
  let on = { open: false };
  for (let i = 0; i < 40 && !on.open; i++) { await sleep(250); on = await call('GET', `/api/live/${seed.code}/poll?slide=1&peek=1`); }
  assert.equal(on.open, true, 'началось по кнопке');
  assert.equal(on.round, 1);
  assert.ok(Math.abs(on.endsAt - on.startedAt - 60_000) < 2000, 'таймер — 1 минута, а было ' + (on.endsAt - on.startedAt));
  assert.ok(Number.isInteger(on.correct), 'правильный ответ слайда передан');
  assert.ok(await waitFor("document.querySelector('.poll-card .poll-time')", 8000), 'таймер у преподавателя');
  // перезагрузка пульта — то же голосование, не новое
  await open(`/js/14/?live=${seed.code}#2`);
  await sleep(2500);
  const again = await call('GET', `/api/live/${seed.code}/poll?slide=1&peek=1`);
  assert.equal(again.startedAt, on.startedAt, 'не началось заново');
  assert.deepEqual(errors(), []);
});

// 27.12: ноутбук учителя выключился или вкладку закрыли — урок открывают заново с другого компьютера (кабинет → «Вернуться к уроку»,
// ссылка без номера слайда). До 27.12 открывалась обложка, и всех учеников отбрасывало на неё посреди урока
ui('учитель открыл идущий урок с другого ноутбука — тот же слайд, шаг и перерыв; учеников не отбрасывает на обложку', async () => {
  const room = await call('POST', '/api/live/create', { lesson: 'js/22' });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0, seq: 1 } });
  await open(`/js/22/?live=${room.code}`);
  assert.ok(await waitFor('window.__deckReady && liveRoom'));
  const at = await evaluate(`(() => { closeOverlays(); const i = slides.findIndex((s, k) => k > 3 && maxStep(s) > 1); go(i); stepBy(1); breakOpen(); return i; })()`);
  const state = async () => (await call('GET', `/api/live/${room.code}`)).state;
  for (let i = 0; i < 40 && !((await state()).slide === at && (await state()).brk); i++) await sleep(150);
  const was = await state();
  assert.deepEqual([was.slide, was.st.step], [at, 1], 'ученики на этом слайде');
  await cdp('Page.navigate', { url: 'about:blank' });
  await cdp('Storage.clearDataForOrigin', { origin: base, storageTypes: 'local_storage,session_storage' }); // другой компьютер
  await open(`/js/22/?live=${room.code}`);
  assert.ok(await waitFor('window.__deckReady && liveRoom'));
  await sleep(1500);
  const now = await state();
  assert.deepEqual([now.slide, now.st.step], [at, 1], 'ученики остались на своём слайде');
  assert.ok(now.brk?.run && now.brk.left > 540, 'перерыв идёт дальше: ' + JSON.stringify(now.brk));
  assert.equal(await evaluate('current'), at, 'у учителя тот же слайд');
  await evaluate('breakClose(), go(current + 1)');
  await sleep(600);
  assert.equal((await state()).slide, at + 1, 'дальше ведёт этот ноутбук');
  assert.deepEqual(errors(), []);
});

// 27.12, рецензия: сервер ещё не ответил на «дальше», а учитель уже вернулся. Возврат не отправлялся, и класс оставался на чужом слайде.
// Второй ноутбук, на котором урок просто открыли, слал полученный слайд обратно, и у первого пропадало следующее «дальше»
ui('слайды на уроке: быстрое «дальше → назад» доходит до учеников; второй ноутбук не сбивает первый', async () => {
  const room = await call('POST', '/api/live/create', { lesson: 'js/22' });
  const state = async () => (await call('GET', `/api/live/${room.code}`)).state;
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 4, seq: 5, tab: 'A', st: {}, orders: {} } });
  await open(`/js/22/?live=${room.code}`);
  assert.ok(await waitFor('window.__deckReady && liveRoom && current === 4'));
  await sleep(1200);
  assert.equal((await state()).tab, 'A', 'открыли на втором ноутбуке: состояние первого на месте');
  await evaluate(`(() => { const f = window.fetch; window.fetch = (u, o) => { const r = f(u, o); return o?.method === 'PUT' && /api.live/.test(u) ? r.then((x) => new Promise((ok) => setTimeout(() => ok(x), 700))) : r; }; go(5); })()`);
  await sleep(350);
  await evaluate('go(4)');
  await sleep(1800);
  assert.equal((await state()).slide, 4, 'ученики вернулись вместе с учителем');
  // первый ноутбук ушёл вперёд, на отставшем втором обновили страницу
  const s1 = await state();
  await call('PUT', `/api/live/${room.code}`, { state: { ...s1, slide: 9, st: {}, seq: s1.seq + 100, tab: 'A' }, base: s1.seq });
  await cdp('Page.reload');
  assert.ok(await waitFor('window.__deckReady && liveRoom && current === 9'), 'F5: слайд класса, а не из адреса');
  await sleep(800);
  assert.equal((await state()).slide, 9, 'класс не вернуло назад');
  // забытая вкладка того же браузера: метка ноутбука своя, а слайд отстал
  const s2 = await state();
  await call('PUT', `/api/live/${room.code}`, { state: { ...s2, slide: 12, st: {}, seq: s2.seq + 100, tab: await evaluate('laptopId()') }, base: s2.seq });
  await cdp('Page.reload');
  assert.ok(await waitFor('window.__deckReady && liveRoom && current === 12'), 'F5 в забытой вкладке: слайд класса');
  // «Практика» включилась, а слайд следом не дошёл: после F5 ученики листают сами
  await evaluate('clearTimeout(livePushTimer)');
  await call('POST', `/api/live/${room.code}/mode`, { mode: 'free' });
  await cdp('Page.reload');
  assert.ok(await waitFor('window.__deckReady && liveMode === "free"'));
  let mode = ''; for (let i = 0; i < 20 && mode !== 'free'; i++) { await sleep(150); mode = (await state()).mode; }
  assert.equal(mode, 'free', 'режим в состоянии догнал режим урока');
  // презентация открыта заранее, урок начали и ведут с другого ноутбука, здесь нажали «Начать урок»
  const r2 = await call('POST', '/api/live/create', { lesson: 'js/22' });
  await open(`/js/22/?live=${r2.code}`);
  assert.ok(await waitFor('window.__deckReady && liveRoom'));
  await call('POST', `/api/live/${r2.code}/go`, { state: { slide: 7, seq: Date.now(), tab: 'A', mode: 'live', st: {}, orders: {} } });
  await evaluate('liveGo()');
  assert.ok(await waitFor('current === 7'), 'перешёл на слайд класса');
  await sleep(500);
  assert.equal((await call('GET', `/api/live/${r2.code}`)).state.slide, 7, 'класс не отбросило');
  // страница уже знает номер состояния класса, учитель листнул у себя на обложку и нажал «Начать урок»
  await call('PUT', `/api/live/${r2.code}`, { state: { slide: 7, seq: Date.now() + 1000, tab: 'A', mode: 'live', st: {}, orders: {} }, base: Date.now() + 1000 });
  await evaluate('liveMode = "closed", liveBase = Date.now() + 5000, go(0)');
  await evaluate('liveGo()');
  assert.ok(await waitFor('current === 7'), 'надпись «показан его слайд» — и слайд правда показан');
  await evaluate('go(8)');
  await sleep(600);
  assert.equal((await call('GET', `/api/live/${r2.code}`)).state.slide, 8, 'дальше можно вести и отсюда');
  assert.deepEqual(errors(), []);
});

// 27.12: шрифты лежат у Google; пока он не ответил, страница ждала белой — урок, вход и тест
ui('Google со шрифтами не отвечает: урок, вход, тест и кабинет учителя видны сразу', async () => {
  await cdp('Fetch.enable', { patterns: [{ urlPattern: '*fonts.googleapis.com*' }, { urlPattern: '*fonts.gstatic.com*' }] }); // запросы висят без ответа
  try {
    for (const url of ['/js/22/', '/me/', '/quiz/?lesson=js/14', '/exam/', '/teacher/']) {
      await open(url);
      assert.ok(await waitFor("performance.getEntriesByName('first-contentful-paint').length", 4000), url + ' — видно без шрифтов Google');
    }
  } finally { await cdp('Fetch.disable'); }
});

// 27.12: телефон перешёл с Wi-Fi на мобильный интернет — запрос не отвечает и не падает. Раньше опрос ждал его без срока, и слайд застывал
// до перезагрузки; у учителя так же терялось нажатие
ui('зависший запрос не останавливает урок: слайд доходит до ученика, нажатие учителя повторяется', async () => {
  const room = await call('POST', '/api/live/create', { lesson: 'js/22' });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0, seq: 1 } });
  const hang = (method) => evaluate(`(() => { const real = window.fetch; window.__hung = 0;
    window.fetch = (u, o = {}) => !window.__hung && String(u).endsWith('/api/live/${room.code}') && (o.method || 'GET') === '${method}'
      ? (window.__hung++, new Promise((ok, no) => o.signal?.addEventListener('abort', () => no(o.signal.reason)))) : real(u, o); })()`);
  await open(`/js/22/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor('window.__deckReady && liveModeSeen === "live"'));
  await hang('GET');
  assert.ok(await waitFor('window.__hung'), 'запрос завис');
  await call('PUT', `/api/live/${room.code}`, { state: { slide: 3, seq: Date.now(), mode: 'live', st: {} } });
  assert.ok(await waitFor('current === 3', 20_000), 'слайд у ученика сменился без перезагрузки');
  await open(`/js/22/?live=${room.code}`);
  assert.ok(await waitFor('window.__deckReady && liveRoom && current === 3'));
  await sleep(500);
  await hang('PUT');
  await evaluate('go(5)');
  const slide = async () => (await call('GET', `/api/live/${room.code}`)).state.slide;
  let at = 0; for (let i = 0; i < 80 && at !== 5; i++) { await sleep(250); at = await slide(); }
  assert.equal(at, 5, 'нажатие учителя дошло со второй попытки');
});

// 27.12 (журнал сайта: забытая вкладка всю ночь каждые 5,5 минуты просила разрешение у законченного урока и будила базу)
ui('мгновенная трансляция: урок закончен — вкладка отключается, а не просит разрешение без конца', async () => {
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  assert.ok(await waitFor('window.__deckReady'));
  const r = await evaluate(`(async () => {
    const real = window.fetch; let n = 0, closed = 0, auth;
    window.fetch = (u, o) => /\\/token/.test(u) ? Promise.resolve(n++ ? new Response('{}', { status: window.__code }) : new Response('{"capability":"{}"}')) : real(u, o);
    window.AblyPubSub = { createClient: (o) => { auth = () => new Promise((ok) => o.authCallback({}, (e) => ok(e))); return { close: () => { closed++; }, channels: { get: () => ({ subscribe: () => Promise.resolve(), publish: () => Promise.resolve() }) } }; } };
    await ablyConnect(LIVE, false); await auth();
    window.__code = 500; await auth(); await 0; const afterError = closed;
    window.__code = 404; await auth(); await 0;
    window.fetch = real;
    return { afterError, closed, again: !ablyCh && !ablyTried };
  })()`);
  assert.deepEqual(r, { afterError: 0, closed: 1, again: true }, 'сбой сервера — пробуем снова, урок закончен — отключились; продолжат — livePoll подключит');
});

// 17.11 (Кирилл: «где-то мало 1 минуты — сделай от 1 до 5, чтобы я мог выбрать»): выбор времени перед «Начать»,
// запоминается для слайда; на другом слайде — последнее выбранное
ui('голосование: время 1–5 минут на выбор, запоминается для слайда', async () => {
  // слайды-вопросы — из плана урока, не по номеру: урок переделывают, номера меняются (19.11)
  const { lessonPlan } = await import('../../server/services/pace.js');
  const [q1, q2] = lessonPlan('js/02').slides.filter((s) => s.type === 'quiz').map((s) => s.i).filter((i) => i > 1);
  const { code } = await js02Room();
  await open(`/js/02/?live=${code}#${q1 + 1}`);
  assert.ok(await waitFor("document.querySelectorAll('[data-action=\"poll-min\"]').length === 5", 8000), 'пять кнопок: 1–5 минут');
  await tap('[data-action="poll-min"][data-value="3"]');
  assert.ok(await waitFor("/3 мин/.test(document.querySelector('[data-action=\"poll-start\"]').textContent)"), 'на кнопке — 3 мин');
  await tap('[data-action="poll-start"]');
  let on = { open: false };
  for (let i = 0; i < 40 && !on.open; i++) { await sleep(250); on = await call('GET', `/api/live/${code}/poll?slide=${q1}&peek=1`); }
  assert.equal(on.open, true, 'началось');
  assert.ok(Math.abs(on.endsAt - on.startedAt - 180_000) < 2000, 'таймер — 3 минуты');
  // другой слайд-вопрос: время не выбирали — предлагается последнее выбранное
  await open(`/js/02/?live=${code}#${q2 + 1}`);
  assert.ok(await waitFor("/3 мин/.test((document.querySelector('[data-action=\"poll-start\"]') || {}).textContent)", 8000), 'на новом слайде — последнее выбранное');
  await tap('[data-action="poll-min"][data-value="5"]');
  // вернулись к первому слайду в новой вкладке: для него запомнены 3 минуты (а не 5)
  assert.equal(await evaluate("(() => { try { return localStorage.getItem('ml-poll-min:js/02:" + q1 + "'); } catch (e) { return null; } })()"), '3');
  assert.equal(await evaluate("(() => { try { return localStorage.getItem('ml-poll-min:js/02:" + q2 + "'); } catch (e) { return null; } })()"), '5');
  assert.deepEqual(errors(), []);
});

ui('голосование с устройства: таймер у ученика, свой ответ выделен, сервер засчитал, после закрытия — «Вы ответили»', async () => {
  // ученик Асанова на новом устройстве (прошлый тест оставил устройство гостя)
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  await evaluate("localStorage.removeItem('mlp_device')");
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('#attMail')"));
  await bindByPin(seed.code, seed.pin);
  assert.ok(await waitFor("document.querySelector('.att-chip.on')"), 'ученик на уроке');
  // преподаватель: слайд 2 (вопрос разминки), «Голосование с устройств»
  // 26.12 (проход урока React #3 с телефона): полоска с таймером появлялась над вариантами и сдвигала их — нажатие попадало в соседний
  await call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now() - 5, mode: 'live', slide: 1, st: {} } });
  assert.ok(await waitFor("location.hash === '#2' && document.querySelector('.answer-option')", 10000), 'у ученика вопрос до голосования');
  const tops = "[...document.querySelectorAll('.answer-option')].map((b) => Math.round(b.getBoundingClientRect().top)).join(',')";
  await sleep(1200); // слайд въезжает с движением: мерить после
  const before = await evaluate(tops);
  const p = await call('POST', `/api/live/${seed.code}/poll/start`, { slide: 1, correct: 0, seconds: 60 });
  await call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now(), mode: 'live', slide: 1, st: { poll: { round: 1, open: true, endsAt: p.endsAt } } } });
  assert.ok(await waitFor("document.querySelector('.poll-card.on .poll-time')", 10000), 'у ученика — таймер голосования');
  assert.equal(await evaluate(tops), before, 'варианты не сдвинулись, когда открылось голосование');
  // замер места на слайде не голосует сам (раньше прощёлкивал все варианты — засчитывался последний)
  await sleep(800);
  assert.equal((await call('GET', `/api/live/${seed.code}/poll?slide=1`)).answered, 0, 'до нажатия ученика голосов нет');
  // нажатие пальцем должно попасть в вариант ответа (слайд у ученика на трансляции не нажимается — кроме голосования)
  await evaluate("window.__clk = []; document.addEventListener('click', (e) => window.__clk.push(String(e.target.className)), true)");
  await tap('.answer-option:nth-child(2)'); // как палец ученика
  assert.match(await evaluate('window.__clk.join(" ")'), /answer-option/, 'нажатие дошло до варианта ответа');
  assert.ok(await waitFor("document.querySelector('.answer-option.mine')"), 'свой ответ выделен');
  assert.ok(await waitFor("/Ответ принят/.test(document.querySelector('.poll-card').innerText)"));
  const st = await call('GET', `/api/live/${seed.code}/poll?slide=1`);
  assert.equal(st.answered, 1, 'сервер засчитал ответ');
  // закрыть и показать всем
  const c = await call('POST', `/api/live/${seed.code}/poll/close`, { slide: 1, force: true });
  await call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now() + 1, mode: 'live', slide: 1, st: { answer: 0, poll: { round: 1, open: false, closed: true, dist: c.dist, total: c.total, right: c.right, noAnswer: c.noAnswer, rate: c.rate, advice: c.advice } } } });
  assert.ok(await waitFor("/Ваш ответ/i.test(document.querySelector('.poll-card')?.innerText || '')", 10000), '«Вы ответили …» после закрытия');
  assert.deepEqual(errors(), []);
});

// 17.11 (Кирилл: «таймер в 1 минуту у некоторых учеников стоял 1:07 — по-разному»): таймер считался по часам устройства,
// а часы телефонов расходятся с сервером на секунды. Телефон с часами на 7 с позади должен показывать то же, что у всех.
ui('голосование: часы телефона отстают на 7 секунд — таймер у ученика как у всех (по часам сервера)', async () => {
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'const __now = Date.now.bind(Date); Date.now = () => __now() - 7000;' });
  // слайд-вопрос — из плана урока (номера меняются при переделке урока)
  const { lessonPlan } = await import('../../server/services/pace.js');
  const qs = lessonPlan('js/14').slides.filter((s) => s.type === 'quiz').map((s) => s.i).slice(-1)[0];
  try {
    await open(`/js/14/?live=${seed.code}`, { teacher: false });
    assert.ok(await evaluate('Math.abs(Date.now() - ' + Date.now() + ' + 7000) < 3000'), 'часы страницы отстают на 7 с');
    const p = await call('POST', `/api/live/${seed.code}/poll/start`, { slide: qs, correct: 0, seconds: 60 });
    await call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now() + 20, mode: 'live', slide: qs, st: { poll: { round: 1, open: true, endsAt: p.endsAt, startedAt: p.startedAt } } } });
    assert.ok(await waitFor("document.querySelector('.poll-card.on .poll-time')", 10000), 'у ученика — таймер');
    await sleep(1500); // поправка часов успевает прийти
    const shown = await evaluate("document.querySelector('.poll-card.on .poll-time').textContent");
    const [m, sec] = shown.split(':').map(Number), left = m * 60 + sec;
    const expected = Math.ceil((p.endsAt - Date.now()) / 1000); // часы теста = часы сервера (одна машина)
    assert.ok(Math.abs(left - expected) <= 1, `у ученика ${shown}, по серверу осталось ${expected} с`);
    await call('POST', `/api/live/${seed.code}/poll/close`, { slide: qs, force: true });
  } finally {
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
  }
  assert.deepEqual(errors(), []);
});

// 26.12 (журнал сайта, урок 25.12): телефон, не узнанный на уроке, 40 минут получал «Голосуют ученики группы…» на каждый ответ (48 раз),
// войти было неоткуда: ученик раньше нажал «Я не из этой группы». Теперь отказ открывает окно «Вход на урок»
ui('голосование: телефон не вошёл на урок — ответ открывает окно входа, а не тот же отказ', async () => {
  const { lessonPlan } = await import('../../server/services/pace.js');
  const qs = lessonPlan('js/14').slides.filter((s) => s.type === 'quiz').map((s) => s.i).slice(-1)[0];
  const was = await evaluate("localStorage.getItem('mlp_device')");
  try {
    await open(`/js/14/?live=${seed.code}`, { teacher: false });
    await evaluate("localStorage.removeItem('mlp_device')");
    await open(`/js/14/?live=${seed.code}`, { teacher: false });
    assert.ok(await waitFor("document.querySelector('#attSkip')"), 'новый телефон: окно входа');
    await evaluate("document.querySelector('#attSkip').click()");
    assert.ok(await waitFor("!document.querySelector('.att-ov')"), '«Я не из этой группы» — окно закрыто');
    assert.ok(await waitFor("/Вы не отмечены на уроке/.test(document.querySelector('.att-chip')?.textContent || '')"), 'видно, что отметки нет (27.12)');
    await evaluate("document.querySelector('.att-chip button').click()");
    assert.ok(await waitFor("document.querySelector('#attSkip')"), 'плашка возвращает к входу');
    await evaluate("document.querySelector('#attSkip').click()");
    assert.ok(await waitFor("!document.querySelector('.att-ov')"));
    const p = await call('POST', `/api/live/${seed.code}/poll/start`, { slide: qs, correct: 0, seconds: 60 });
    await call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now() + 20, mode: 'live', slide: qs, st: { poll: { round: 1, open: true, endsAt: p.endsAt, startedAt: p.startedAt } } } });
    assert.ok(await waitFor("document.querySelector('.poll-card.on .poll-time') && document.querySelector('[data-action=answer]')", 10000), 'у ученика — голосование');
    await tap('[data-action=answer]');
    assert.ok(await waitFor("document.querySelector('.att-ov #attMail')"), 'ответ не принят — открылось окно входа');
    await call('POST', `/api/live/${seed.code}/poll/close`, { slide: qs, force: true });
  } finally {
    await evaluate(was ? `localStorage.setItem('mlp_device', ${JSON.stringify(was)})` : "localStorage.removeItem('mlp_device')");
  }
});

// 25.12 (проход «все такие проблемы»): обрывы связи, двойные нажатия и узкий телефон на уроке, в тесте урока и в итоговом тесте.
// Своя группа: соседние тесты не задеты. bad — какие запросы страницы срываются или задерживаются, пока идёт проверка
const phone = (width) => cdp('Emulation.setDeviceMetricsOverride', { width, height: 700, deviceScaleFactor: 1, mobile: true });
const wide = () => cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
const BAD = `window.__f = window.fetch.bind(window); window.bad = []; window.sent = [];
  window.fetch = async (u, o) => { sent.push(String(u)); const b = bad.find((x) => new RegExp(x.re).test(u) && (x.n === undefined || x.n-- > 0));
    if (b?.wait) await new Promise((r) => setTimeout(r, b.wait)); else if (b?.status) return new Response('{"error":"сбой"}', { status: b.status, headers: { 'Content-Type': 'application/json' } }); else if (b) throw new TypeError('Failed to fetch');
    return window.__f(u, o); };`;
let was = null; // устройство соседних тестов: после своих проверок возвращаем
const back = () => evaluate(was ? `localStorage.setItem('mlp_device', ${JSON.stringify(was)})` : "localStorage.removeItem('mlp_device')");
async function badRoom(title) {
  const g = await call('POST', '/api/teacher/groups', { title, students: 'Константинопольская Александра', position: 'js/14' });
  const { code } = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
  await open(`/js/14/?live=${code}`, { teacher: false });
  was = await evaluate("localStorage.getItem('mlp_device')");
  await evaluate("localStorage.removeItem('mlp_device')");
  await open(`/js/14/?live=${code}`, { teacher: false });
  await waitFor("document.querySelector('#attMail')");
  await bindByPin(code, g.students[0].pin);
  assert.ok(await waitFor("document.querySelector('.att-chip.on')"), 'ученик на уроке');
  return { g, code, push: (state) => call('PUT', `/api/live/${code}`, { state: { seq: Date.now(), mode: 'live', ...state } }) };
}

ui('ученик, плохая связь на уроке: сбой сервера не уводит с урока, поздний ответ не попадает в чужой вопрос, перерыв уходит с концом урока', async () => {
  const { code, push } = await badRoom('UI связь ученик');
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `${BAD} bad.push({ re: '/who', n: 1 });` });
  try {
    await phone(320);
    await open(`/js/14/?live=${code}`, { teacher: false });
    assert.ok(await waitFor("document.querySelector('.att-chip.on')", 9000), 'первый запрос сорвался — отметка всё равно появилась');
    await evaluate(`bad.push({ re: '/api/live/${code}(\\\\?|$)', n: 1, status: 503 })`);
    await sleep(3500);
    assert.equal(await evaluate('location.pathname'), '/js/14/', 'сервер ответил 503 — ученик остался на уроке');
    const [q1, q2] = await evaluate("JSON.stringify(LESSON.slides.map((s, i) => (s.type === 'quiz' ? i : -1)).filter((i) => i >= 0))").then(JSON.parse);
    const poll = async (slide) => { const p = await call('POST', `/api/live/${code}/poll/start`, { slide, correct: 0, seconds: 60 }); await push({ slide, st: { poll: { round: 1, open: true, endsAt: p.endsAt } } }); };
    await poll(q1);
    assert.ok(await waitFor("document.querySelector('.poll-card.on')", 10000));
    await evaluate("bad.push({ re: 'poll/answer', n: 1, wait: 4500 })");
    await tap('.answer-option:nth-child(2)');
    await poll(q2);
    assert.ok(await waitFor(`current === ${q2}`), 'следующий вопрос');
    await sleep(4000);
    assert.equal(await evaluate("!!document.querySelector('.answer-option.mine') || /Ответ принят/.test(document.querySelector('.poll-card').innerText)"), false, 'ответ на прошлый вопрос здесь не отмечен');
    // практика: «Дальше» не под плашкой
    await call('POST', `/api/live/${code}/mode`, { mode: 'free' });
    await push({ mode: 'free', slide: q2, brk: { left: 600, run: true } });
    assert.ok(await waitFor("!document.querySelector('#breakOverlay').hidden", 10000), 'перерыв виден и во время практики');
    await push({ mode: 'free', slide: q2 });
    assert.ok(await waitFor("document.querySelector('#breakOverlay').hidden && document.body.classList.contains('self-mode') && document.querySelector('#selfNext')", 10000), 'практика');
    await evaluate('scrollTo(0, document.documentElement.scrollHeight)');
    await sleep(300);
    assert.equal(await evaluate("(() => { const b = document.querySelector('#selfNext').getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.id; })()"), 'selfNext', '«Дальше» нажимается, плашка его не закрывает');
    await call('POST', `/api/live/${code}/mode`, { mode: 'live' });
    await push({ slide: 0, brk: { left: 600, run: true } });
    assert.ok(await waitFor("!document.querySelector('#breakOverlay').hidden", 10000), 'перерыв');
    await call('POST', `/api/live/${code}/stop`);
    assert.ok(await waitFor("document.querySelector('#breakOverlay').hidden", 10000), 'урок закончен — экран перерыва ушёл');
    assert.deepEqual(errors(), []);
  } finally { await back(); await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await wide(); }
});

// 02.01 (проверка «глазами ученика»): практика на ноутбуке и на телефоне, свой ответ, обрыв связи, батл и клавиши
const rects = (...q) => evaluate(`JSON.stringify(${JSON.stringify(q)}.map((s) => { const r = document.querySelector(s).getBoundingClientRect(); return [s, r.left, r.top, r.right, r.bottom]; }))`).then(JSON.parse);
const apart = (list) => { for (const a of list) for (const b of list) if (a[0] < b[0]) assert.ok(a[3] <= b[1] + 1 || b[3] <= a[1] + 1 || a[4] <= b[2] + 1 || b[4] <= a[2] + 1, `не закрывают друг друга: ${a} и ${b}`); };
const press = async (key, code = key, keyCode = 0) => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode: keyCode }); await sleep(150); };

ui('ученик на практике: плашка, «Дальше» и таблетка не закрывают друг друга, таймер учителя виден, стрелка листает шаги', async () => {
  const { code, push } = await badRoom('UI практика ученик');
  try {
    const joint = await evaluate("slides.findIndex((s) => s.type === 'practice')");
    await call('POST', `/api/live/${code}/mode`, { mode: 'free' });
    await push({ mode: 'free', slide: joint, st: { remaining: 754, running: false } });
    assert.ok(await waitFor(`document.body.classList.contains('self-mode') && !STRIPPED && slides[${joint}]?.type === 'practice'`, 20000), 'практика');
    for (const [width, height] of [[1366, 768], [1920, 1080], [1024, 768]]) {
      await cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
      await evaluate(`go(${joint})`); await sleep(500);
      apart(await rects('.self-nav', '.me-corner', '.dock'));
    }
    assert.equal(await evaluate("getComputedStyle(document.getElementById('timerDisplay')).display !== 'none' && document.getElementById('timerDisplay').textContent"), '12:34', 'время практики, которое пустил учитель');
    const steps = await evaluate('slides.findIndex((s) => maxStep(s) > 0)');
    assert.ok(steps > 0, 'в уроке есть слайд с шагами');
    await evaluate(`go(${steps}); document.activeElement.blur()`);
    await press('ArrowRight', 'ArrowRight', 39);
    assert.deepEqual(JSON.parse(await evaluate('JSON.stringify([current, state().step])')), [steps, 1], 'стрелка: сначала шаг слайда, как «Дальше»');
    for (const width of [320, 390]) { // короткий слайд: панель умещается в экран, кнопки всё равно над плашкой
      await phone(width); await evaluate('go(0), scrollTo(0, 0)'); await sleep(500);
      assert.equal(await evaluate("(() => { const b = document.querySelector('#selfNext').getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2)?.id; })()"), 'selfNext', width + ': «Дальше» нажимается без прокрутки');
      assert.equal(await evaluate("getComputedStyle(document.querySelector('.self-tools')).display"), 'flex', '«Все слайды» есть и на телефоне');
    }
    assert.deepEqual(errors(), []);
  } finally { await back(); await wide(); }
});

ui('ученик отвечает на вопрос: оценка по его ответу, буквы в «Моих ответах» как на слайде, обрыв виден и ответ можно повторить', async () => {
  const { code, push } = await badRoom('UI свой ответ');
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: BAD });
  try {
    await open(`/js/14/?live=${code}`, { teacher: false });
    assert.ok(await waitFor("document.querySelector('.att-chip.on')", 9000));
    const at = lessonSlides('js/14').findIndex((s) => s.type === 'quiz'), q = lessonSlides('js/14')[at], orders = { [at]: q.choices.map((_, i) => i).reverse() }, letter = (i) => 'ABCDEF'[q.choices.length - 1 - i];
    const wrong = q.correct === 0 ? 1 : 0;
    const p = await call('POST', `/api/live/${code}/poll/start`, { slide: at, correct: q.correct, seconds: 60 });
    await push({ slide: at, orders, st: { poll: { round: 1, open: true, endsAt: p.endsAt } } });
    assert.ok(await waitFor("document.querySelector('.poll-card.on')", 10000));
    await evaluate("bad.push({ re: 'poll/answer', n: 1 })");
    await tap(`.answer-option[data-value="${wrong}"]`);
    assert.ok(await waitFor("/Ответ не дошёл/.test(document.querySelector('.poll-card').innerText) && !document.querySelector('.answer-option.mine')"), 'сорвалось: вариант не отмечен, сказано нажать ещё раз');
    await evaluate("bad.push({ re: 'poll/answer', n: 1, wait: 1500 })");
    await tap(`.answer-option[data-value="${wrong}"]`);
    assert.ok(await waitFor("document.querySelector('.answer-option.mine') && /Отправляем/.test(document.querySelector('.poll-card').innerText)", 1200), 'нажатие видно сразу');
    assert.ok(await waitFor("/Ответ принят/.test(document.querySelector('.poll-card').innerText)"));
    
    await push({ slide: at, orders, st: { answer: q.correct, poll: { round: 1, open: false, shown: true } }, ans: { correct: q.correct, explain: q.explain } });
    assert.ok(await waitFor("document.querySelector('.quiz-after .fb-text')", 10000), 'разбор');
    assert.match(await evaluate("document.querySelector('.quiz-after .fb-text').textContent"), /^Не совсем/, 'ответил неверно: «Верно» не пишем');
    const html = await evaluate(`[mlLetter(${at}, ${wrong}), mlLetter(${at}, ${q.correct})].join()`);
    assert.equal(html, [letter(wrong), letter(q.correct)].join(), 'буквы «Моих ответов» те же, что на слайде');
    assert.equal(await evaluate(`[...document.querySelectorAll('.answer-option')].find((b) => b.dataset.value === '${wrong}').innerText.trim()[0]`), letter(wrong), 'и на самом слайде эта буква');
    await evaluate(`bad.push({ re: '/api/live/${code}(\\\\?|$)', n: 3 })`);
    assert.ok(await waitFor("/Нет связи/.test(document.querySelector('.att-chip.lost')?.innerText || '')", 9000), 'обрыв: видно в плашке');
    assert.ok(await waitFor("!document.querySelector('.att-chip.lost')", 12000), 'связь вернулась');
    assert.deepEqual(errors(), []);
  } finally { await back(); await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await wide(); }
});

ui('батл у ученика: ответ не дошёл — вариант снова можно выбрать, после вопроса видно, верно ли ответил', async () => {
  const { code } = await badRoom('UI батл ученик');
  const L = `/api/live/${code}`;
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: BAD });
  try {
    await open(`/js/14/?live=${code}`, { teacher: false });
    assert.ok(await waitFor("document.querySelector('.att-chip.on')", 9000));
    let v = await call('POST', L + '/battle', { action: 'start' });
    const tell = () => call('PUT', L, { state: { seq: Date.now() + 1000, mode: 'live', slide: 0, st: {}, cb: { id: v.id, phase: v.phase, n: v.n } } });
    await tell();
    assert.ok(await waitFor("!document.getElementById('cbOverlay').hidden && document.querySelectorAll('.cb-opt').length >= 2"), 'вопрос');
    const multi = v.item.type === 'multi', answer = async () => { await tap('.cb-opt'); if (multi) await tap('[data-cb="send"]'); };
    await evaluate("bad.push({ re: 'battle/answer', n: 1 })");
    await answer();
    assert.ok(await waitFor("!document.querySelector('.cb-opt.on') && !document.querySelector('.cb-opt[disabled]') && !/Ответ принят/.test(document.getElementById('cbNote').textContent)"), 'не дошёл: выбор снят, кнопки работают');
    await answer();
    assert.ok(await waitFor("/Ответ принят/.test(document.getElementById('cbNote').textContent)"));
    v = await call('POST', L + '/battle', { action: 'next', n: v.n, phase: v.phase });
    await tell();
    assert.ok(await waitFor("/^(Верно!|Не совсем) · верно у \\d+%/.test(document.getElementById('cbInfo').textContent)", 10000), 'свой итог: ' + await evaluate("document.getElementById('cbInfo').textContent"));
    assert.deepEqual(errors(), []);
  } finally { await call('POST', L + '/battle', { action: 'stop' }); await back(); await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await wide(); }
});

ui('урок не догрузился — «Урок не загрузился» и «Обновить страницу»; окно вопроса слушается клавиш', async () => {
  const { code } = await badRoom('UI клавиши ученик');
  try {
    await cdp('Network.setBlockedURLs', { urls: ['*/api/slides/*'] });
    await open(`/js/14/?live=${code}`, { teacher: false });
    assert.ok(await waitFor("/Урок не загрузился/.test(document.body.innerText) && [...document.querySelectorAll('a')].some((a) => a.textContent === 'Обновить страницу')"), 'обрыв: не «нужна ссылка»');
    await cdp('Network.setBlockedURLs', { urls: [] });
    await open(`/js/14/?live=${code}`, { teacher: false });
    assert.ok(await waitFor("document.querySelector('.att-chip.on [data-a=q]')", 9000));
    await sleep(1500); await evaluate('window.mlTour?.close()');
    await tap('.att-chip [data-a=q]');
    assert.ok(await waitFor("document.querySelector('.att-ov .att-card')?.contains(document.activeElement)"), 'курсор в окне');
    await press('Escape', 'Escape', 27);
    assert.ok(await waitFor("!document.querySelector('.att-ov')"), 'Esc закрывает');
    await evaluate("document.querySelector('.att-chip [data-a=q]').focus()");
    await press('Tab', 'Tab', 9);
    assert.equal(await evaluate("document.activeElement === document.querySelector('.att-chip [data-a=q]')"), false, 'Tab ходит по кнопкам и во время трансляции');
  } finally { await cdp('Network.setBlockedURLs', { urls: [] }); await back(); await wide(); }
});

ui('преподаватель, плохая связь: слайд доходит после обрыва, двойное «Показать ответ» — один шаг, «Закончить урок» без связи не говорит «закончен»', async () => {
  const { code } = await badRoom('UI связь учитель');
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: BAD });
  try {
    await open(`/js/14/?live=${code}`);
    assert.ok(await waitFor("typeof liveMode !== 'undefined' && liveMode === 'live'", 10000), 'урок идёт');
    await sleep(800);
    await evaluate("bad.push({ re: '/api/live/' }); go(5)");
    await sleep(700);
    await evaluate('bad.length = 0');
    let at = 0;
    for (let i = 0; i < 30 && at !== 5; i++) { await sleep(200); at = (await call('GET', `/api/live/${code}`)).state.slide; }
    assert.equal(at, 5, 'слайд, который листнули без связи, дошёл сам');
    // 27.12: обрыв дольше одного повтора виден учителю; вход истёк посреди пары — урок не отпускается, после входа слайд уходит сам
    const said = "document.querySelector('#linkHint')?.innerText || ''";
    await evaluate("bad.push({ re: '/api/live/' }); go(3)");
    assert.ok(await waitFor(`/Нет связи/.test(${said})`, 9000), 'сказано, что слайд мог не дойти');
    await evaluate('bad.length = 0');
    assert.ok(await waitFor("!document.querySelector('#linkHint')", 9000), 'связь вернулась — плашки нет');
    await cdp('Network.clearBrowserCookies');
    await evaluate('go(4)');
    assert.ok(await waitFor(`/Вход истёк/.test(${said})`, 9000), 'сказано, что вход истёк');
    assert.ok(await evaluate("!!liveRoom && liveMode === 'live'"), 'урок не отпущен');
    { const [n, v] = cookie.split('='); await cdp('Network.setCookie', { name: n, value: v, url: base }); }
    assert.ok(await waitFor("!document.querySelector('#linkHint')", 9000), 'вошли — урок продолжается');
    assert.equal((await call('GET', `/api/live/${code}`)).state.slide, 4, 'слайд дошёл сам');
    await evaluate("cbFetch('POST', '', { action: 'start' }).then(cbSet)");
    assert.ok(await waitFor("document.querySelector('#cbActs [data-cb=next]')"), 'батл идёт');
    assert.ok(await evaluate("(() => { const c = document.querySelector('.cb-code'); return c.hidden || getComputedStyle(c).color !== 'rgb(236, 234, 248)' || !document.body.classList.contains('light'); })()"), 'код на светлой теме не сливается с фоном');
    await evaluate("(() => { const b = document.querySelector('#cbActs [data-cb=next]'); b.click(); b.click(); })()");
    await sleep(1500);
    assert.match(await evaluate("document.querySelector('#cbCount').innerText"), /вопрос 1 из/i, 'двойное нажатие не перескочило к следующему вопросу');
    await evaluate("cbFetch('POST', '', { action: 'stop' })");
    await evaluate("bad.push({ re: '/stop' }); liveStopAll()");
    await sleep(500);
    assert.equal(await evaluate('liveMode'), 'live', 'без связи урок не закончен — и учитель это видит');
    assert.equal((await call('GET', `/api/live/${code}`)).mode, 'live');
    await evaluate('bad.length = 0; liveStopAll()');
    assert.ok(await waitFor("liveMode === 'closed'"), 'связь есть — закончен');
    assert.deepEqual(errors(), []);
  } finally { await back(); await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); }
});

ui('тест урока с телефона 320: «Пропустить» во время отправки не портит ответы, двойное «Пройти ещё раз» — одна попытка, ничего не шире экрана', async () => {
  const { code } = await badRoom('UI связь тест');
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: BAD });
  const fits = () => evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth');
  try {
    await phone(320);
    await open(`/quiz/?lesson=js/14&g=${code}`, { teacher: false });
    assert.ok(await waitFor("document.querySelector('.qz-opt')"));
    assert.equal(await fits(), true, 'первый вопрос на 320: имя и «Не вы?» помещаются');
    await evaluate("bad.push({ re: 'lesson/answer', n: 1, wait: 1200 }); document.querySelectorAll('.qz-opt')[1].click(); document.querySelector('#answer').click(); [...document.querySelectorAll('.qz-nav button')].find((b) => /Пропустить/.test(b.textContent)).click()");
    await evaluate("document.querySelectorAll('.qz-opt')[0].click()");
    await sleep(1800);
    assert.match(await evaluate("document.querySelector('.qz-num').innerText"), /вопрос 2/i, 'остался на втором вопросе');
    assert.deepEqual(JSON.parse(await evaluate("JSON.stringify([document.querySelectorAll('.qz-dot.done').length, document.querySelectorAll('.qz-opt.on').length])")), [1, 1], 'первый ответ отмечен, выбор на втором цел');
    // 02.01: Ctrl+C копирует, а не выбирает C; русская раскладка выбирает; неотправленная отметка остаётся при переходе
    const qzKey = (key, more = '') => evaluate(`document.querySelector('.qz-opt').dispatchEvent(new KeyboardEvent('keydown', { key: '${key}', bubbles: true${more} })); [...document.querySelectorAll('.qz-opt')].findIndex((b) => b.classList.contains('on'))`);
    assert.deepEqual([await qzKey('b', ', ctrlKey: true'), await qzKey('и')], [0, 1]);
    await evaluate("document.querySelectorAll('.qz-dot')[2].click(); document.querySelectorAll('.qz-dot')[1].click()");
    assert.equal(await evaluate("[...document.querySelectorAll('.qz-opt')].findIndex((b) => b.classList.contains('on'))"), 1, 'отметка на месте');
    const n = await evaluate("document.querySelectorAll('.qz-dot:not(.fin)').length");
    for (let i = 0; i < n; i++) { await evaluate(`document.querySelectorAll('.qz-dot')[${i}].click()`); assert.equal(await fits(), true, `вопрос ${i + 1} на 320 — без прокрутки вбок`); }
    await evaluate("document.querySelector('.qz-dot.fin').click()");
    assert.equal(await fits(), true, 'последний экран на 320');
    await evaluate("document.querySelector('#finish').click()");
    await waitFor("document.querySelector('.overlay [data-r=\"1\"]')");
    await evaluate("document.querySelector('.overlay [data-r=\"1\"]').click()");
    assert.ok(await waitFor("document.querySelector('[data-retake]')"), 'разбор');
    assert.equal(await fits(), true, 'разбор на 320');
    await evaluate("sent.length = 0; (() => { const b = document.querySelector('[data-retake]'); b.click(); b.click(); })()");
    await sleep(800);
    assert.equal(await evaluate("sent.filter((u) => /retake/.test(u)).length"), 1, 'одна новая попытка');
    assert.deepEqual(errors(), []);
  } finally { await back(); await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await wide(); }
});

ui('итоговый тест: связь пропала на «Завершить» — кнопка снова нажимается; панель на 320 помещается', async () => {
  const { g } = await badRoom('UI связь итоговый');
  await call('POST', '/api/teacher/sessions', { groupId: g.id, block: 't3' });
  const { code } = await (await (await import('../../server/db.js')).getDb()).get('SELECT code FROM exam_sessions WHERE group_id = ?', [g.id]);
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: BAD });
  try {
    await phone(320);
    await open(`/exam/?code=${code}`, { teacher: false });
    for (const b of ['#goR', '#start', '#finishBtn']) { assert.ok(await waitFor(`document.querySelector('${b}')`), b); if (b !== '#finishBtn') await evaluate(`document.querySelector('${b}').click()`); }
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'панель на 320 — без прокрутки вбок');
    // 27.12: запрос завис (телефон сменил сеть) — раньше ответы больше не сохранялись до конца теста, «Завершить» висело
    await evaluate(`(() => { const real = window.fetch; window.__hung = 0; window.fetch = (u, o = {}) => /exam\\/answers/.test(u) && !window.__hung
      ? (window.__hung++, new Promise((ok, no) => o.signal?.addEventListener('abort', () => no(o.signal.reason)))) : real(u, o);
      const o = document.querySelector('.options input, .options button, .options label'); if (o) o.click(); else { const t = document.querySelector('textarea, .q-body input'); t.value = 'x'; t.dispatchEvent(new Event('input', { bubbles: true })); } })()`);
    assert.ok(await waitFor('window.__hung'), 'сохранение зависло');
    assert.ok(await waitFor("/^сохранено/.test(document.querySelector('#saveState').innerText.trim())", 25000), 'ответ сохранился со второй попытки');
    assert.ok(await evaluate("document.querySelector('#saveState').getBoundingClientRect().height > 0"), 'на телефоне видно, что ответ сохранён');
    await evaluate("bad.push({ re: 'exam/' }); document.querySelector('#finishBtn').click()");
    await waitFor("document.querySelector('.overlay [data-r=\"1\"]')");
    await evaluate("document.querySelector('.overlay [data-r=\"1\"]').click()");
    await sleep(500);
    assert.ok(await waitFor("!document.querySelector('#finishBtn').disabled", 25000), 'связи нет — «Завершить» снова доступна');
    await evaluate("bad.length = 0; document.querySelector('#finishBtn').click()");
    await waitFor("document.querySelector('.overlay [data-r=\"1\"]')");
    await evaluate("document.querySelector('.overlay [data-r=\"1\"]').click()");
    assert.ok(await waitFor("/завершён/.test(document.body.innerText)"), 'тест сдан');
    assert.deepEqual(errors(), []);
  } finally { await back(); await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await wide(); }
});

// 02.01 (проход учеником): ссылка в своей же странице уводила окно результата на «Загружаю тест…», на телефоне нечем было перейти дальше,
// а тест, открытый на втором телефоне, на первом молча терял ответы
ui('итоговый тест с телефона: ссылки в окне результата, «Готово», «Вернуться позже», окно «Завершить» держит Tab, второй телефон назван', async () => {
  const exam = await import('../../server/services/exam.js');
  const s = await call('POST', '/api/teacher/sessions', { title: 'Вёрстка с телефона', durationMin: 60, block: 'html' });
  const who = { code: s.code, lastName: 'Итогова', firstName: 'Нуриза', confirm: true, manual: true }, a = await exam.join({ ...who, device: 'ui-e1' });
  const items = (await exam.startAttempt(a.token)).items, at = (f) => items.findIndex(f);
  const go = async (i) => { await waitFor('!/сохраняем/.test(document.querySelector("#saveState")?.textContent || "")'); await evaluate(`localStorage.setItem('mlp_cur_${a.token}', '${i}')`); await open('/exam/test', { teacher: false }); assert.ok(await waitFor('document.querySelector("#timer")')); };
  const n = () => evaluate('Number(document.querySelector("#qHost .eyebrow").textContent.match(/\\d+/)[0])');
  let entry = '{}';
  try {
    await phone(390);
    await open('/exam/', { teacher: false });
    entry = await evaluate('JSON.stringify({ ...localStorage })'); // вход ученика: нужен тестам ниже
    await evaluate('localStorage.clear()');
    // неверный код и сразу новый: набор идёт с первой клетки
    await evaluate("(() => { const b = [...document.querySelectorAll('#otp input')]; b.forEach((x) => { x.value = '0'; }); b[5].focus(); b[5].dispatchEvent(new Event('input', { bubbles: true })); })()");
    assert.ok(await waitFor('document.querySelector("#err1").textContent && document.activeElement === document.querySelector("#otp input")'), 'курсор в первой клетке');
    await evaluate(`localStorage.setItem('mlp_token', '${a.token}')`);
    const text = at((q) => q.type === 'text');
    await go(text);
    await tap('[data-done]');
    assert.equal(await n(), text + 2, '«Готово» у вопроса с вводом ответа');
    await tap('#flagBtn');
    assert.equal(await n(), text + 3, '«Вернуться позже» ведёт дальше');
    await go(at((q) => q.type === 'order'));
    const top = 'document.querySelector("#orderOk").getBoundingClientRect().top - document.querySelector("#qHost").getBoundingClientRect().top', was = await evaluate(top);
    await tap('[data-down]');
    assert.equal(await evaluate(top), was, 'после перестановки кнопка на месте');
    await go(at((q) => q.mode === 'html'));
    assert.equal(await evaluate('document.querySelector(".switch[aria-pressed=true]").textContent'), '390px', 'на телефоне результат в ширине телефона');
    await evaluate(`(() => { const t = document.querySelector('#editorHost textarea'); t.value = '<!doctype html><a href="index.html">Главная</a>'; t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
    assert.ok(await waitFor('document.querySelector("#preview").srcdoc.startsWith(\'<!doctype html><base href="about:srcdoc">\')'), 'ссылки остаются в окне результата, а страница в обычном режиме');
    // Tab не уходит под окно
    await evaluate('document.querySelector("#finishBtn").click()');
    await waitFor('document.querySelector(".overlay [data-r]")');
    const tab = (shift) => evaluate(`(() => { const e = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: ${shift}, bubbles: true, cancelable: true }); document.activeElement.dispatchEvent(e); return e.defaultPrevented && !!document.activeElement.closest('.overlay'); })()`);
    await evaluate('[...document.querySelectorAll(".overlay button")].at(-1).focus()');
    assert.ok(await tab(false), 'с последней кнопки на первую');
    assert.ok(await tab(true), 'и обратно');
    await evaluate('document.querySelector(".overlay [data-r=\\"0\\"]").click()');
    // учитель разрешил второй телефон
    await go(at((q) => q.type === 'single'));
    const row = await (await (await import('../../server/db.js')).getDb()).get('SELECT id FROM exam_attempts WHERE token = ?', [a.token]);
    await call('POST', `/api/teacher/exam-attempts/${row.id}/allow-relogin`, {});
    await exam.join({ ...who, device: 'ui-e2' });
    await tap('.option');
    assert.ok(await waitFor('/Тест открыт на другом устройстве/.test(document.body.innerText)'), 'сказано словами');
    assert.deepEqual(errors(), []);
  } finally { await evaluate(`localStorage.clear(); Object.assign(localStorage, ${entry})`); await wide(); }
});

// 02.01 (третья волна): старая вкладка или «назад» молча стирали ответы, данные позже; ссылка теста открывала чужой тест без вопроса
ui('итоговый тест: две вкладки и «назад» не стирают ответы и не считают работу уходом; на входе имя и «Не вы?»; сменился ученик, и тест закрывается', async () => {
  const exam = await import('../../server/services/exam.js'), db = await (await import('../../server/db.js')).getDb();
  const s = await call('POST', '/api/teacher/sessions', { title: 'Две вкладки', durationMin: 60, block: 'html' });
  const a = await exam.join({ code: s.code, lastName: 'Вкладкина', firstName: 'Нуриза', confirm: true, manual: true, device: 'ui-tabs' });
  const q = (await exam.startAttempt(a.token)).items.map((x, i) => (x.type === 'single' ? { id: x.id, i } : null)).filter(Boolean);
  const row = () => db.get('SELECT * FROM exam_attempts WHERE token = ?', [a.token]);
  const saved = async (ids, why) => { let now; for (let i = 0; i < 40; i++) { now = Object.keys(JSON.parse((await row()).answers)); if (ids.every((x) => now.includes(x.id))) return; await sleep(200); } assert.fail(`${why}: сохранено ${now}, ждали ${ids.map((x) => x.id)}`); };
  // pick(w, вопрос): ответить в странице w (сама страница или «вторая вкладка» в рамке: память браузера у них общая)
  const pick = (w, x) => evaluate(`(() => { const d = ${w}; d.querySelector('.qtile[data-i="${x.i}"]').click(); d.querySelector('.option').click(); })()`);
  const two = 'document.querySelector("#two").contentDocument';
  let was = '{}';
  try {
    await open('/exam/', { teacher: false });
    was = await evaluate('JSON.stringify({ ...localStorage })'); // вход ученика: нужен тестам ниже
    await evaluate(`localStorage.clear(); localStorage.setItem('mlp_token', '${a.token}')`);
    await open('/exam/test', { teacher: false });
    assert.ok(await waitFor('document.querySelector("#timer")'));
    await pick('document', q[0]); await saved([q[0]], 'первый');
    await evaluate(`document.body.insertAdjacentHTML('beforeend', '<iframe id="two" src="/exam/test"></iframe>')`);
    assert.ok(await waitFor(`${two}?.querySelector("#timer")`), 'вторая вкладка');
    await pick(two, q[1]); await pick(two, q[2]); await saved(q.slice(0, 3), 'вторая вкладка');
    await pick('document', q[3]); await saved(q.slice(0, 4), 'старая вкладка ничего не стёрла');
    await evaluate("document.body.dataset.old = 1; document.dispatchEvent(new Event('visibilitychange'))");
    assert.ok(await waitFor('!document.body.dataset.old && /ОТВЕЧЕНО 4 /.test(document.querySelector("#answeredLbl")?.textContent || "")'), 'к вкладке вернулись: она открылась заново, с новыми ответами');
    // вышел в кабинет, вернулся по ссылке, ответил, потом «назад» к прежней странице теста
    await open('/me/', { teacher: false });
    await open('/exam/', { teacher: false });
    assert.ok(await waitFor('/Вкладкина Нуриза/.test(document.querySelector("#roster .session-chip")?.innerText || "") && document.querySelector("#notMe")'), 'имя и «Не вы?»');
    await tap('#goR');
    assert.ok(await waitFor('document.querySelector("#timer")'), 'тот же тест продолжается');
    await pick('document', q[4]); await saved(q.slice(0, 5), 'после возврата');
    await evaluate('document.body.dataset.late = 1; history.go(-3)');
    assert.ok(await waitFor('!document.body.dataset.late && /ОТВЕЧЕНО 5 /.test(document.querySelector("#answeredLbl")?.textContent || "")'), '«назад» показывает новые ответы');
    await pick('document', q[5]); await saved(q.slice(0, 6), 'после «назад»');
    const r = await row(), last = JSON.parse(r.events).filter((x) => /^(away|leave|back)$/.test(x.type)).at(-1);
    assert.equal(last.type, 'back', 'ученик в тесте, уход закрыт'); assert.ok(r.blur_ms < 10_000, 'работа не записана уходом: ' + r.blur_ms);
    // в соседней вкладке вышли
    await evaluate("document.body.insertAdjacentHTML('beforeend', '<iframe id=\"two\"></iframe>'); document.querySelector('#two').contentWindow.localStorage.removeItem('mlp_token')");
    assert.ok(await waitFor(`location.pathname === '/exam/' && location.search === '?code=${s.code}' && !document.querySelector('#step2').classList.contains('hidden')`), 'тест закрылся, страница спрашивает, кто проходит');
    // сел другой: «Не вы?» чужой тест не открывает
    await evaluate(`localStorage.setItem('mlp_token', '${a.token}')`);
    await open(`/exam/?code=${s.code}`, { teacher: false });
    assert.ok(await waitFor('document.querySelector("#notMe")'));
    await tap('#notMe');
    assert.ok(await waitFor('document.querySelector("#manualBox").getBoundingClientRect().height > 0 && !localStorage.getItem("mlp_token")'), 'вход заново');
    assert.deepEqual(errors(), []);
  } finally { await evaluate(`localStorage.clear(); Object.assign(localStorage, ${was})`); }
});

ui('автопроверка практики на трансляции: ученик нажимает «Проверить работу», выбирает файл — шаги ✓ и попытка записана', async () => {
  // преподаватель переключил на слайд практики урока; ученика на этом устройстве урок узнаёт сам
  const { lessonPlan } = await import('../../server/services/pace.js');
  const slide = lessonPlan('js/14').slides.find((s) => s.part === 'Практика урока').i;
  await open('/exam/', { teacher: false });
  const link = await call('POST', `/api/teacher/students/${seed.g.students[0].id}/report-link`, {});
  await call('POST', `/api/me/${link.token}/device`, { device: await evaluate("localStorage.getItem('mlp_device') || (localStorage.setItem('mlp_device', 'ui-pcheck'), 'ui-pcheck')") });
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  await call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now() + 5, mode: 'live', slide, st: {} } });
  assert.ok(await waitFor("document.querySelector('[data-action=pcheck]')", 10000), 'кнопка «Проверить работу» на слайде практики');
  // «↓ ZIP» на слайде практики нажимается (скачивание не начинаем — только проверяем, что нажатие дошло до ссылки)
  await evaluate("window.__zip = '', document.addEventListener('click', (e) => { const a = e.target.closest('a[download]'); if (a) { window.__zip = a.getAttribute('href'); e.preventDefault(); } }, true)");
  await sleep(500); // слайд встаёт на место
  await tap('.task-links a[download]'); // 26.11: ссылка на задание в карточке задания, рядом с шагами
  assert.match(await evaluate('window.__zip'), /materials\/joint\.zip/, 'ссылка ZIP нажимается у ученика на трансляции');
  await tap('[data-action=pcheck]'); // настоящее нажатие: слайд на трансляции закрыт для нажатий, кнопка — нет
  assert.ok(await waitFor("document.querySelector('.pc-files')"), 'окно проверки открылось');
  const file = path.join(TMP, 'script.js');
  fs.writeFileSync(file, fs.readFileSync(path.join(ROOT, 'course', 'js', '14', 'teacher', 'joint-solution.js')));
  const { result } = await cdp('Runtime.evaluate', { expression: "document.querySelector('.pc-files')" });
  await cdp('DOM.setFileInputFiles', { files: [file], objectId: result.objectId });
  assert.ok(await waitFor("/шагов сделано/.test(document.querySelector('.pc-out').innerText)", 15000), 'результат проверки');
  const text = await evaluate("document.querySelector('.pc-out').innerText");
  const m = text.match(/(\d+) из (\d+)/);
  assert.ok(m && m[1] === m[2], 'эталон — все шаги: ' + text.slice(0, 200));
  assert.ok(!/не записана/.test(text), 'попытка записана за учеником');
  const v = await call('GET', `/api/live/${seed.code}/practice`);
  assert.equal(v.parts.joint.complete, 1, 'преподаватель видит: все шаги — 1');
  assert.deepEqual(errors(), []);
});

ui('ссылку открыли, а урок закончился сам больше часа назад — не «Эфир», а «Начать трансляцию»; голосования нет', async () => {
  // последний тест: та же ссылка группы, занятие «закончилось само» два часа назад
  const room = { code: seed.code };
  const { getDb } = await import('../../server/db.js');
  const db = await getDb();
  const old = Date.now() - 2 * 3600_000;
  await db.run("UPDATE class_meetings SET started_at = ?, last_teacher_at = ?, ended_at = ?, end_reason = 'idle' WHERE room_code = ?", [old - 3600_000, old, old, room.code]);
  await open(`/js/14/?live=${room.code}#2`);
  // пульт сверился с сервером: урок не идёт — «Трансляция» (начать), а не «Эфир»
  assert.ok(await waitFor("/^Урок группы/.test(document.querySelector('#liveBtn').textContent)", 10000), 'в меню «Урок группы», а не «Урок идёт»: урок не идёт');
  assert.ok(!/Урок идёт/.test(await evaluate("document.querySelector('#liveBtn').textContent")), 'не «Урок идёт»');
  assert.equal(await evaluate("!!document.querySelector('[data-action=\"poll-start\"]')"), false, 'кнопки голосования нет');
  assert.deepEqual(errors(), []);
});

ui('преподаватель: презентация → «Трансляция» → группа → «Начать трансляцию» → слайд-вопрос — голосование идёт', async () => {
  await open('/js/14/#2');
  await evaluate("sessionStorage.clear(), location.reload()"); // вкладка без запомненной трансляции
  await sleep(1500);
  assert.ok(await waitFor("/^Урок группы$/.test(document.querySelector('#liveBtn .mi-t').textContent)", 8000), 'урок не идёт: в меню «Урок группы»');
  await evaluate("document.querySelector('#liveBtn').click()"); // меню вверху появляется при наведении — кнопку нажимаем напрямую
  const pick = await waitFor("document.querySelector('[data-group]')", 8000);
  assert.ok(pick, 'выбор группы');
  await tap(`[data-group="${seed.g.id}"]`);
  assert.ok(await waitFor(`location.search.includes('live=${seed.code}')`, 8000), 'перешли на ссылку группы');
  // урок на сервере не идёт (прошлый тест закрыл его) — «Начать трансляцию»
  assert.ok(await waitFor("document.querySelector('#liveGo')", 10000), '«Начать трансляцию»');
  await tap('#liveGo');
  assert.ok(await waitFor("document.querySelector('[data-action=\"poll-start\"]')", 8000), 'на слайде-вопросе — «Начать»');
  await tap('[data-action="poll-start"]');
  let on = { open: false };
  for (let i = 0; i < 40 && !on.open; i++) { await sleep(250); on = await call('GET', `/api/live/${seed.code}/poll?slide=1&peek=1`).catch(() => ({ open: false })); }
  assert.equal(on.open, true, 'голосование на слайде-вопросе началось по кнопке');
  assert.deepEqual(errors(), []);
});

ui('трансляция открыта во второй вкладке — первая перестаёт вести («Вести отсюда» возвращает)', async () => {
  await open(`/js/14/?live=${seed.code}#1`);
  assert.ok(await waitFor("/^Урок идёт/.test(document.querySelector('#liveBtn').textContent)", 10000), 'вкладка ведёт урок: в меню «Урок идёт»');
  // другая вкладка той же трансляции объявила себя ведущей
  await evaluate(`new BroadcastChannel('ml-live-owner').postMessage({ type: 'own', room: '${seed.code}', tab: 'other-tab' })`);
  assert.ok(await waitFor("document.querySelector('#liveTaken')", 5000), 'плашка «ведётся в другой вкладке»');
  const before = (await call('GET', `/api/live/${seed.code}`)).state.slide;
  await evaluate("closeOverlays(), window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))"); // открытое окно трансляции перехватывает клавиши
  await sleep(2500);
  assert.equal((await call('GET', `/api/live/${seed.code}`)).state.slide, before, 'неведущая вкладка ученикам слайды не шлёт');
  await tap('#liveTaken button');
  assert.ok(await waitFor("!document.querySelector('#liveTaken')", 5000), '«Вести отсюда» — плашка ушла');
  await sleep(2500);
  assert.notEqual((await call('GET', `/api/live/${seed.code}`)).state.slide, before, 'снова ведёт — слайд ушёл ученикам');
  assert.deepEqual(errors(), []);
});

ui('ушли со слайда-вопроса — голосование с ответами закрывается само', async () => {
  const { lessonPlan } = await import('../../server/services/pace.js');
  const q = lessonPlan('js/14').slides.filter((s) => s.type === 'quiz').map((s) => s.i).find((i) => i > 1);
  if (q === undefined) return;
  await open(`/js/14/?live=${seed.code}#${q + 1}`);
  assert.ok(await waitFor("document.querySelector('[data-action=\"poll-start\"]')", 8000));
  await tap('[data-action="poll-start"]');
  let on = { open: false };
  for (let i = 0; i < 40 && !on.open; i++) { await sleep(250); on = await call('GET', `/api/live/${seed.code}/poll?slide=${q}&peek=1`).catch(() => ({ open: false })); }
  assert.equal(on.open, true, 'голосование началось');
  await call('POST', `/api/live/${seed.code}/beat`, { device: 'leave-d', pin: seed.pin, visible: true });
  assert.equal((await call('POST', `/api/live/${seed.code}/poll/answer`, { device: 'leave-d', slide: q, choice: 0 })).ok, true);
  await sleep(2000); // пульт узнал, что ответ есть (статус раз в 1,5 с)
  await evaluate("closeOverlays(), window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight' }))");
  let closed = false;
  for (let i = 0; i < 30 && !closed; i++) { await sleep(250); closed = (await call('GET', `/api/live/${seed.code}/poll?slide=${q}`)).closed === true; }
  assert.ok(closed, 'голосование закрыто, когда преподаватель ушёл со слайда');
  assert.deepEqual(errors(), []);
});

// 14.11: во время трансляции (ученик следует за слайдами) нельзя было напечатать фамилию и имя — презентация глотала клавиши
ui('ученик во время трансляции печатает фамилию и имя (группа без списка) — клавиши доходят до поля', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI без списка', students: '', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  await evaluate('localStorage.clear()');
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor('document.querySelector("#attName") && document.body.classList.contains("live-follow")'), 'окно «фамилия и имя» на идущей трансляции');
  await tap('#attName');
  for (const ch of 'Ахмедова Айжан') {
    await cdp('Input.dispatchKeyEvent', { type: 'keyDown', text: ch, key: ch, unmodifiedText: ch });
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: ch });
  }
  assert.equal(await evaluate('document.querySelector("#attName").value'), 'Ахмедова Айжан', 'буквы напечатались');
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  assert.ok(await waitFor('!document.querySelector("#attName")'), 'Enter отправил имя');
  const att = await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`);
  assert.ok(await waitFor('document.querySelector(".att-chip")'), 'плашка ученика');
  const list = JSON.stringify(await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`)) + JSON.stringify(att);
  assert.ok(list.includes('Ахмедова Айжан'), 'ученик отметился на занятии');
});

// 14.11: ученик в классе с VPN (адрес «не из класса») — «Где вы на уроке?» → «Я в классе» → местоположение телефона → «в классе»
ui('ученик не в сети класса: «Я в классе» подтверждает местоположением — и он «в классе»', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI местоположение', students: '', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '77.88.1.10' }); // ноутбук — в другой сети, чем браузер теста
  const CLASS = { lat: 42.8746, lon: 74.5698 };
  await call('POST', `/api/live/${room.code}/place`, { ...CLASS, acc: 25 });
  // браузер теста ходит с 127.0.0.1 — прошлые тесты научили платформу считать его сетью класса; здесь он «чужая сеть» (как VPN)
  for (const n of (await call('GET', '/api/teacher/settings/networks')).filter((x) => x.net !== '77.88.1.10')) await call('PUT', '/api/teacher/settings/networks', { net: n.net, status: 'no' });
  await cdp('Browser.grantPermissions', { permissions: ['geolocation'], origin: base });
  await cdp('Emulation.setGeolocationOverride', { latitude: CLASS.lat + 50 / 111_000, longitude: CLASS.lon, accuracy: 30 });
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  await evaluate('localStorage.clear()');
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor('document.querySelector("#attName")'), 'фамилия и имя');
  await evaluate('document.querySelector("#attName").value = "Касымова Айпери"');
  await tap('#attOk');
  assert.ok(await waitFor('document.querySelector("#attGeo")', 10000), 'окно «Где вы на уроке?»: ' + await evaluate('(document.querySelector(".att-chip")?.textContent || "нет плашки") + " | " + (document.querySelector(".att-card")?.textContent || "нет окна")'));
  await tap('#attGeo');
  assert.ok(await waitFor('!document.querySelector("#attGeo") && /в классе/.test(document.querySelector(".att-chip")?.textContent || "")', 10000),
    'после подтверждения — «Вы на уроке · в классе»: ' + await evaluate('(document.querySelector("#attErr")?.textContent || "") + " | " + (document.querySelector(".att-chip")?.textContent || "")'));
  const list = await call('GET', `/api/teacher/lessons/js/14/attendance?group=${g.id}`);
  const st = list[0].students.find((s) => s.name === 'Касымова Айпери');
  assert.equal(st.place, 'class'); assert.equal(st.way, 'geo');
  await cdp('Emulation.clearGeolocationOverride');
});

// 14.11: со второго экрана пропала функция присутствия (attTick) — экран падал на каждом слайде, голосование и практика не обновлялись
ui('второй экран: слайд из презентации — без ошибок JavaScript, присутствие и вопросы учеников', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI второй экран', students: '', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } }, { 'x-real-ip': '77.88.1.10' });
  await call('POST', `/api/live/${room.code}/beat`, { device: 'p1', name: 'Асанова Алина', visible: true }, { 'x-real-ip': '77.88.1.10' });
  await call('POST', `/api/live/${room.code}/question`, { device: 'p1', name: 'Асанова Алина', text: 'Можно ещё раз про export?' }, { 'x-real-ip': '77.88.1.10' });
  await open('/teacher/presenter.html');
  await evaluate(`new BroadcastChannel('ml-presenter').postMessage({ type: 'slide', i: 2, n: 30, step: 0, steps: 0, code: ${JSON.stringify(room.code)}, lesson: 'JavaScript #14', title: 'Слайд', kind: 'text', notes: 'заметка' })`);
  assert.ok(await waitFor('/Присутствие/.test(document.getElementById("att")?.textContent || "")'), 'присутствие на втором экране');
  assert.ok(await waitFor('/Асанова Алина/.test(document.getElementById("qs")?.textContent || "")'), 'вопрос ученика на втором экране');
  assert.deepEqual(errors(), [], 'второй экран без ошибок JavaScript');
  await tap('[data-qs="now"]');
  // 26.12: нажатие уходит запросом со страницы — ждём его, а не спрашиваем сервер сразу (тест изредка падал: 'wait' вместо 'now')
  let mine = null;
  for (let i = 0; i < 25 && mine?.status !== 'now'; i++) { if (i) await sleep(200); mine = await call('POST', `/api/live/${room.code}/question/mine`, { device: 'p1', name: 'Асанова Алина' }, { 'x-real-ip': '77.88.1.10' }); }
  assert.equal(mine.status, 'now', '«Слушаю» со второго экрана дошло до ученика');
});

ui('вопрос ученика: «✋ Вопрос» → очередь на презентации → «Слушаю» → у ученика «говорите»', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI вопросы', students: '', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  // ученик
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  await evaluate('localStorage.clear()');
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor('document.querySelector("#attName")'));
  await evaluate('document.querySelector("#attName").value = "Беков Тимур"');
  await tap('#attOk');
  assert.ok(await waitFor('document.querySelector(".att-chip [data-a=q]")', 10000), 'кнопка «✋ Вопрос» на плашке');
  await tap('.att-chip [data-a=q]');
  assert.ok(await waitFor('document.querySelector("#attQText")'));
  await evaluate('document.querySelector("#attQText").value = "Не понял default"');
  await tap('#attQOk');
  assert.ok(await waitFor('/в очереди: 1-й/.test(document.querySelector(".att-chip")?.textContent || "")'), 'ученик видит: в очереди 1-й');
  // преподаватель на презентации: «✋ Вопросы: 1» → раскрыть → «Слушаю»
  await open(`/js/14/?live=${room.code}`);
  assert.ok(await waitFor('/Вопросы: 1/.test(document.querySelector("#qBox")?.textContent || "")', 12000), 'очередь на презентации');
  await tap('#qBox .q-head');
  assert.ok(await waitFor('/Не понял default/.test(document.querySelector("#qBox")?.textContent || "")'), 'текст вопроса виден');
  await tap('#qBox [data-q="now"]');
  assert.ok(await waitFor('/Слушаете: Беков Тимур/.test(document.querySelector("#qBox")?.textContent || "")'));
  assert.deepEqual(errors(), [], 'презентация без ошибок JavaScript');
  // ученик снова на странице — видит «говорите»
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor('/Преподаватель слушает вас/.test(document.querySelector(".att-chip")?.textContent || "")', 12000), 'у ученика: говорите в Meet');
});

// 15.11 (проход урока): «Начать трансляцию» было спрятано (панель по наведению мыши), после старта панель закрывала слайд,
// у ученика окно «До урока нужно» оставалось поверх урока
ui('урок группы: видимая «Начать трансляцию» → слайд виден и листается; у ученика окно подготовки закрывается само', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI старт урока', students: '', position: 'js/21' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id });
  // ученик открыл ссылку до начала: имя → окно «До урока нужно» (у js/21 есть подготовка)
  await open(`/js/21/?live=${room.code}`, { teacher: false });
  await evaluate('localStorage.clear()');
  await open(`/js/21/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor('document.querySelector("#attName")'));
  await evaluate('document.querySelector("#attName").value = "Асанова Алина"');
  await tap('#attOk');
  assert.ok(await waitFor('document.querySelector(".att-prep")', 8000), 'окно «До урока нужно»');
  // начало урока доходит до ученика — окно подготовки закрывается само (на сервере начинаем, как это сделал бы преподаватель)
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  assert.ok(await waitFor('!document.querySelector(".att-prep") && /Вы на уроке/.test(document.querySelector(".att-chip")?.textContent || "")', 12000), 'окно подготовки закрылось, плашка — «Вы на уроке»');
  await call('POST', `/api/live/${room.code}/stop`, {});
  // преподаватель: урок группы не идёт — видимая кнопка; после старта панель не закрывает слайд, стрелка листает
  await open(`/js/21/?live=${room.code}`);
  assert.ok(await waitFor('document.querySelector("#liveReadyGo")', 8000), 'видимая «Продолжить урок / Начать урок»');
  // 02.12 (путь учителя, docs/UX.md §5з39): у учителя одно слово — «урок»; крупная кнопка обложки начинает урок, а не листает слайд
  // (прежде «Начать урок →» листала, а урок начинала «Начать трансляцию» в панели); урок закончили раньше — сразу видно, где итоги
  assert.match(await evaluate('document.querySelector("#liveReady").textContent'), /^Урок закончен.*Итоги в кабинете.*▶ Продолжить урок$/, 'панель: «Урок закончен», итоги, «Продолжить урок»');
  assert.ok(await waitFor('document.querySelector(".cover-start")?.textContent === "▶ Продолжить урок"'), 'кнопка обложки — то же действие и те же слова');
  assert.ok(!/рансляц|Эфир/.test(await evaluate('document.getElementById("topbar").innerText + document.getElementById("menuOverlay").textContent')), 'слов «трансляция» и «эфир» у учителя нет');
  const cover = await evaluate('location.hash');
  await tap('.cover-start');
  assert.ok(await waitFor('!document.querySelector("#liveReady") && document.getElementById("liveOverlay").hidden'), 'после старта — ни плашки, ни панели');
  assert.equal(await evaluate('location.hash'), cover, 'кнопка обложки начала урок и осталась на обложке');
  assert.ok(await waitFor('document.querySelector(".cover-start")?.textContent === "Дальше →"'), 'урок идёт — та же кнопка теперь листает');
  const before = await evaluate('location.hash');
  for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
  assert.ok(await waitFor(`location.hash !== ${JSON.stringify(before)}`), 'стрелка листает');
  // конец урока: меню → «Урок идёт» → «Закончить урок» → в панели «Урок закончен» и «Итоги в кабинете»
  await evaluate('document.getElementById("liveBtn").click()');
  assert.ok(await waitFor('document.getElementById("liveStop")?.textContent === "Закончить урок"'), 'в окне урока — «Закончить урок»');
  await tap('#liveStop');
  assert.ok(await waitFor('document.querySelector("#liveReadyOut")?.getAttribute("href") === "/teacher/" && /^Урок закончен/.test(document.querySelector("#liveReady").textContent)'), 'урок закончен: видно, куда идти за итогами');
  assert.deepEqual(errors(), []);
});

// 15.11: анкета ученика по WhatsApp — с телефона: ошибки у полей, младше 18 → родитель, отправил → код и «телефон узнаёт вас»;
// урок по ссылке группы на этом же телефоне — без кода. В кабинете — карточка рассылки без ошибок JavaScript.
ui('анкета ученика с телефона: проверка полей → урок узнаёт телефон; карточка рассылки в кабинете', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI анкета', students: '', position: 'js/21' });
  const inv = (await call('POST', `/api/teacher/groups/${g.id}/invites`, { list: 'Зулайка ML 14 группа +996 995 016 116\nБилал 0509 208 079' })).invites;
  const room = await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id });
  // 28.11 карточки рассылки анкеты в кабинете нет (Кирилл: «не надо никуда данные … записывать и отправлять»; люди в CRM);
  // страница анкеты по уже разосланной ссылке работает
  await open(`/teacher/groups/${g.id}`);
  assert.ok(await waitFor('document.querySelector("#gStudents") && !document.querySelector("#anketaCard, #anketaBox")'), 'карточки анкеты нет: ' + JSON.stringify(errors()) + (await evaluate('(document.querySelector("#anketaBox")?.outerHTML || "нет #anketaBox").slice(0, 300) + " / " + document.querySelector("#app")?.innerText.slice(0, 300)')));
  assert.deepEqual(errors(), [], 'кабинет без ошибок');

  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open(`/anketa/?k=${inv[0].token}`, { teacher: false });
    await evaluate('localStorage.clear()');
    await open(`/anketa/?k=${inv[0].token}`, { teacher: false });
    assert.ok(await waitFor('document.querySelector("#f [name=firstName]")?.value === "Зулайка"'), 'имя из контактов подставлено');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'без горизонтальной прокрутки на телефоне');
    // пустая отправка — ошибки у полей
    await tap('#send');
    assert.ok(await waitFor('document.querySelectorAll(".field-error.show").length >= 3'), 'ошибки у полей');
    const fill = (name, v) => evaluate(`(() => { const e = document.querySelector('#f [name=${name}]'); e.value = ${JSON.stringify(v)}; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await fill('lastName', 'асанова'); await fill('middleName', 'бакытовна'); await fill('birth', '10.10.2010');
    assert.ok(await waitFor('!document.querySelector("#parent").classList.contains("hidden")'), 'младше 18 — блок родителя');
    await tap('#f [name=mode][value=online]');
    await tap('#f [name=noPhone]');
    await fill('parentName', 'Мээрим'); await fill('parentPhone', '+996 995 016 116');
    // зачем учится и почему MetaLabs (29.11): «Другое» без слов не отправить
    await tap('#f [name=aim][value=self]');
    await tap('#f [name=chose][value=other]');
    assert.ok(await waitFor('!document.querySelector("#choseNoteField").classList.contains("hidden")'), '«Другое» — поле для слов');
    await tap('#f [name=consent]');
    await tap('#send');
    assert.ok(await waitFor('document.querySelector("[data-err=chose]").classList.contains("show")'), '«Другое» без слов — ошибка');
    await fill('choseNote', 'брат учился');
    await tap('#send');
    assert.ok(await waitFor('/На другом телефоне или ноутбуке откройте эту же ссылку и нажмите «Мой кабинет»/.test(document.querySelector(".ak-done")?.innerText || "")', 8000), 'анкета принята, сказано, как войти на другом телефоне');
    assert.doesNotMatch(await evaluate('document.querySelector(".ak-done").innerText'), /код/i, 'про старый код ни слова (27.12)');
    assert.match(await evaluate('document.querySelector(".ak-done").innerText'), /Асанова Зулайка[\s\S]*Онлайн[\s\S]*Мээрим[\s\S]*Интерес и саморазвитие[\s\S]*брат учился/);
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'итог без прокрутки вбок');
    // тот же телефон на уроке группы: узнаёт без кода и без имени
    await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
    await open(`/js/21/?live=${room.code}`, { teacher: false });
    assert.ok(await waitFor('/Асанова Зулайка|Вы на уроке/.test(document.querySelector(".att-chip")?.textContent || "")', 10000), 'урок узнал ученицу');
    assert.ok(!(await evaluate('!!document.querySelector("#attPin") || !!document.querySelector("#attName")')), 'ни кода, ни имени не спросили');
    assert.deepEqual(errors(), []);
    await call('POST', `/api/live/${room.code}/stop`, {});
  } finally {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 15.11 (Кирилл: «страница урока не интуитивная»): вкладки по этапам; трансляция идёт — сама открыта «Урок»; переключение работает
ui('страница урока: вкладки «Подготовка / Урок / После урока / Ответы теста», нужная открыта сама', async () => {
  await open(`/teacher/l/js/14?g=${seed.g.id}`);
  assert.ok(await waitFor('document.querySelector("[data-tab=lesson].on")'), 'трансляция идёт — открыта вкладка «Урок»');
  assert.ok(await evaluate('!document.querySelector("[data-pane=lesson]").hidden && document.querySelector("[data-pane=prep]").hidden'));
  await tap('[data-tab=after]');
  assert.ok(await waitFor('!document.querySelector("[data-pane=after]").hidden && document.querySelector("[data-pane=lesson]").hidden'), '«После урока»');
  await tap('[data-tab=prep]');
  // 28.11 (docs/UX.md §5з25): полей «Для CRM» нет — на «Подготовке» «Урок для группы»
  assert.ok(await waitFor('/Урок для группы/.test(document.querySelector("[data-pane=prep]").innerText)'), '«Подготовка»: урок для группы');
  await tap('[data-tab=bank]');
  assert.ok(await waitFor('document.querySelector("#bankBody .tq-q")'), 'ответы теста загрузились');
  assert.deepEqual(errors(), []);
});

// 15.11 (Кирилл: «не всё сразу понятно»): главная — у группы с идущим уроком «● идёт урок» и «Вернуться к уроку»;
// страница группы — вкладки «Ученики / Посещаемость / Успеваемость / Расписание и настройки»
ui('главная: идёт урок → «Вернуться к уроку»; группа — вкладки, по умолчанию «Уроки»', async () => {
  await open('/');
  // 21.11: «Пары сегодня» — у группы с идущим уроком «● идёт», строка ведёт в урок этой группы
  assert.ok(await waitFor(`[...document.querySelectorAll('#pairs .pair.is-live')].some((a) => /идёт/.test(a.innerText) && a.getAttribute('href').includes('g=${seed.g.id}&tab=lesson'))`, 10000), 'главная: урок идёт');
  assert.ok(!/Открыть урок/.test(await evaluate('document.body.innerText')), 'нет двусмысленной «Открыть урок»');
  // 20.11 «Сегодня»: сверху одно главное действие — урок идёт → «Вернуться к уроку» в трансляцию; яркая кнопка на странице одна
  assert.ok(await waitFor('!document.querySelector("#now")?.hidden'), 'карточка «Сейчас»');
  assert.match(await evaluate('document.querySelector("#now").innerText'), /Идёт урок[\s\S]*Вернуться к уроку/i);
  assert.match(await evaluate('document.querySelector("#now a.btn.main").getAttribute("href")'), /\?live=/);
  assert.equal(await evaluate(`[...document.querySelectorAll('.btn.main')].filter((b) => b.offsetParent && getComputedStyle(b).backgroundColor === getComputedStyle(document.querySelector('#now .btn.main')).backgroundColor).length`), 1, 'яркая кнопка одна');
  // «Дела» (20.11): по всем группам, у каждого дела кнопка; у группы без расписания — «Задать расписание» в её настройках
  assert.ok(await waitFor(`[...document.querySelectorAll('#todo .todo-row')].some((r) => /расписания/.test(r.textContent) && r.querySelector('a[href*="${seed.g.id}?tab=settings"]'))`), '«Дела»: нет расписания');
  // видно не больше 5 дел, остальные — под «Ещё N»
  assert.ok(await evaluate(`[...document.querySelectorAll('#todo .todo-row')].filter((r) => r.checkVisibility()).length <= 5`), '«Дела»: видно не больше 5');
  // «Сегодня» — без каталога уроков; каталог — в «Программе курса» (#/program), там нет «Сейчас»
  assert.ok(await evaluate('!document.querySelector("#list")'), 'на «Сегодня» каталога нет');
  // 21.11 (Кирилл: «левая панель и верхние элементы при переходе не перезагружаются — меняется только содержимое»):
  // «Сегодня» → «Программа курса» → «Группы» по меню — то же окно, те же меню и верхняя панель
  await evaluate('window.__same = 1; document.querySelector("#hdr").dataset.same = 1; document.querySelector(".shell-top").dataset.same = 1');
  await tap('[data-nav=program]');
  assert.ok(await waitFor('document.querySelector("[data-nav=program][aria-current=page]")'), 'в меню — «Программа курса»');
  assert.ok(await waitFor('document.querySelectorAll("#list .pr-row").length > 5'), 'все уроки курса');
  // 21.11 (Кирилл: «заголовки с подзаголовками не нужны»): у разделов меню нет заголовка — раздел виден в меню
  assert.ok(await evaluate('!document.querySelector("#app main h1")'), 'у «Программы курса» нет заголовка');
  assert.ok(await evaluate('!document.getElementById("hero")'), '«Сейчас» только на «Сегодня»');
  await tap('[data-nav=groups]');
  assert.ok(await waitFor('document.querySelector("[data-nav=groups][aria-current=page]") && document.querySelector(".groups .grow")'), '«Группы»');
  assert.deepEqual(await evaluate('[window.__same, document.querySelector("#hdr").dataset.same, document.querySelector(".shell-top").dataset.same]'), [1, '1', '1'], 'без перезагрузки: меню и панель — те же');
  // 21.11 (Кирилл: «все элементы должны стоять правильно и быть выровнены»): сетка — поля окна 24, верх меню = верх поиска,
  // содержимое страницы — ровно по краям верхней панели (от поиска до профиля); на «Группах» и «Программе курса»
  // правый край — от ширины без полосы прокрутки (28.11: на Linux у Chrome полоса 15 точек, проверка на GitHub видела 39 вместо 24)
  const grid = `(() => { const r = (s) => document.querySelector(s).getBoundingClientRect(); const sh = r('.shell'), f = r('.shell-find'), p = r('.shell-tools'), m = document.querySelector('#app main');
    const kids = [...m.children].filter((c) => c.checkVisibility() && c.getBoundingClientRect().height > 0).map((c) => c.getBoundingClientRect());
    return [sh.left, sh.top, Math.round(f.top - sh.top), Math.round(f.left - sh.right), Math.round(document.documentElement.clientWidth - p.right), Math.round(Math.min(...kids.map((k) => k.left)) - f.left), Math.round(p.right - Math.max(...kids.map((k) => k.right)))]; })()`;
  if (await evaluate('innerWidth') > 760) {
    assert.deepEqual(await evaluate(grid), [24, 24, 21, 24, 24, 0, 0], '«Группы»: поля, верх, края');
    await tap('[data-nav=program]');
    assert.ok(await waitFor('document.querySelectorAll("#list .pr-row").length > 5'));
    assert.deepEqual(await evaluate(grid), [24, 24, 21, 24, 24, 0, 0], '«Программа курса»: поля, верх, края');
    // 21.11 (Кирилл, экран 1920: «не по одной линии»; «поиск и кнопки опустить»): поля 24 на любом экране (колонка была 1360 по центру); поиск — на 21 ниже верха меню, на линии «MetaLabs»
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
    try {
      assert.deepEqual(await evaluate(grid), [24, 24, 21, 24, 24, 0, 0], 'экран 1920: поля, верх, края');
      assert.ok(await evaluate('(() => { const b = document.querySelector(".shell-brand").getBoundingClientRect(), f = document.querySelector(".shell-find-in").getBoundingClientRect(); return Math.abs((b.top + b.bottom) / 2 - (f.top + f.bottom) / 2) <= 0.5; })()'), '«MetaLabs» — на одной линии с поиском (центры строк совпадают)');
    } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  }
  await open('/?view=program');
  assert.ok(await waitFor('location.pathname === "/teacher/program" && document.querySelectorAll("#list .pr-row").length > 5'), 'старый адрес «/?view=program» — в «Программу курса»');
  await open(`/teacher/groups/${seed.g.id}`);
  // 22.11 (docs/UX.md §5т): страница группы без повторов; «Уроки» — один список, строка → этот урок у этой группы
  assert.ok(await waitFor('document.querySelector("#gLessons #pgList")'), '«Уроки»');
  assert.ok(await evaluate('document.querySelectorAll("#gLessons a.gl-row").length >= 20'), 'уроки программы списком');
  assert.equal(await evaluate('document.querySelectorAll("#gLessons a.gl-row.next").length'), 1, '«следующий» — один');
  const nextRow = await evaluate('document.querySelector("#gLessons a.gl-row.next")?.getAttribute("href")');
  assert.match(nextRow, new RegExp('^/teacher/l/js/\\d{2}\\?g=' + seed.g.id + '$'), 'следующий урок выделен и ведёт к уроку этой группы');
  await tap('#gLessons a.gl-row.next');
  assert.ok(await waitFor('/Группы\\s*›\\s*UI группа\\s*›\\s*JavaScript #\\d+/.test(document.querySelector(".lp-crumbs")?.innerText || "")'), 'путь на странице урока');
  await evaluate('history.back()');
  assert.ok(await waitFor('document.querySelector("#gStudents") && !document.querySelector("[data-gpane=students]").hidden'), '«Ученики» видны сразу');
  await tap('#gStudents [data-seg=att]');
  assert.ok(await waitFor('!document.querySelector("#gAtt").hidden && document.querySelector("#gAtt").innerText.length > 40'), '«Ученики → Посещаемость»');
  await evaluate('document.querySelector("#gSettings").open = true');
  assert.ok(await waitFor('/Расписание пар/.test(document.querySelector("[data-gpane=settings]").innerText)'), '«Расписание и настройки»');
  assert.deepEqual(errors(), []);
});

// 28.11 (Кирилл: «теперь не надо никуда данные и прочее перекидывать и записывать и отправлять»; docs/UX.md §5з23): посещаемость
// CRM забирает сама (docs/CRM-API.md, раздел 2) — «Отправить саппорту» нет ни в «Группах», ни на странице группы, ни на странице
// урока; посещаемость по-прежнему видна: «Пары сегодня» → вкладка «Урок», группа → «Посещаемость»
ui('саппорту ничего не отправляем: кнопок нет; посещаемость открывается из «Пар сегодня» и у группы', async () => {
  await open(`/teacher/groups/${seed.g.id}`);
  assert.ok(await waitFor('document.querySelector("#gStudents [data-seg=att]")', 10000));
  await tap('#gStudents [data-seg=att]');
  assert.ok(await waitFor('!document.querySelector("#gAtt").hidden'), 'вкладка «Посещаемость»');
  assert.equal(await evaluate('document.querySelectorAll("[data-to-support], [data-support], [data-share-att], [data-copy-att]").length'), 0, 'кнопок саппорту нет');
  assert.ok(!/саппорт/i.test(await evaluate('document.querySelector("main").innerText')), 'слова «саппорт» на странице группы нет');
  await open('/teacher/groups');
  assert.ok(await waitFor('document.querySelector(".groups .grow")'));
  assert.ok(!/саппорт|Последнее занятие/i.test(await evaluate('document.querySelector("main").innerText')), 'в «Группах» нет строки «Последнее занятие» с «Отправить саппорту»');
  await open('/');
  assert.ok(await waitFor(`document.querySelector("#pairs a[href*='g=${seed.g.id}&tab=lesson']")`, 10000), '«Пары сегодня»: строка занятия');
  await tap(`#pairs a[href*="g=${seed.g.id}&tab=lesson"]`);
  assert.ok(await waitFor('document.querySelector("[data-tab=lesson].on") && document.querySelector("#lpAtt .att-grid")'), 'открыта вкладка «Урок» с присутствием');
  assert.ok(!/саппорт/i.test(await evaluate('document.querySelector("#lpAtt").innerText')), 'у присутствия нет «Отправить саппорту»');
  await open(`/teacher/groups/${seed.g.id}?tab=att`);
  assert.ok(await waitFor('!document.querySelector("#gAtt")?.hidden'), 'группа: «Посещаемость» по адресу');
  assert.deepEqual(errors(), []);
});

// 28.11 (Кирилл: «Если всё у нас в LMS, зачем под старую CRM адаптация… "Для CRM"»; docs/UX.md §5з25): урок, материалы, ДЗ и тест
// ученик видит в своём кабинете, CRM забирает данные сама — на странице урока учителю нечего копировать
ui('страница урока: раздела «Для CRM» нет, слов о CRM и саппорте нет ни на одной вкладке', async () => {
  await open(`/teacher/l/js/14?g=${seed.g.id}&tab=prep`);
  assert.ok(await waitFor('document.querySelector("[data-pane=prep]") && !document.querySelector("[data-pane=prep]").hidden', 10000), 'вкладка «Подготовка»');
  assert.equal(await evaluate('document.querySelectorAll("#crmBody, .lp-crm, [data-zips]").length'), 0, 'раздела «Для CRM» нет');
  assert.ok(!/CRM|саппорт/i.test(await evaluate('document.querySelector("main").textContent')), 'ни на одной вкладке нет слов «CRM» и «саппорт»');
  assert.deepEqual(errors(), []);
});

// 15.11 (Кирилл: «чтобы открыл и сразу понял, что для чего»): подсказки страницы шаг за шагом.
// 02.12 (Кирилл: «чтобы не нужны были пояснения»; docs/UX.md §5з39): в кабинете учителя они сами больше не всплывают —
// новый человек видит страницу, а не окно поверх неё; «?» в шапке показывает их по желанию
ui('подсказки: при первом открытии группы сами не всплывают; «?» показывает, «Дальше», «Понятно», Esc', async () => {
  await open(`/teacher/groups/${seed.g.id}?tours=on`);
  await evaluate("localStorage.removeItem('ml_tour_seen')");
  await cdp('Page.reload'); // переход по # внутри кабинета страницу не перезагружает — нужен новый документ
  await new Promise((r) => setTimeout(r, 2200));
  assert.equal(await evaluate('!!document.querySelector(".tour")'), false, 'первое открытие: подсказка сама не всплыла');
  assert.ok(await waitFor('document.querySelector("[data-help]") && !document.querySelector("[data-help]").hidden'), 'кнопка «?» в шапке');
  await evaluate('document.querySelector("[data-help]").click()');
  assert.ok(await waitFor('document.querySelector(".tour .tour-tip")', 6000), '«?» показывает подсказки');
  assert.match(await evaluate('document.querySelector(".tour-n").textContent'), /Подсказка 1 из \d/);
  const first = await evaluate('document.querySelector(".tour-tip b").textContent');
  await evaluate('document.querySelector(".tour-next").click()');
  assert.notEqual(await evaluate('document.querySelector(".tour-tip b").textContent'), first, '«Дальше» — следующая подсказка');
  for (let i = 0; i < 8 && await evaluate('!!document.querySelector(".tour")'); i++) await evaluate('document.querySelector(".tour-next").click()');
  assert.equal(await evaluate('!!document.querySelector(".tour")'), false, '«Понятно» закрывает');
  assert.ok(await waitFor('document.querySelector("[data-help]") && !document.querySelector("[data-help]").hidden'), 'кнопка «?» в шапке');
  await evaluate('document.querySelector("[data-help]").click()');
  assert.ok(await waitFor('document.querySelector(".tour .tour-tip")'), '«?» показывает подсказки снова');
  for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 });
  assert.ok(await waitFor('!document.querySelector(".tour")'), 'Esc закрывает');
  // закрыли раньше, чем браузер нарисовал кадр (24.11: тест менеджера изредка успевал и падал) — отложенный пересчёт места не падает
  await evaluate('document.querySelector("[data-help]").click(); document.querySelector(".tour-skip").click(); new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))');
  assert.deepEqual(errors(), []);
});

// 21.12 (Кирилл: «пусть они регистрируются через lms, а уже статусы оплат только по коду, чтобы аккаунт могли активировать»; ТЗ CRM):
// /me/ — вход по логину (с 23.12; было: почта) и паролю или регистрация; активация кодом из CRM (регистр важен) и прежним кодом — прогресс тот же; «Выйти»;
// блокировка из CRM — «Доступ приостановлен» с кнопкой менеджеру; преподаватель выдал новую ссылку — вход заново, а не тупик
// 26.12, журнал сайта за урок 25.12 в 19:11: с одного устройства 30 попыток входа за 2 секунды. Ответ «неверный пароль» приходил
// за 0,2 с, кнопка оживала сразу, зажатый Enter отправлял пароль снова: 8 неверных, вход закрыт на 15 минут в начале урока
ui('вход ученика: зажатый Enter после неверного пароля не закрывает вход на 15 минут', async () => {
  const K = ['mlp_me', 'mlp_device', 'mlp_acc'];
  let keep = null;
  const key = (extra) => cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', unmodifiedText: '\r', windowsVirtualKeyCode: 13, ...extra });
  try {
    await open('/me/', { teacher: false });
    keep = await evaluate(`JSON.stringify(${JSON.stringify(K)}.map((k) => localStorage.getItem(k)))`);
    await evaluate(`${JSON.stringify(K)}.forEach((k) => localStorage.removeItem(k))`);
    await cdp('Page.reload');
    assert.ok(await waitFor("document.querySelector('#enForm [name=password]')"), 'форма входа');
    await evaluate(`(() => { const f = document.querySelector('#enForm'); f.login.value = '0555123987'; f.password.value = 'neverno-1'; f.password.focus(); performance.clearResourceTimings(); })()`);
    await key({});
    for (let i = 0; i < 12; i++) { await key({ autoRepeat: true }); await new Promise((r) => setTimeout(r, 100)); }
    await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
    assert.ok(await waitFor("/не подошли|нет в списке/i.test(document.querySelector('#enForm').innerText)"), 'неверный пароль: ответ «не подошли», а не «Слишком много попыток»');
    assert.equal(await evaluate("performance.getEntriesByType('resource').filter((e) => e.name.includes('/api/account/login')).length"), 1, 'зажатый Enter отправил пароль один раз');
  } finally {
    if (keep) await evaluate(`(() => { const v = ${keep}; ${JSON.stringify(K)}.forEach((k, i) => { if (v[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, v[i]); }); })()`);
  }
});

ui('вход ученика: кнопки гостя и кода нет, менеджер ставит в группу; «Выйти» и вход по паролю; блокировка из CRM', async () => {
  const crm = await import('../../server/services/crm-events.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'UI вход', students: 'Садыкова Айгерим\nТокторов Нурлан', position: 'js/14' });
  const nur = g.students[1];
  const ev = (id, type, extra = {}) => ({ id, type, at: '2026-12-21T10:00:00Z', code: 'Ui7Nr4', name: 'Нурлан', phone: null, status: 'paid', reason: null, ...extra });
  await crm.apply('students', 'student.sale', ev(900001, 'student.sale'));
  let keep = null;
  const fill = (name, v) => evaluate(`(() => { const i = document.querySelector('#enForm [name=${name}]'); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  try {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await open('/me/', { teacher: false });
    keep = await evaluate("JSON.stringify([localStorage.getItem('mlp_me'), localStorage.getItem('mlp_device'), localStorage.getItem('mlp_acc')])"); // память браузера — общая с другими тестами: вернём
    await evaluate("localStorage.removeItem('mlp_me'); localStorage.removeItem('mlp_device'); localStorage.removeItem('mlp_acc')");
    await cdp('Page.reload');
    // 1) вход: логин и пароль; дом, «Вход для сотрудников», кнопка на первом экране, поля от 16 px, без прокрутки вбок
    assert.ok(await waitFor("document.querySelector('#enForm [name=login]') && document.querySelector('#enForm [name=password]')"), 'вход по логину и паролю');
    assert.match(await evaluate("document.querySelector('#enForm a.me-link').href"), /wa\.me\/996990311113/, '«Забыли пароль?» — к менеджеру: почты нет');
    // 26.12, иностранные номера: поле номера телефонное, подсказка — номер не из Кыргызстана с +
    assert.equal(await evaluate("document.querySelector('#enForm [name=login]').type"), 'tel');
    assert.match(await evaluate("document.querySelector('#enTip_login').innerText"), /не из Кыргызстана — с \+, например \+7/);
    assert.ok(await evaluate("document.querySelector('.en-art .house') && document.querySelector('#enStaff.en-staff')"), 'на входе дом и «Вход для сотрудников»');
    assert.ok(await evaluate("document.querySelector('#enForm .action').getBoundingClientRect().bottom <= innerHeight"), 'кнопка «Войти» на первом экране телефона');
    assert.ok(await evaluate("[...document.querySelectorAll('#enForm .input')].every((i) => parseFloat(getComputedStyle(i).fontSize) >= 16) && document.querySelector('#enForm .action').getBoundingClientRect().height >= 44"), 'размеры полей и кнопки для телефона');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'без прокрутки вбок');
    assert.equal(await evaluate("document.querySelector('#meOut').hidden"), true, 'на странице входа «Выйти» нет');
    // 2) 27.12, Кирилл: «Убрать кнопку гостя»: регистрации и кода на странице нет; старый аккаунт без связи со школой ведёт на вход по номеру
    assert.equal(await evaluate("!!document.querySelector('#enSwap') || /гост|Создать аккаунт|код/i.test(document.querySelector('.en').innerText)"), false, 'кнопки гостя и кода на входе нет');
    const reg = (await call('POST', '/api/account/register', { login: 'nurlan.ui', password: 'ui-secret-1' })).a;
    const asAcc = async (a) => { await evaluate(`localStorage.setItem('mlp_acc', ${JSON.stringify(a)})`); await cdp('Page.reload'); };
    await asAcc(reg);
    assert.ok(await waitFor("/не связан со школой/.test(document.querySelector('.en-q')?.innerText || '')"), 'аккаунт без связи со школой: объяснение, а не поле кода');
    assert.equal(await evaluate("!!document.querySelector('[name=code]')"), false);
    await tap('#enPhone');
    assert.ok(await waitFor("document.querySelector('#enForm [name=login]')?.type === 'tel'"), 'отсюда — вход по номеру');
    assert.equal(await evaluate("localStorage.getItem('mlp_acc')"), null);
    await call('POST', '/api/account/activate', { a: reg, code: 'Ui7Nr4' });
    await asAcc(reg);
    // в CRM только имя «Нурлан»: фамилию ученик дописывает сам; потом ждёт группу (без «Я уже учусь»), менеджер ставит его в группу
    assert.ok(await waitFor("document.querySelector('#enForm [name=name]')?.value === 'Нурлан'"), 'в CRM только имя — спросить фамилию');
    await fill('name', 'Токторов Нурлан');
    await tap('#enForm .action');
    assert.ok(await waitFor("/Аккаунт активирован/.test(document.querySelector('.en-q')?.innerText || '')"), 'ждёт группу');
    assert.doesNotMatch(await evaluate("document.querySelector('.en-box').innerText"), /уже учусь/i, '24.12: «Я уже учусь» убрано');
    const { getDb } = await import('../../server/db.js');
    const accId = (await (await getDb()).get("SELECT id FROM student_accounts WHERE email = 'nurlan.ui'")).id;
    assert.ok((await call('POST', `/api/manager/accounts/${accId}/place`, { groupId: g.id })).studentId === nur.id, 'менеджер ставит в группу: та же запись, что в списке');
    await cdp('Page.reload');
    // 24.12: в группе — один раз формат обучения, потом кабинет
    assert.ok(await waitFor("document.querySelector('#enForm .en-mode')"), 'в группе — сначала формат обучения');
    await tap('#enForm .en-mode:nth-child(1)');
    await tap('#enForm .action');
    assert.ok(await waitFor("/Токторов/.test(document.title) && !!document.querySelector('.me-in')"), 'в группе — его кабинет');
    assert.equal(await evaluate('location.pathname + location.search'), '/me/', 'ключа кабинета в адресе нет');
    // 3) «Выйти» — вторым нажатием; дальше вход по логину и паролю
    await evaluate("location.hash = '#/profile'");
    assert.ok(await waitFor("document.querySelector('#meOutSlot #meOut') && !document.querySelector('#meOut').hidden"), 'в «Профиле» есть «Выйти на этом устройстве»');
    assert.doesNotMatch(await evaluate("document.querySelector('#app').innerText"), /личная ссылка|Не пересылайте/, '22.12: с аккаунтом вход по логину — про личную ссылку ни слова');
    await tap('#meOut button');
    assert.ok(await waitFor("document.querySelector('#meOut button').innerText === 'Да, выйти' && /номер телефона и пароль/.test(document.querySelector('#meOut p').innerText)"), 'первое нажатие — «Да, выйти» и чем это обернётся');
    await sleep(700); // раньше 0,6 с это второе касание двойного нажатия
    await tap('#meOut button');
    assert.ok(await waitFor("document.querySelector('#enForm [name=login]')"), 'после «Выйти» — вход');
    assert.equal(await evaluate("localStorage.getItem('mlp_me') || localStorage.getItem('mlp_acc') || localStorage.getItem('mlp_device')"), null, 'ключи забыты');
    await fill('login', 'NURLAN.ui'); await fill('password', 'ui-secret-1');
    await tap('#enForm .action');
    assert.ok(await waitFor("/Токторов/.test(document.title) && !!document.querySelector('.me-in')"), 'логин и пароль — снова кабинет');
    // 4) блокировка из CRM: кабинет закрыт, причина и кнопка менеджеру
    await crm.apply('students', 'student.sale.blocked', ev(900002, 'student.sale.blocked', { status: 'blocked', reason: 'payment_overdue' }));
    await cdp('Page.reload');
    assert.ok(await waitFor("/Доступ приостановлен/.test(document.querySelector('.en-q')?.innerText || '')"), 'блокировка — «Доступ приостановлен»');
    assert.match(await evaluate("document.querySelector('.en-box').innerText"), /просрочена оплата/);
    assert.match(await evaluate("document.querySelector('.en-box a.action').href"), /wa\.me\/996990311113/);
    await crm.apply('students', 'student.unblocked', ev(900003, 'student.unblocked'));
    // 02.01: открытый экран отказа сам видит, что доступ вернули, когда ученик возвращается в окно
    await sleep(5100); // чаще раза в 5 секунд экран сервер не спрашивает
    await evaluate("dispatchEvent(new Event('focus'))");
    await sleep(800); // кабинет открывается переходом
    assert.ok(await waitFor("/Токторов/.test(document.title) && !!document.querySelector('.me-in')"), 'разблокировали — кабинет снова открыт');
    // 5) преподаватель выдал новую ссылку: вход заново, а не тупик
    await evaluate("localStorage.removeItem('mlp_acc')");
    await call('POST', `/api/teacher/students/${nur.id}/report-link`, { renew: true });
    await cdp('Page.reload');
    assert.ok(await waitFor("/Прежняя ссылка больше не действует/.test(document.querySelector('.en-note')?.innerText || '') && document.querySelector('#enForm')"), 'умершая ссылка — вход заново');
    // 6) новичок, в CRM только имя: после кода один шаг «Фамилия и имя», имя из CRM уже вписано
    await crm.apply('students', 'student.sale', ev(900004, 'student.sale', { code: 'Ui5Nm6', name: 'Айбек' }));
    const { a } = await call('POST', '/api/account/register', { login: 'aibek.ui', password: 'ui-secret-2' });
    await call('POST', '/api/account/activate', { a, code: 'Ui5Nm6' });
    await asAcc(a);
    assert.ok(await waitFor("/Как вас записать/.test(document.querySelector('.en-q')?.innerText || '') && document.querySelector('#enForm [name=name]').value === 'Айбек'"), 'шаг «Фамилия и имя», имя из CRM вписано');
    await fill('name', 'Айбек');
    await tap('#enForm .action');
    assert.ok(await waitFor("/фамилию и имя/.test(document.querySelector('#enErr_name').innerText)"), 'одного имени мало — подсказка у поля');
    await fill('name', 'Маматов Айбек');
    await tap('#enForm .action');
    assert.ok(await waitFor("/Аккаунт активирован/.test(document.querySelector('.en-q')?.innerText || '')"), 'дальше ждёт группу');
    assert.deepEqual(errors(), []);
  } finally {
    if (keep) await evaluate(`(() => { const [me, dev, acc] = ${keep}; for (const [k, v] of [['mlp_me', me], ['mlp_device', dev], ['mlp_acc', acc]]) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } })()`);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 02.01, общий компьютер: чужая ссылка меняет ученика везде, где его помнит браузер; мёртвая никого не открывает; «Выйти» забывает и начатый тест, и родителя
ui('общий компьютер: личная ссылка другого ученика, мёртвая ссылка, «Выйти» и «назад»', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI чужая ссылка', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' });
  const [a, b] = [/Асанова/, /Беков/].map((re) => g.students.find((s) => re.test(s.fullName)));
  const la = await call('POST', `/api/teacher/students/${a.id}/report-link`, {}), lb = await call('POST', `/api/teacher/students/${b.id}/report-link`, {});
  const mem = (k) => evaluate(`localStorage.getItem(${JSON.stringify(k)})`);
  const at = (name) => waitFor(`${name}.test(document.title) && !!document.querySelector(".me-in")`);
  try {
    await open(la.path, { teacher: false });
    assert.ok(await at('/Асанова/'));
    // первый ученик не вышел: его аккаунт, устройство, начатый тест и черновик практики на месте
    await evaluate("[['mlp_acc', 'acc-alina'], ['mlp_device', 'dev-alina'], ['mlq_name', 'Асанова Алина'], ['mlp_token', 'exam-alina'], ['ml-practice:alina:js/13', 'черновик']].forEach(([k, v]) => localStorage.setItem(k, v)); ['localStorage', 'sessionStorage'].forEach((s) => window[s].setItem('mlq_token', 'quiz-alina'))");
    await open(lb.path, { teacher: false });
    assert.ok(await at('/Беков/'));
    assert.deepEqual(await evaluate("[...['mlp_acc', 'mlq_token', 'mlq_name', 'mlp_token'].map((k) => localStorage.getItem(k)), sessionStorage.getItem('mlq_token')]"), [null, null, null, null, null], 'прежний ученик забыт: урок и тест за него не запишут');
    assert.notEqual(await mem('mlp_device'), 'dev-alina'); // у нового ученика устройство своё: по нему его узнаёт урок
    assert.deepEqual([await mem('mlp_me'), await mem('ml-practice:alina:js/13')], [lb.token, 'черновик'], 'кабинет второго; работа первого осталась');
    // мёртвая ссылка первого: вход и объяснение, а не кабинет запомненного
    await call('POST', `/api/teacher/students/${a.id}/report-link`, { renew: true });
    await open(la.path, { teacher: false });
    assert.ok(await waitFor("/Прежняя ссылка больше не действует/.test(document.querySelector('.en-note')?.innerText || '') && document.querySelector('#enForm [name=login]')"), 'ссылка не действует: вход');
    assert.equal(await mem('mlp_me'), lb.token, 'запомненного на компьютере она не выгоняет');
    // «Выйти»: двойное касание только спрашивает; потом забыты тест, черновое имя и родитель
    await open(lb.path + '#/profile', { teacher: false });
    assert.ok(await waitFor("document.querySelector('#meOutSlot #meOut')"));
    await evaluate("['localStorage', 'sessionStorage'].forEach((s) => window[s].setItem('mlq_token', 'quiz-timur')); localStorage.setItem('mlp_par', 'mama'); [1, 2].forEach(() => document.querySelector('#meOut button').click())");
    assert.equal(await evaluate("document.querySelector('#meOut button').innerText"), 'Да, выйти', 'двойное нажатие не выводит');
    await sleep(700);
    await tap('#meOut button');
    assert.ok(await waitFor("location.pathname === '/me/' && document.querySelector('#enForm [name=login]')"), 'вход, а не кабинет родителя');
    assert.deepEqual(await evaluate("[...['mlp_me', 'mlp_who', 'mlq_token', 'mlp_par'].map((k) => localStorage.getItem(k)), sessionStorage.getItem('mlq_token')]"), [null, null, null, null, null]);
    await evaluate('history.back()');
    await sleep(1500);
    assert.ok(await waitFor("document.querySelector('#enForm [name=login]') || !/^\\/me/.test(location.pathname)"), '«назад» кабинет ушедшего не открывает');
    assert.equal(await mem('mlp_me'), null);
    assert.deepEqual(errors(), []);
  } finally { await evaluate('sessionStorage.clear(); localStorage.clear()'); }
});

// 02.01: сорвался один файл скрипта, и «Загружаю…» висело вечно
ui('файл скрипта не загрузился: «Не получилось загрузить» и «Обновить» в кабинете, тесте, проекте и практике', async () => {
  await cdp('Network.enable'); await cdp('Network.setCacheDisabled', { cacheDisabled: true });
  try {
    for (const [url, file] of [['/me/?k=' + 'x'.repeat(24), '/me/learn.js'], ['/quiz/test', '/quiz/test.js'], ['/exam/test', '/exam/test.js'], ['/project/?l=js/14', '/project/project.js'], ['/practice/?l=js/14&p=joint', '/practice/practice.js']]) {
      await cdp('Network.setBlockedURLs', { urls: ['*' + file + '*'] });
      await open(url, { teacher: false });
      assert.ok(await waitFor('/Не получилось загрузить: проверьте интернет/.test(document.querySelector(".ml-boot, .ml-wait")?.innerText || "") && document.querySelector(".ml-boot button, .ml-wait button").getBoundingClientRect().height > 0'), url);
    }
    for (const [url, file, err] of [['/quiz/', '/quiz/join.js', '#err'], ['/exam/', '/exam/join.js', '#err1']]) { // здесь форма, а не «Загружаю…»
      await cdp('Network.setBlockedURLs', { urls: ['*' + file + '*'] });
      await open(url, { teacher: false });
      assert.ok(await waitFor(`/Не получилось загрузить/.test(document.querySelector("${err}").innerText) && document.querySelector("${err} button")`), url);
    }
  } finally { await cdp('Network.setBlockedURLs', { urls: [] }); await cdp('Network.setCacheDisabled', { cacheDisabled: false }); }
});

// 02.01: кабинет глазами учеников. Данные кабинета подменяются в ответе сервера (__cab), задержки и обрывы по адресу (__slow, __off)
ui('кабинет: порядок пропущенных, идущий урок, оплата в уведомлениях, оценка, Git только архивом; обрыв и поздний ответ сдачи', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI глазами учеников', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const real = window.fetch;
    window.fetch = async (u, o) => {
      const url = String(u);
      if (window.__off?.test(url)) throw new TypeError('Failed to fetch');
      if (/project\\/project\\.json/.test(url)) return new Promise((ok, no) => o?.signal?.addEventListener('abort', () => no(new Error('stop'))));
      const r = await real(u, o);
      if (!/\\/cabinet$/.test(url) || !r.ok) return r;
      const d = await r.json(), L = (id, x) => ({ lessonId: id, name: 'JavaScript #' + id.slice(3), title: 'Тема ' + id, date: Date.now() - 864e5, att: { status: 'absent' }, test: '/quiz/?lesson=' + id + '&me=1', work: null, testResult: null, repeat: '/' + id + '/', recording: [], homework: null, parts: [], cheat: null, steps: null, polls: null, self: null, practice: null, signals: [], ...x });
      d.blocks.forEach((b) => b.lessons.forEach((l) => { delete l.before; }));
      d.lessons = [L('js/13'), L('js/12'), L('js/11'), L('js/10', { date: 0, att: null, testResult: { passed: true, best: 100 }, work: { test: { ok: true }, joint: { sent: false }, homework: { sent: true, grade: 5 }, grade: { mark: null, state: 'open', left: ['joint'], wait: [] } } })];
      d.payment = { reminders: [{ title: 'Второй взнос', amount: 12000, due: '2026-12-28' }] };
      if (location.search.includes('live')) { d.lessons = [L('js/14', { att: null })]; d.next = { at: Date.now(), lessonId: 'js/14', name: 'JavaScript #14', title: 'DOM', path: '/js/14/?live=x', live: true }; }
      return new Response(JSON.stringify(d));
    };
  })();` });
  const go = (h) => evaluate(`(() => { location.hash = '#/${h}'; })()`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 740, height: 360, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path, { teacher: false });
    assert.ok(await waitFor('document.querySelector(".me-home")'));
    // уведомления: оплата названа, на телефоне боком список прокручивается внутри окна
    await tap('#bellBtn');
    assert.match(await evaluate('document.querySelector("#notes").innerText'), /Оплата: 12\s000 сом\s+срок был 28 декабря: прошло/);
    assert.ok(await evaluate('(() => { const n = document.querySelector("#notes"); return n.getBoundingClientRect().bottom <= innerHeight && getComputedStyle(n).overflowY === "auto"; })()'), 'окно уведомлений на экране целиком');
    await evaluate('document.querySelector("#notes").hidePopover()');
    // двойное нажатие оставляет окно цели открытым
    await evaluate('document.querySelector("[data-goal-edit]").click(); document.querySelector("#goalDlg").click()');
    assert.equal(await evaluate('document.querySelector("#goalDlg").open'), true, 'второе касание окно не закрывает');
    await evaluate('document.querySelector("#goalDlg").close()');
    await go('tasks');
    assert.ok(await waitFor('document.querySelectorAll(".me-task").length > 3'));
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".me-task b")].map((x) => x.textContent).filter((x) => /Урок без вас/.test(x)).map((x) => x.slice(-2))'), ['11', '12', '13'], 'пропущенные по порядку изучения');
    // урок без даты; что осталось сдать, показывает дорожка, строкой оценки не повторяем
    await go('lesson/js/10');
    assert.ok(await waitFor('document.querySelector(".me-lp-head")'));
    assert.deepEqual(await evaluate('[document.querySelector(".me-lp-head .me-cap").textContent, document.querySelector(".me-lp-grade").textContent, document.querySelector(".me-lp-novid").textContent]'), ['JavaScript #10 · пройден', '', 'У этого урока записи нет.']);
    // описание проекта зависло: задания всё равно пришли
    assert.ok(await waitFor('document.querySelector("#lpParts input[data-send=joint]")', 12000), 'завис проект, а задания есть');
    // ушёл на другой урок, пока работа отправлялась: его карточки остаются его
    await evaluate(`(() => { const send = XMLHttpRequest.prototype.send; XMLHttpRequest.prototype.send = function (b) { setTimeout(() => send.call(this, b), 1500); };
      const d = new DataTransfer(); d.items.add(new File(['x'], 'index.html')); const i = document.querySelector('input[data-send=joint][multiple]'); i.files = d.files; i.dispatchEvent(new Event('change')); })()`);
    await go('lesson/js/12');
    assert.ok(await waitFor('document.querySelector("#lpParts [data-part=joint]")', 12000));
    await sleep(2500);
    assert.equal(await evaluate('document.querySelector("#lpParts a[href*=materials]").getAttribute("href")'), '/js/12/materials/joint.zip', 'задания урока 12, а не того, куда шла работа');
    // Git: только архив, про .git сказано заранее
    await go('lesson/git/02');
    assert.ok(await waitFor('document.querySelector("#lpParts input[data-send=joint]")', 12000));
    assert.deepEqual(await evaluate('[document.querySelectorAll("#lpParts input[data-send=joint]").length, /скрытая папка \\.git/.test(document.querySelector("#lpParts .me-ways").textContent)]'), [1, true]);
    // связь пропала и вернулась: раздел оживает сам
    await evaluate('window.__off = /\\/(learn|skills)/; 0');
    await go('skills');
    assert.ok(await waitFor('/Нет связи/.test(document.querySelector(".tr-wait")?.textContent || "") && document.querySelector("[data-again-load]")'), '«Обновить» рядом');
    await evaluate("window.__off = null; dispatchEvent(new Event('online'))");
    assert.ok(await waitFor('document.querySelector(".tr-skills")'), 'навыки загрузились сами');
    // из теста и практики: сразу к домашнему
    await open('/me/lesson/js/13#homework', { teacher: false });
    assert.ok(await waitFor('document.querySelector("#lpHw h2") && !document.querySelector("#lpHw").hidden && document.querySelector("#lpParts").hidden', 12000), 'открыт шаг «Домашнее», остальные спрятаны');
    // запись пропущенного урока открыли и вернулись: дело дальше тест, а не снова «Смотреть» (02.01)
    await open('/me/', { teacher: false });
    assert.ok(await waitFor('/Посмотрите урок/.test(document.querySelector(".me-do h2")?.textContent || "")'));
    await evaluate(`addEventListener('click', (e) => { if (e.target.closest('[data-seen]')) e.preventDefault(); }, { once: true }); document.querySelector('.me-do [data-seen]').click(); dispatchEvent(new Event('focus'))`);
    assert.ok(await waitFor('document.querySelector(".me-do h2").textContent === "Пройдите тест" && /JavaScript #11/.test(document.querySelector(".me-do .me-label").textContent)'), 'посмотрел: теперь тест того же урока');
    assert.equal(await evaluate('document.querySelector(".me-track li").dataset.s'), 'todo', 'урок засчитает тест, а не просмотр');
    // урок идёт
    await open('/me/?live=1#/tasks', { teacher: false });
    assert.ok(await waitFor('/Идёт урок: тест и домашнее задание откроются после него/.test(document.querySelector(".me-todo")?.textContent || "")'));
    await go('lesson/js/14');
    assert.ok(await waitFor('document.querySelector(".me-lp-acts")'));
    assert.deepEqual(await evaluate('[document.querySelector(".me-lp-head .me-cap").textContent, document.querySelector(".me-lp-acts .action").textContent, !!document.querySelector(".me-lp-acts a[href^=\\"/quiz\\"]")]'), ['JavaScript #14 · урок идёт', 'Подключиться к уроку', false]);
    assert.deepEqual(errors(), []);
  } finally {
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await evaluate('localStorage.clear()');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 02.01, третья волна (19, 34, 37, 46): урок, проведённый трансляцией без ученика, стоял долгом; на заморозке «Путь» и урок звали сдать; вторая пересдача
// из практики на странице урока не появлялась; каникулы сняли после прочтения, а кабинет молчал
ui('кабинет: «До вас» и «Без вас» у уроков с трансляцией, заморозка не зовёт сдавать, каждая пересдача видна, снятые каникулы названы', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI третья волна', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const real = window.fetch;
    window.fetch = async (u, o) => {
      const url = String(u), st = JSON.parse(localStorage.getItem('ui_stub') || '{}');
      const r = await real(u, o);
      if (/\\/work\\/js\\/13$/.test(url) && r.ok) {
        const d = await r.json(), n = window.__grade || 3, x = { id: 'w' + n, status: 'graded', at: 1, gradedAt: 1, grade: n, byRole: 'auto', auto: { done: n, total: 8 } };
        d.homework.locked = false; d.joint.current = d.joint.mark = x;
        return new Response(JSON.stringify(d));
      }
      if (!/\\/cabinet$/.test(url) || !r.ok) return r;
      const d = await r.json(), none = { sent: false }, done = { sent: true, grade: 5 };
      const L = (id, sent, state) => ({ lessonId: id, name: 'JavaScript #' + id.slice(3), title: 'Тема ' + id, date: Date.now() - 864e5, att: { status: 'absent' }, test: '/quiz/?lesson=' + id + '&me=1', testResult: sent ? { passed: true, best: 100 } : null, repeat: '/' + id + '/', recording: [], homework: null, parts: [], cheat: null,
        steps: { lesson: sent ? 1 : 0, test: sent ? 1 : 0, joint: 0, hw: 0 }, polls: null, self: null, practice: null, signals: [], work: { test: { ok: sent }, joint: none, homework: { ...none, locked: !sent, deadline: null }, grade: { mark: state === 'debt' ? 2 : null, state, left: ['joint', 'homework'], wait: [] } } });
      d.lessons = [L('js/13', true, 'debt'), L('js/12', false, 'open'), L('js/11', false, 'open')];
      d.blocks.forEach((b) => b.lessons.forEach((l) => { delete l.before; if (l.id === 'js/12') Object.assign(l, { before: true, away: true }); if (l.id === 'js/11') l.before = true; }));
      if (st.left) { d.left = { answered: true, why: 'freeze' }; d.next = null; }
      const at = (day) => Date.parse(day + 'T19:00:00+06:00');
      d.extra = []; d.changes = (st.hol || []).map(([from, to]) => ({ slot: at(from), to: null, holiday: { title: 'Каникулы', from, to } })).concat((st.off || []).map((day) => ({ slot: at(day), to: null })));
      d.upcoming = (st.up || []).map((day) => ({ at: at(day), moved: false, lessonId: 'js/14', name: 'JavaScript #14', title: '' }));
      return new Response(JSON.stringify(d));
    };
  })();` });
  const go = (h) => evaluate(`(() => { location.hash = '#/${h}'; })()`);
  const stub = (x) => evaluate(`localStorage.setItem('ui_stub', ${JSON.stringify(JSON.stringify(x))})`);
  const row = (n) => `[...document.querySelectorAll('.me-way .me-st')].find((x) => x.querySelector('.me-cap')?.textContent.startsWith('JavaScript #${n}'))`;
  const states = () => evaluate(`[11, 12, 13].map((n) => [...document.querySelectorAll('.me-way .me-st')].find((x) => x.querySelector('.me-cap')?.textContent.startsWith('JavaScript #' + n))?.querySelector('.me-state')?.textContent)`);
  const back = async () => { await sleep(1100); await evaluate("dispatchEvent(new Event('focus')); document.dispatchEvent(new Event('visibilitychange'))"); };
  const grade = '("Оценка " + document.querySelector("#lpParts [data-part=joint] .me-mark")?.dataset.g)';
  try {
    await open(link.path, { teacher: false });
    await go('path');
    assert.ok(await waitFor(`!!${row(13)}`));
    assert.deepEqual(await states(), ['До вас', 'Без вас', 'Осталось: самостоятельное, домашнее задание'], 'не его уроки не долг');
    assert.equal(await evaluate(`${row(12)}.classList.contains('ahead') && !${row(12)}.querySelector('[data-hw]')`), true, 'и не зовут сдавать');
    await go('lesson/js/12');
    assert.ok(await waitFor('/· без вас$/.test(document.querySelector(".me-lp-head .me-cap")?.textContent || "")'));
    assert.equal(await evaluate('document.querySelector(".me-lp-grade").hidden'), true, 'оценку за чужой урок не обещаем');
    // каждое возвращение из практики, а не только первое; набранный вопрос на месте
    await go('lesson/js/13');
    assert.ok(await waitFor(`${grade} === 'Оценка 3'`, 12000));
    for (const n of [4, 5]) {
      await evaluate(`window.__grade = ${n}; (() => { const t = document.querySelector('#lpParts .me-ask textarea'); t.value = 'вопрос ${n}'; t.dispatchEvent(new Event('input', { bubbles: true })); })()`);
      await back();
      assert.ok(await waitFor(`${grade} === 'Оценка ${n}'`, 12000), 'возвращение с оценкой ' + n);
      assert.equal(await evaluate("document.querySelector('#lpParts .me-ask textarea').value"), 'вопрос ' + n);
    }
    await evaluate("document.querySelector('#lpParts').dataset.same = '1'; document.querySelector('#lpParts .me-part').dataset.same = '1'");
    await back(); await sleep(1500);
    assert.equal(await evaluate("document.querySelector('#lpParts .me-part').dataset.same"), '1', 'ничего не поменялось: карточки не перерисованы');
    // заморозка: ни «осталось», ни «Сдать»
    await stub({ left: true });
    await open('/me/path', { teacher: false });
    assert.ok(await waitFor(`!!${row(13)}`));
    assert.doesNotMatch(await evaluate('document.querySelector(".me-way").textContent'), /Осталось: |Сдать|считается двойкой/);
    await open('/me/lesson/js/13', { teacher: false });
    assert.ok(await waitFor('document.querySelector("#lpHw a[download]")', 12000));
    assert.match(await evaluate('document.querySelector(".me-lp-grade").textContent'), /^Оценка за урок: 2\. Обучение заморожено: сдавать сейчас ничего не нужно/);
    assert.deepEqual(await evaluate('["input[type=file]", "a[href^=\\"/practice/\\"][href*=\\"p=joint\\"]", "a[href*=\\"p=homework\\"]", ".me-ask form"].map((s) => document.querySelectorAll("#lpHw " + s + ", [data-part=joint] " + s).length)'), [0, 0, 0, 0], 'сдать нечем: сервер всё равно откажет');
    // каникулы и отмена: прочитал, потом поменялось
    const dot = () => evaluate('!!document.querySelector("#bellBtn .me-dot")'), notes = () => evaluate('document.querySelector("#notes").textContent');
    const visit = async (x) => { await stub(x); await open('/me/', { teacher: false }); assert.ok(await waitFor('document.querySelector("#bellBtn")')); };
    const read = async () => { await tap('#bellBtn'); await evaluate('document.querySelector("#notes").hidePopover()'); };
    await visit({ hol: [['2027-02-01', '2027-02-05']], off: ['2027-02-10'] });
    assert.equal(await dot(), true); await read(); await visit({ hol: [['2027-02-01', '2027-02-05']], off: ['2027-02-10'] });
    assert.equal(await dot(), false, 'прочитано');
    await visit({ hol: [['2027-02-01', '2027-02-02']], off: ['2027-02-10'], up: ['2027-02-03'] });
    assert.equal(await dot(), true, 'сократили: горит снова');
    assert.match(await notes(), /по 2 февраля занятий нет/); assert.doesNotMatch(await notes(), /снова есть/);
    await read(); await visit({ up: ['2027-02-01', '2027-02-10'] });
    assert.equal(await dot(), true, 'сняли: горит снова');
    assert.match(await notes(), /Занятия с 1 февраля по 2 февраля снова есть: ближайшее/); assert.match(await notes(), /состоится: изменение отменили/);
    await read(); await visit({ up: ['2027-02-01', '2027-02-10'] });
    assert.equal(await dot(), false); assert.match(await notes(), /снова есть/, 'строка остаётся, пока занятие не прошло');
    assert.deepEqual(errors(), []);
  } finally {
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await evaluate('localStorage.clear()');
  }
});

// 02.01 (23): вошедший по личной ссылке после блокировки видел пустую форму «Вход», а ключ с телефона стирался
ui('личная ссылка при закрытом доступе: причина и кнопка менеджеру, доступ вернули — кабинет открывается сам', async () => {
  const crm = await import('../../server/services/crm-events.js');
  const ev = (id, type, x = {}) => crm.apply('students', type, { id, type, at: new Date().toISOString(), code: 'Ui3Bl1', name: 'Закрытов Ильяс', phone: '0700555231', status: 'paid', reason: null, ...x });
  const g = await call('POST', '/api/teacher/groups', { title: 'UI закрытый доступ', students: 'Беков Тимур', position: 'js/14' });
  await ev(900411, 'student.sale');
  const { studentId } = await call('POST', '/api/manager/accounts/codes/Ui3Bl1/place', { groupId: g.id });
  const link = await call('POST', `/api/teacher/students/${studentId}/report-link`, {});
  const stopped = "/Доступ приостановлен/.test(document.querySelector('.en-q')?.innerText || '') && /просрочена оплата/.test(document.querySelector('.en-box').innerText) && /wa\\.me/.test(document.querySelector('.en-box a.action').href)";
  try {
    await open('/me/', { teacher: false }); await evaluate('localStorage.clear()');
    await ev(900412, 'student.sale.blocked', { status: 'blocked', reason: 'payment_overdue' });
    await open(link.path, { teacher: false }); // чистый телефон
    assert.ok(await waitFor(stopped), 'по ссылке: причина, а не пустая форма');
    await open('/me/', { teacher: false }); // и запомненный кабинет
    assert.ok(await waitFor(stopped), 'без ссылки то же');
    await ev(900413, 'student.unblocked');
    await sleep(5100); await evaluate("dispatchEvent(new Event('focus'))"); await sleep(800);
    assert.ok(await waitFor("/Закрытов/.test(document.title) && !!document.querySelector('.me-in')"), 'доступ вернули: кабинет открылся без номера и пароля');
  } finally { await evaluate('localStorage.clear()'); }
});

// 02.01 (61, 62): браузер без popover, как iOS 15 и 16: окно «Уведомления» стояло открытым поверх кабинета и не закрывалось; код в вопросе без языка был без цвета
ui('кабинет на старом iPhone: «Уведомления» закрыты, открываются колокольчиком, закрываются касанием мимо и Esc; код в вопросе тренажёра цветной', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI старый iPhone', students: 'Асанова Алина', position: 'js/14' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    for (const k of ['popover', 'showPopover', 'hidePopover', 'togglePopover']) delete HTMLElement.prototype[k];
    delete HTMLButtonElement.prototype.popoverTargetElement;
    for (const C of [Document, Element]) for (const k of ['querySelector', 'querySelectorAll', 'matches']) { const was = C.prototype[k]; if (was) C.prototype[k] = function (q) { if (/:popover-open/.test(q)) throw new SyntaxError('нет такого'); return was.call(this, q); }; }
    const real = window.fetch;
    window.fetch = async (u, o) => {
      const r = await real(u, o);
      if (!/\\/learn(\\?|$)/.test(String(u)) || o?.method === 'POST' || !r.ok) return r;
      const d = await r.json();
      for (const it of d.today.items) { it.text = 'Что вернёт \`sum(5)\` и что лежит в \`menu\`?'; delete it.lang; }
      return new Response(JSON.stringify(d));
    };
  })();` });
  const seen = () => evaluate("document.querySelector('#notes').getBoundingClientRect().height > 0");
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path, { teacher: false });
    assert.ok(await waitFor("!!document.querySelector('#bellBtn')"));
    assert.equal(await seen(), false, 'закрыты, пока не нажали');
    await tap('#bellBtn'); assert.equal(await seen(), true, 'колокольчик открывает');
    assert.ok(await evaluate("(() => { const r = document.querySelector('#notes').getBoundingClientRect(); return document.querySelector('#notes').contains(document.elementFromPoint(r.left + r.width / 2, r.top + 20)); })()"), 'окно поверх страницы');
    await tap('#bellBtn'); assert.equal(await seen(), false, 'второе нажатие закрывает');
    await tap('#bellBtn'); await evaluate("document.querySelector('.me-page').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))"); assert.equal(await seen(), false, 'касание мимо закрывает');
    await tap('#bellBtn'); await evaluate("document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))"); assert.equal(await seen(), false, 'Esc закрывает');
    await evaluate("(() => { location.hash = '#/train'; })()");
    assert.ok(await waitFor("document.querySelectorAll('.tr-task code').length === 2"), 'вопрос с кодом на экране');
    assert.ok(await evaluate("[...document.querySelectorAll('.tr-task code')].every((c) => c.querySelector('span'))"), 'код в вопросе цветной и без языка с сервера');
    assert.deepEqual(errors(), []);
  } finally { await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await cdp('Emulation.clearDeviceMetricsOverride'); }
});

// 02.01 (247, 120): на слабой сети кнопка только бледнела и молчала до 35 секунд; после пересдачи теста на 100% оценка оставалась ниже 5 без объяснения
ui('кабинет: кнопка, которая ждёт сервер, говорит об этом и не меняет ширину; у оценки сказано про первую попытку теста', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI ждём сервер', students: 'Ждунов Азат\nБеков Тимур', position: 'js/14' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const real = window.fetch;
    window.fetch = async (u, o) => {
      const url = String(u);
      if (o?.method === 'POST' && /\\/(goal|reviews|ask|learn|battles|excuse)(\\/|$)/.test(url)) { await new Promise((ok) => { window.__free = ok; }); throw new TypeError('Failed to fetch'); }
      const r = await real(u, o);
      if (!/\\/cabinet$/.test(url) || !r.ok) return r;
      const d = await r.json(), L = (id, first) => ({ lessonId: id, name: id, title: id, date: Date.now() - 864e5, att: null, test: null, testResult: null, repeat: '/' + id + '/', recording: [], homework: null, parts: [], cheat: null, steps: null, polls: null, self: null, practice: null, signals: [], work: { test: { ok: true, first, best: 100 }, joint: { sent: true, grade: 5 }, homework: { sent: true, grade: 5 }, grade: { mark: 4, state: 'done', left: [], wait: [] } } });
      d.lessons = [L('js/13', 0), L('js/12', 100)];
      return new Response(JSON.stringify(d));
    };
  })();` });
  const go = (h) => evaluate(`(() => { location.hash = '#/${h}'; })()`);
  // нажать, подождать слово, отпустить запрос с обрывом: слово прежнее, кнопка снова работает
  const waits = async (sel, word) => {
    const at = () => evaluate(`(() => { const b = document.querySelector(${JSON.stringify(sel)}), r = b.getBoundingClientRect(); return [b.textContent, b.disabled, Math.round(r.width), Math.round(r.height)]; })()`);
    const was = await at();
    await evaluate(`document.querySelector(${JSON.stringify(sel)}).click()`);
    await sleep(800);
    assert.deepEqual(await at(), [word, true, was[2], was[3]], sel);
    await evaluate('window.__free()');
    assert.ok(await waitFor(`(() => { const b = document.querySelector(${JSON.stringify(sel)}); return b.textContent === ${JSON.stringify(was[0])} && !b.disabled; })()`), sel + ': надпись вернулась');
  };
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path, { teacher: false });
    assert.ok(await waitFor('document.querySelector("[data-goal-edit]")'));
    await evaluate('document.querySelector("[data-goal-edit]").click(); document.querySelector("#goal").value = "Своя цель"');
    await waits('#goalForm button.action', 'Сохраняю…');
    await evaluate('document.querySelector("#goalDlg").close()');
    await go('profile');
    assert.ok(await waitFor('document.querySelector("#rvForm")'));
    await evaluate('document.querySelector("#rv5").checked = true; document.querySelector("#rvText").value = "Всё хорошо"');
    await waits('#rvForm button', 'Отправляю…');
    await evaluate('document.querySelector("#rvText").value = ""');
    await go('lesson/js/13');
    assert.ok(await waitFor('document.querySelector("#lpParts .me-ask textarea")', 12000));
    assert.equal(await evaluate('document.querySelector(".me-lp-grade").textContent'), 'Оценка за урок: 4. Тест идёт в неё по первой попытке');
    await evaluate('document.querySelector("#lpParts .me-ask textarea").value = "Не выходит"');
    await waits('#lpParts .me-ask form button', 'Отправляю…');
    await go('lesson/js/12');
    assert.ok(await waitFor('document.querySelector(".me-lp-grade")?.textContent === "Оценка за урок: 4"'), 'пересдачи не было: лишних слов нет');
    await go('train/battles');
    assert.ok(await waitFor('document.querySelector("[data-challenge]")'));
    await waits('[data-challenge]', 'Жду…');
    await go('train');
    assert.ok(await waitFor('document.querySelector(".tr-card .action, [data-start]")'));
    await evaluate('document.querySelector("[data-start]")?.click()');
    await evaluate(`(() => { for (let i = 0; i < 12 && document.querySelector('#trGo')?.disabled; i++) document.querySelector('.tr-card [data-opt], .tr-card [data-line], .tr-card [data-pick]:not(:disabled)')?.click(); const t = document.querySelector('.tr-card textarea, .tr-card input'); if (t) { t.value = 'x'; t.dispatchEvent(new Event('input', { bubbles: true })); } })()`);
    await waits('#trGo', 'Проверяю…');
  } finally {
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await evaluate('localStorage.clear()');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 24.12, Кирилл: «Акк для родителя. Там должно быть - посещения, оплата, успеваемость». docs/SCENARIOS.md «Родитель входит по своему номеру»
ui('кабинет родителя: вход номером и 0000, свой пароль, переключатель двух детей, «доступ приостановлен», WhatsApp', async () => {
  const crm = await import('../../server/services/crm-events.js');
  const { getDb } = await import('../../server/db.js');
  const g = await call('POST', '/api/manager/groups', { title: 'UI родитель', position: 'js/14' });
  const ev = (id, code, name, extra = {}) => ({ id, type: 'student.sale', at: '2026-12-24T10:00:00Z', code, name, phone: null, status: 'paid', reason: null, ...extra });
  await crm.apply('students', 'student.sale', ev(900101, 'UiPa01', 'Асанова Айпери'));
  await crm.apply('students', 'student.sale', ev(900102, 'UiPa02', 'Бекова Бермет'));
  await crm.apply('students', 'student.sale.blocked', ev(900103, 'UiPa02', 'Бекова Бермет', { type: 'student.sale.blocked', reason: 'payment_overdue' }));
  await crm.apply('payments', 'payment.overdue', { id: 900105, type: 'payment.overdue', at: new Date().toISOString(), code: 'UiPa02', name: 'Бермет', phone: null, kind: 'overdue', days: 2, text: 'x', payment: { title: 'Месяц 4', amount: 10000, due: new Date(Date.now() - 2 * 864e5).toISOString().slice(0, 10) } });
  const ids = [(await call('POST', '/api/manager/accounts/codes/UiPa01/place', { groupId: g.id })).studentId, (await call('POST', '/api/manager/accounts/codes/UiPa02/place', { groupId: g.id })).studentId];
  assert.ok(ids.every(Boolean), 'оба ребёнка в группе');
  await (await getDb()).run('UPDATE students SET parent_phone = ? WHERE id IN (?, ?)', ['+996 700 444 333', ...ids]);
  const KEYS = ['mlp_me', 'mlp_acc', 'mlp_par', 'mlp_par_kid'];
  let keep = null;
  const fill = (sel, v) => evaluate(`(() => { const i = document.querySelector(${JSON.stringify(sel)}); i.value = ${JSON.stringify(v)}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  try {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await open('/me/', { teacher: false });
    keep = await evaluate(`JSON.stringify(${JSON.stringify(KEYS)}.map((k) => localStorage.getItem(k)))`);
    await evaluate(`${JSON.stringify(KEYS)}.forEach((k) => localStorage.removeItem(k))`);
    await cdp('Page.reload');
    assert.ok(await waitFor("document.querySelector('#enForm [name=login]')"), 'вход');
    // 02.01: то же поле входа на тесте урока и по QR (accountBox): номер родителя назван, ключ ученика не портится
    await evaluate("import('/app/core.js').then((m) => { document.body.innerHTML = m.accountBox(); m.wireAccountBox(() => {}); })");
    await fill('#accMail', '0700 444 333'); await fill('#accPass', '0000'); await tap('#accGo');
    assert.ok(await waitFor("/Это номер родителя/.test(document.querySelector('#accErr').textContent)"), 'сказано, что номер родителя');
    assert.deepEqual(await evaluate("[localStorage.getItem('mlp_acc'), !!document.querySelector('.acc-box a[href*=\"wa.me\"]')]"), [null, true], 'и ссылка менеджеру рядом');
    await cdp('Page.reload');
    assert.ok(await waitFor("document.querySelector('#enForm [name=login]')"), 'вход');
    await fill('#enForm [name=login]', '0700 444 333'); await fill('#enForm [name=password]', '0000');
    await tap('#enForm .action');
    assert.ok(await waitFor("location.pathname === '/parent/' && document.querySelector('#paPass')", 10000), 'номер родителя — кабинет родителя, сначала свой пароль');
    // 02.01: пустое поле, короткий пароль, «Показать пароль»; ошибка уходит, когда пароль правят
    const paErr = (re) => waitFor(`${re}.test(document.querySelector('#paErr').textContent)`);
    await tap('#paPass .action'); assert.ok(await paErr('/Введите пароль/'));
    await fill('#paPass [name=password]', '12345'); await tap('#paPass .action'); assert.ok(await paErr('/не короче 8/'));
    await fill('#paPass [name=password]', 'ui-mama-2026');
    assert.ok(await paErr('/^$/'), 'пароль правят: ошибки нет');
    await tap('#paSee'); assert.equal(await evaluate("document.querySelector('#paPass [name=password]').type"), 'text');
    await tap('#paPass .action');
    assert.ok(await waitFor("document.querySelectorAll('.pa-kids [data-kid]').length === 2 && /оплачено/.test(document.querySelector('#app').innerText)", 10000), 'двое детей, у первого оплачено');
    assert.equal(await evaluate("document.querySelector('.me-h1').innerText"), 'Асанова Айпери');
    assert.match(await evaluate("document.querySelector('#app').innerText"), /Успеваемость[\s\S]*Посещения и задания/);
    assert.match(await evaluate("[...document.querySelectorAll('a[href*=\"wa.me\"]')].map((a) => a.href).join()"), /wa\.me\/996990311113\?text=.*%D0%90%D1%81%D0%B0%D0%BD%D0%BE%D0%B2%D0%B0/, 'менеджеру в WhatsApp с именем ребёнка');
    // 25.12: первый ребёнок грузится медленно, родитель нажал второго: кнопка отвечает сразу, поздний ответ чужую страницу не ставит
    await evaluate(`(() => { const real = window.fetch; let n = 0; window.fetch = async (u, o) => { if (String(u).endsWith('/parent/child') && !n++) await new Promise((r) => setTimeout(r, 1200)); return real(u, o); }; })()`);
    await tap('.pa-kids [data-kid][aria-pressed="true"]');
    await tap('.pa-kids [data-kid]:not([aria-pressed="true"])');
    await sleep(1600);
    assert.ok(await waitFor("document.querySelector('.me-h1')?.innerText === 'Бекова Бермет' && /Доступ приостановлен/.test(document.querySelector('.callout.red')?.innerText || '')"), 'второй ребёнок: доступ приостановлен');
    assert.match(await evaluate("document.querySelector('.callout.red').innerText"), /просрочена оплата/);
    // 02.01: доступ закрыт и взнос просрочен: заплатившему родителю не говорим, что делать ничего не надо
    const pay = await evaluate("document.querySelector('.pa-mods').closest('.me-card').innerText");
    assert.match(pay, /Уже оплатили, а доступ закрыт: напишите менеджеру/); assert.doesNotMatch(pay, /можно не учитывать/);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'без прокрутки вбок');
    // устройство помнит родителя: /me/ сразу ведёт в его кабинет
    await open('/me/', { teacher: false });
    assert.ok(await waitFor("location.pathname === '/parent/' && document.querySelector('.pa-kids')"), 'запомненный вход родителя');
    // 02.01: взнос впереди: «оплачено» рядом нет, сказано, сколько осталось; пароль сменили на другом телефоне: причина, а не пустой вход
    const due = new Date(Date.now() + 3 * 864e5 + 6 * 36e5).toISOString().slice(0, 10);
    await crm.apply('payments', 'payment.reminder', { id: 900104, type: 'payment.reminder', at: new Date().toISOString(), code: 'UiPa01', name: 'Айпери', phone: null, kind: 'before', days: 3, text: 'x', payment: { title: 'Месяц 2', amount: 10000, due } });
    await evaluate(`localStorage.setItem('mlp_par_kid', ${JSON.stringify(ids[0])})`);
    await open('/parent/', { teacher: false });
    assert.ok(await waitFor("/осталось 3 дня/.test(document.querySelector('.pa-mods')?.innerText || '')"), 'сколько до срока');
    assert.equal(await evaluate("/оплачено/.test(document.querySelector('#app').innerText)"), false);
    await (await getDb()).run("UPDATE parent_accounts SET token = 'drugoy-klyuch-drugoy-klyuch' WHERE phone = '996700444333'");
    await tap('.pa-kids [data-kid]:not([aria-pressed="true"])');
    assert.ok(await waitFor("/пароль сменили/.test(document.querySelector('#app').innerText) && document.querySelector('a.action[href=\"/me/\"]')"), 'сказано, почему вход закрыт');
    assert.equal(await evaluate("localStorage.getItem('mlp_par')"), null);
    assert.deepEqual(errors(), []);
  } finally {
    if (keep) await evaluate(`(() => { const v = ${keep}; ${JSON.stringify(KEYS)}.forEach((k, i) => { if (v[i] === null) localStorage.removeItem(k); else localStorage.setItem(k, v[i]); }); })()`);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 24.12 (Кирилл: «дать ученику выбрать формат самому при первом входе считаю нужным»): вход по телефону и 0000 → свой пароль
// (раньше ученик в группе проскакивал этот шаг) → формат один раз → кабинет. Сценарий: docs/SCENARIOS.md «Ученик сам выбирает формат обучения»
ui('вход по телефону: свой пароль, затем формат обучения один раз, затем кабинет', async () => {
  const crm = await import('../../server/services/crm-events.js');
  const g = await call('POST', '/api/manager/groups', { title: 'UI формат', position: 'js/14' });
  await crm.apply('students', 'student.sale', { id: 900311, type: 'student.sale', at: '2026-12-24T10:00:00Z', code: 'Ui9Fm2', name: 'Жумабаева Алина', phone: '+996 555 909 101', status: 'paid', reason: null });
  await call('POST', '/api/manager/accounts/codes/Ui9Fm2/place', { groupId: g.id });
  let keep = null;
  try {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await open('/me/', { teacher: false });
    keep = await evaluate("JSON.stringify([localStorage.getItem('mlp_me'), localStorage.getItem('mlp_device'), localStorage.getItem('mlp_acc')])");
    const { a } = await call('POST', '/api/account/login', { login: '0555909101', password: '0000' });
    await evaluate(`localStorage.removeItem('mlp_me'); localStorage.setItem('mlp_acc', ${JSON.stringify(a)})`);
    await cdp('Page.reload');
    assert.ok(await waitFor("/вместо 0000/.test(document.querySelector('.en-q')?.innerText || '')"), 'сначала свой пароль, хотя ученик уже в группе');
    await evaluate("(() => { const i = document.querySelector('#enForm [name=password]'); i.value = 'alina-ui-2026'; i.dispatchEvent(new Event('input', { bubbles: true })); })()");
    await tap('#enForm .action');
    assert.ok(await waitFor("document.querySelectorAll('#enForm .en-mode input[name=mode]').length === 3"), 'потом формат: три варианта');
    assert.equal(await evaluate("[...document.querySelectorAll('#enForm .en-mode b')].map((b) => b.innerText).join(', ')"), 'В классе, Онлайн, Гибрид');
    assert.equal(await evaluate("!!document.querySelector('#enForm input[name=mode]:checked')"), false, 'ничего не выбрано заранее');
    assert.equal(await evaluate("document.activeElement?.name === 'mode'"), false, 'и фокус не на первом варианте: рамка фокуса похожа на выбор (25.12)');
    await tap('#enForm .action');
    assert.ok(await waitFor("/Выберите формат/.test(document.querySelector('#enMsg').innerText)"), 'не выбрал — просим выбрать');
    const box = "JSON.stringify([...document.querySelectorAll('#enForm .en-mode')].map((l) => { const r = l.getBoundingClientRect(); return [r.top, r.height]; }))";
    const before = await evaluate(box);
    await tap('#enForm .en-mode:nth-child(3)');
    assert.equal(await evaluate(box), before, 'выбор ничего не сдвигает');
    assert.ok(await evaluate("document.querySelector('#enForm .action').getBoundingClientRect().bottom <= innerHeight"), 'кнопка «Готово» на первом экране телефона');
    await tap('#enForm .action');
    assert.ok(await waitFor("localStorage.getItem('mlp_me') && !document.querySelector('#enForm .en-mode')"), 'выбрал — кабинет');
    const id = (await call('GET', `/api/manager/groups/${g.id}`)).students[0].id;
    assert.equal((await call('GET', `/api/manager/students/${id}`)).student.mode, 'hybrid');
    // 02.01: ссылка нового пароля открывается и там, где кабинет уже открыт; использованная говорит об этом сразу и ведёт ко входу
    const { path: link } = await call('POST', `/api/manager/accounts/${(await call('GET', `/api/manager/students/${id}`)).student.account?.id || (await (await (await import('../../server/db.js')).getDb()).get("SELECT id FROM student_accounts WHERE crm_code = 'Ui9Fm2'")).id}/reset`);
    await open(link, { teacher: false });
    assert.ok(await waitFor("document.querySelector('#enForm [name=password]')"), 'форма нового пароля, а не кабинет');
    await tap('#enForm .action');
    assert.equal(await evaluate("document.querySelector('#enErr_password').innerText"), 'Введите пароль', 'пустое поле: сказано сразу, под ним');
    await evaluate("(() => { const i = document.querySelector('#enForm [name=password]'); i.value = 'alina-ui-2027'; i.dispatchEvent(new Event('input', { bubbles: true })); })()");
    await tap('#enSee');
    assert.equal(await evaluate("document.querySelector('#enForm [name=password]').type"), 'text', 'набранное можно увидеть');
    await tap('#enForm .action');
    assert.ok(await waitFor("!!document.querySelector('.me-in') && location.search === ''"), 'новый пароль: кабинет');
    await open(link, { teacher: false });
    assert.ok(await waitFor("/больше не действует/.test(document.querySelector('.en-q')?.innerText || '')"), 'старая ссылка: сказано до ввода пароля');
    await tap('#enIn');
    assert.ok(await waitFor("!!document.querySelector('.me-in')"), 'отсюда есть выход');
    assert.deepEqual(errors(), []);
  } finally {
    if (keep) await evaluate(`(() => { const [me, dev, acc] = ${keep}; for (const [k, v] of [['mlp_me', me], ['mlp_device', dev], ['mlp_acc', acc]]) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } })()`);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 16.11 (Кирилл: «и для учеников тоже мини-обучение, когда открывают, чтобы объяснялось всё»): ученик открыл урок по ссылке
// группы — после входа по коду (не поверх окна входа) подсказки по шагам; второй раз сами не всплывают; «?» у имени — снова
ui('ученик: подсказки при первом открытии урока — после входа, по шагам; потом не всплывают; «?» у имени — снова', async () => {
  await open(`/js/14/?live=${seed.code}&tours=on`, { teacher: false });
  await evaluate("localStorage.removeItem('mlp_device'); localStorage.removeItem('ml_tour_seen')");
  await open(`/js/14/?live=${seed.code}&tours=on`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('#attMail')"), 'сначала вход');
  await new Promise((r) => setTimeout(r, 1800));
  assert.equal(await evaluate('!!document.querySelector(".tour")'), false, 'поверх окна входа подсказок нет');
  await bindByPin(seed.code, seed.pin);
  assert.ok(await waitFor('/Это урок вашей группы/.test(document.querySelector(".tour-tip b")?.textContent || "")', 8000), 'подсказки после входа');
  const titles = [];
  for (let i = 0; i < 10 && await evaluate('!!document.querySelector(".tour")'); i++) {
    titles.push(await evaluate('document.querySelector(".tour-tip b").textContent'));
    await evaluate('document.querySelector(".tour-next").click()');
  }
  assert.ok(titles.includes('Ваша отметка'), titles.join(' | '));
  assert.ok(titles.includes('Голосования и «Как думаете»'), titles.join(' | '));
  assert.equal(await evaluate('!!document.querySelector(".tour")'), false, '«Понятно» закрывает');
  await open(`/js/14/?live=${seed.code}&tours=on`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('.att-chip [data-a=help]')"), '«?» у имени');
  await new Promise((r) => setTimeout(r, 2500));
  assert.equal(await evaluate('!!document.querySelector(".tour")'), false, 'второй раз сами не всплывают');
  await evaluate("document.querySelector('.att-chip [data-a=help]').click()");
  assert.ok(await waitFor('document.querySelector(".tour .tour-tip")'), '«?» показывает снова');
  await evaluate('document.querySelector(".tour-skip").click()');
  assert.deepEqual(errors(), []);
});

// 15.11 (снимок «Успеваемость» группы 15): страница уходила за правый край — широкая таблица раздвигала сетку страницы;
// цифры сверху и в «Программе и аналитике» повторялись
// 20.11 (docs/UX.md 3.5): «Успеваемость» разобрана — программа и тесты во вкладке «Уроки», «Нужно внимание» — своя вкладка «Внимание»
ui('группа: широкая таблица не выводит страницу за край; программа во вкладке «Уроки» не повторяет цифры сверху', async () => {
  await open(`/teacher/groups/${seed.g.id}`);
  // 22.11 (docs/UX.md §5т): без плиток, вкладок и «Программы и аналитики» (повторяла список уроков)
  assert.ok(await waitFor('document.querySelector("#gLessons #pgList")'));
  assert.equal(await evaluate('document.querySelectorAll("[data-gtab], .gh-kpi, #pgCard").length'), 0, 'без вкладок, плиток и повторов');
  assert.match(await evaluate('document.querySelector(".lp-crumbs").innerText'), /Группы/);
  await tap('#gStudents [data-seg=tests]');
  // как журнал тестов на 40 учеников и 30 уроков
  await evaluate(`(() => { const d = document.createElement('section'); d.className = 'card'; d.innerHTML = '<div class="table-wrap"><table class="t"><tr>' + '<td style="min-width:120px">урок</td>'.repeat(30) + '</tr></table></div>'; document.querySelector('[data-gpane=progress]').append(d); })()`);
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'страница по ширине экрана, таблица листается внутри');
  assert.deepEqual(errors(), []);
});

// 16.11: ссылка «к слайду» из теста урока — /html/12/#media; раньше открывалась обложка (презентация понимала только номер)
ui('презентация: #media — открывается слайд с этой темой, а не обложка', async () => {
  await open('/html/12/#media'); // ученику без ссылки урок закрыт — открываем как преподаватель
  // тот же поиск, что в движке (fromHash): сначала по id, потом по метке, потом по разделу
  const S = lessonSlides('html/12'), want = ['id', 'tag', 'section'].map((f) => S.findIndex((x) => String(x[f] || '').toLowerCase() === 'media')).find((i) => i >= 0) + 1;
  assert.ok(want > 1 && await waitFor(`/^0?${want}\\b/.test(document.getElementById("slideCounter")?.textContent || "")`), 'слайд ' + want + ': ' + await evaluate('location.href + " | " + document.body.innerText.slice(0, 160)'));
  assert.deepEqual(errors(), []);
});

// 18.11: «Заполните пропуски» в HTML-уроке — решение-разметка заменяет страницу (pageOpen); раньше движок вставлял ответ
// только как CSS, и форма не менялась. Под формой браузер сам пишет, что уйдёт на сервер и почему не отправится
ui('презентация: пропуски с живой формой — до решения и после', async () => {
  const sent = 'document.querySelector(".try-page iframe")?.contentDocument?.querySelector(".sent")?.innerText || ""';
  await open('/html/13/#15'); // 27.11: две демонстрации урока убраны, «Почта и телефон» стала 15-й
  // одно ожидание на всё условие: слайд может перерисоваться между двумя чтениями
  assert.ok(await waitFor(`/уйдёт на сервер[\\s\\S]*email=aigul@/i.test(${sent})`), 'до решения: ' + await evaluate(sent));
  await open('/html/13/?open#15');
  assert.ok(await waitFor(`/не отправится[\\s\\S]*неполный адрес[\\s\\S]*пустое обязательное поле/i.test(${sent})`), 'после решения: ' + await evaluate(sent));
  assert.deepEqual(errors(), []);
});

// 16.11 (Кирилл: «при открытии меню очень лагает»): под меню размывалась вся презентация (backdrop-filter на весь экран
// и на панели) — замер: первый кадр открытия 183 мс вместо 17. Под меню и у боковых панелей — без размытия
// 26.12 (Кирилл на уроке: «был момент, где не работал следующий шаг»): репетиция — все презентации, каждый слайд с шагами до последнего.
// Кнопка видна и не перекрыта, каждый шаг меняет слайд, на последнем кнопка выключена, ошибок JavaScript нет
test('репетиция: во всех уроках «Следующий шаг» доходит до конца', { skip: !CHROME && 'нет Chrome (CHROME_PATH)', timeout: 900_000 }, async () => {
  const ids = fs.readdirSync(path.join(ROOT, 'course')).flatMap((t) => /^(start|html|htmlx|git|js|ts|react|node|nest|plus)$/.test(t) ? fs.readdirSync(path.join(ROOT, 'course', t)).filter((n) => fs.existsSync(path.join(ROOT, 'course', t, n, 'lesson.js'))).map((n) => t + '/' + n) : []).filter((id) => !process.env.REHEARSE || process.env.REHEARSE.split(',').includes(id)); // REHEARSE=react/03 — только эти уроки
  const bad = []; let steps = 0;
  const [n, v] = cookie.split('=');
  await cdp('Network.setCookie', { name: n, value: v, url: base });
  for (const id of ids) {
    events.length = 0;
    await cdp('Page.navigate', { url: base + '/' + id + '/' });
    if (!await waitFor(`location.pathname === '/${id}/' && document.body.classList.contains('is-teacher') && window.__deckReady`)) { bad.push(id + ': не открылся'); continue; }
    const r = await evaluate(`(async () => {
      const bad = [], next = () => document.querySelector('#stage [data-action="next-step"]') || document.querySelector('[data-action="next-step"]'); let n = 0;
      closeOverlays();
      for (let i = 0; i < slides.length; i++) {
        go(i); await new Promise((r) => setTimeout(r, 10));
        const m = maxStep(slides[i]), where = 'слайд ' + (i + 1) + ' (' + slides[i].type + ')';
        for (let k = 0; k < m; k++) {
          const b = next(), was = stage.innerHTML; n++;
          if (b) {
            if (b.disabled) { bad.push(where + ': выключена на шаге ' + (k + 1) + ' из ' + (m + 1)); break; }
            const x = b.getBoundingClientRect(), e = document.elementFromPoint(x.x + x.width / 2, x.y + x.height / 2);
            if (!b.contains(e)) bad.push(where + ', шаг ' + (k + 1) + ': кнопка перекрыта или за экраном');
            b.click();
          } else stepBy(1);
          if (stage.innerHTML === was) bad.push(where + ', шаг ' + (k + 2) + ': слайд не изменился');
        }
        if (next() && !next().disabled) bad.push(where + ': после последнего шага кнопка ещё включена');
      }
      return { bad, n };
    })()`);
    if (!r) { bad.push(id + ': репетиция прервалась'); continue; }
    steps += r.n; bad.push(...r.bad.map((x) => id + ' ' + x), ...errors().map((x) => id + ' ошибка: ' + x));
  }
  if (!process.env.REHEARSE) assert.ok(ids.length > 80 && steps > 1500, `уроков ${ids.length}, шагов ${steps}`);
  assert.deepEqual(bad, []);
});

// 02.01: страница урока показывала «Практика: автопроверка» только у HTML, Git, JavaScript и TypeScript. Во втором месяце HTML, React и NestJS
// преподаватель не видел, кто сдал практику и где застрял
ui('кабинет: «Практика: автопроверка» видна у уроков всех направлений', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI практика второго месяца', students: 'Асанова Айгерим', position: 'js/14' });
  const db = await (await import('../../server/db.js')).getDb();
  const sid = g.students[0].id;
  for (const id of ['htmlx/15', 'react/03']) {
    await db.run(`INSERT INTO practice_attempts (id, who, group_id, student_id, lesson_id, part, done, total, ok_steps, first_bad, notes, files_hash, at)
      VALUES (?, ?, ?, ?, ?, 'joint', 2, 6, '[1,2]', 3, 0, 'x', ?)`, ['ui-' + id, sid, g.id, sid, id, Date.now()]);
    await open('/teacher/l/' + id + '?g=' + g.id);
    assert.ok(await waitFor(`/2 из 6.*шаг 3/.test(document.querySelector('#lpPrac')?.textContent || '')`), id + ': видно, кто сдал и где застрял: ' + await evaluate('location.href'));
  }
});

// 27.12: тот же прогон глазами ученика: учитель проходит урок, телефон в трансляции получает каждое его нажатие.
// Урок у ученика приходит без ответов (lesson-access.js), поэтому сломаться может только у него, а учитель этого не увидит.
// REHEARSE=js/14 — один урок
test('репетиция: во всех уроках телефон ученика показывает каждый шаг учителя', { skip: !CHROME && 'нет Chrome (CHROME_PATH)', timeout: 900_000 }, async () => {
  const ids = fs.readdirSync(path.join(ROOT, 'course')).flatMap((t) => /^(start|html|htmlx|git|js|ts|react|node|nest|plus)$/.test(t) ? fs.readdirSync(path.join(ROOT, 'course', t)).filter((n) => fs.existsSync(path.join(ROOT, 'course', t, n, 'lesson.js'))).map((n) => t + '/' + n) : []).filter((id) => !process.env.REHEARSE || process.env.REHEARSE.split(',').includes(id));
  const bad = []; let shown = 0;
  try {
    for (const id of ids) {
      const room = await call('POST', '/api/live/create', { lesson: id });
      await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0, seq: 1 } });
      await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 720, deviceScaleFactor: 1, mobile: false });
      await cdp('Network.clearBrowserCookies');
      const [n, v] = cookie.split('=');
      await cdp('Network.setCookie', { name: n, value: v, url: base });
      const ready = (who) => waitFor(`location.pathname === '/${id}/' && window.__deckReady && document.body.classList.contains('is-teacher') === ${who}`);
      await cdp('Page.navigate', { url: `${base}/${id}/?live=${room.code}` });
      if (!await ready(true)) { bad.push(id + ': учителю не открылся'); continue; }
      const snaps = await evaluate(`(() => {
        closeOverlays(); clearTimeout(livePushTimer);
        const out = [], snap = () => out.push(JSON.parse(JSON.stringify({ ...liveSnapshot(), mode: 'live' })));
        const press = (q) => { const b = stage.querySelector(q); if (b && !b.disabled) { b.click(); snap(); } };
        for (let i = 0; i < slides.length; i++) {
          go(i); snap();
          for (let k = maxStep(slides[i]); k > 0; k--) { stepBy(1); snap(); }
          press('[data-action="answer"]'); press('[data-action="try-open"]'); press('[data-action="guess-all"]'); // открыть ответы, как на уроке
          for (let k = 0, n = stage.querySelectorAll('[data-action="bug-pick"]').length; k < n; k++) { stage.querySelectorAll('[data-action="bug-pick"]')[k]?.click(); press('[data-action="bug"]'); }
        }
        return out;
      })()`);
      if (!snaps) { bad.push(id + ': у учителя не собрались шаги'); continue; }
      await cdp('Network.clearBrowserCookies');
      await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
      events.length = 0;
      await cdp('Page.navigate', { url: `${base}/${id}/?live=${room.code}` });
      if (!await ready(false) || !await waitFor('liveModeSeen === "live"')) { bad.push(id + ': ученику не открылся'); continue; }
      const r = await evaluate(`(async (snaps) => {
        const bad = [], letters = (v) => v.replace(/[^\\p{L}\\p{N}]/gu, '').toLowerCase(), far = Date.now() + 1e9; let was = '', wasSlide = -1;
        for (let k = 0; k < snaps.length; k++) {
          const x = snaps[k], where = 'слайд ' + (x.slide + 1) + ' (' + slides[x.slide].type + '), нажатие ' + (k + 1);
          try { liveHandle({ ...x, seq: far + k }); } catch (e) { bad.push(where + ': ' + e.message); continue; }
          await new Promise((r) => setTimeout(r, 0));
          const t = stage.innerText.trim();
          if (current !== x.slide) bad.push(where + ': открыт другой слайд');
          if (new Blob([JSON.stringify(x)]).size > 48_000) bad.push(where + ': состояние ' + Math.round(new Blob([JSON.stringify(x)]).size / 1024) + ' КБ, сервер принимает до 64');
          if (t.length < 3 && !stage.querySelector('img,svg,video,canvas')) bad.push(where + ': пусто');
          if (/undefined|\\[object |\\bNaN\\b/.test(t) && !/undefined|\\[object |\\bNaN\\b/.test(JSON.stringify(L))) bad.push(where + ': в тексте ' + t.match(/.{0,30}(undefined|\\[object |NaN).{0,30}/)?.[0]);
          // учитель открыл ответ — он есть у ученика (хотя бы один из открытых: в «Угадай» и «Багах» на экране один за раз)
          const a = x.ans, open = !a ? [] : [a.explain, a.answer, a.answerNotes, ...(a.guess?.items || []).filter(Boolean).flat(), ...(a.bugs || []).filter(Boolean).flatMap((b) => [b.good, b.why])].filter((v) => typeof v === 'string' && v.trim());
          const page = letters(stage.textContent), parts = open.flatMap((v) => [...v.split('\\n'), ...v.split(/<[^>]*>|[\`*\\n]/)]).map(letters).filter((v) => v.length > 3 || open.length === 1 && v);
          if (parts.length && !parts.some((v) => page.includes(v))) bad.push(where + ': ответ учителя не показан');
          const over = document.documentElement.scrollWidth - document.documentElement.clientWidth;
          if (over > 1) bad.push(where + ': шире телефона на ' + over);
          if (wasSlide === x.slide && was === stage.innerHTML) bad.push(where + ': у учителя шаг, у ученика ничего не изменилось');
          was = stage.innerHTML; wasSlide = x.slide;
        }
        return bad;
      })(${JSON.stringify(snaps)})`);
      if (!r) { bad.push(id + ': прогон у ученика прервался'); continue; }
      shown += snaps.length; bad.push(...r.map((x) => id + ' ' + x), ...errors().map((x) => id + ' ошибка: ' + x));
    }
  } finally {
    await evaluate('sessionStorage.clear()'); // вкладка помнит трансляцию каждого урока: следующие тесты открывали бы урок «идущим» (27.12)
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  if (!process.env.REHEARSE) assert.ok(ids.length > 80 && shown > 3000, `уроков ${ids.length}, шагов ${shown}`);
  assert.deepEqual(bad, []);
});

ui('презентация: меню открывается без размытия всего экрана (иначе рывок)', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI меню быстро', students: '', position: 'js/21' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id });
  await open(`/js/21/?live=${room.code}`);
  assert.ok(await waitFor('document.querySelector("#menuBtn")'));
  await evaluate('document.getElementById("menuBtn").click()');
  assert.ok(await waitFor('!document.getElementById("menuOverlay").hidden'));
  const f = await evaluate(`['.overlay-shade', '.menu-panel'].map((q) => { const c = getComputedStyle(document.querySelector('#menuOverlay ' + q)); return q + ':' + (c.backdropFilter || c.webkitBackdropFilter); }).join(' ')`);
  assert.equal(f, '.overlay-shade:none .menu-panel:none', f);
  assert.deepEqual(errors(), []);
});

// 15.11 (просьба преподавателя): вверху презентации — только «Начать трансляцию» и «☰ Меню»; действия — в меню справа с пояснениями
ui('презентация: вверху «Начать трансляцию» и «Меню»; меню справа — кнопки с пояснениями, M открывает и закрывает', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI меню', students: '', position: 'js/21' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id });
  await open(`/js/21/?live=${room.code}`);
  assert.ok(await waitFor('document.querySelector("#liveReadyGo") && document.querySelector("#menuBtn")'), 'вверху «Начать трансляцию» и «Меню»');
  assert.equal(await evaluate('document.querySelectorAll("#hud .hud-btn").length'), 1, 'вверху одна кнопка — «Меню»');
  await evaluate('document.getElementById("menuBtn").click()');
  assert.ok(await waitFor('!document.getElementById("menuOverlay").hidden'), 'меню открылось');
  const text = await evaluate('document.querySelector(".menu-panel").innerText');
  for (const t of ['Урок группы', 'На проектор', 'Второй экран', 'Поля для проектора', 'Все слайды', 'Заметки к слайду']) assert.match(text, new RegExp(t), t);
  assert.match(text, /Только для вас: заметки/, 'у кнопок пояснения');
  assert.match(await evaluate('document.getElementById("menuLive").innerText'), /Урок ещё не начат/, 'сверху меню — состояние урока');
  assert.equal(await evaluate('getComputedStyle(document.getElementById("liveReady")).display'), 'none', 'плашка не лежит поверх меню');
  for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'm', code: 'KeyM', windowsVirtualKeyCode: 77 });
  assert.ok(await waitFor('document.getElementById("menuOverlay").hidden'), 'M закрывает меню');
  assert.deepEqual(errors(), []);
});

// 15.11 (Кирилл: «во время трансляции всё мешает»): у ученика плашки — в верхней панели, слайд под панелью (не перекрыт);
// тема — в панели, внизу её нет
ui('ученик на трансляции: слайд на весь экран, плашка в углу', async () => {
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  await evaluate(`localStorage.setItem('mlp_device', 'ui-panel'); localStorage.removeItem('ml_skip')`);
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  if (await waitFor('document.querySelector("#attMail")', 4000)) await bindByPin(seed.code, seed.g.students[1].pin);
  // «чистый слайд» (выбор преподавателя 15.11): слайд на весь экран, плашка ученика — в углу, «таблетка» управления — снизу
  assert.ok(await waitFor('document.querySelector("#tbMe .att-chip") && document.querySelector("#topbar #liveBadge")', 10000), 'плашка ученика в углу, состояние урока — в «таблетке»');
  assert.equal(await evaluate('document.querySelector(".viewport").getBoundingClientRect().top'), 0, 'слайд на весь экран — полос нет');
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".deck > .bar")).display'), 'none', 'нижней полосы нет');
  assert.ok(await evaluate('!!document.querySelector("#topbar #themeToggle")'), 'тема — в «таблетке»');
  assert.deepEqual(errors(), []);
});

// 15.11 (Кирилл: «плашка двигается как ненормальная от смены темы», «при переключении смещаются элементы»):
// «таблетка» одной ширины на разных слайдах; смена темы у ученика не дёргает «слайды идут за преподавателем»
ui('«таблетка» не меняет ширину при листании; смена темы не дёргает плашку трансляции', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI таблетка', students: '', position: 'js/21' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  await open(`/js/21/?live=${room.code}#1`);
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 400, y: 300 });
  assert.ok(await waitFor('document.getElementById("topbar").getBoundingClientRect().width > 100'));
  const widths = [];
  for (let i = 0; i < 4; i++) {
    widths.push(Math.round(await evaluate('document.getElementById("topbar").getBoundingClientRect().width')));
    for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
    await new Promise((r) => setTimeout(r, 300));
  }
  assert.equal(new Set(widths).size, 1, 'ширина «таблетки» одна: ' + widths.join(', '));
  // ученик: нажал «тема» — плашка трансляции не вздрагивает
  await open(`/js/21/?live=${room.code}`, { teacher: false });
  if (await waitFor('document.querySelector("#attName")', 4000)) { await evaluate('document.querySelector("#attName").value = "Тестов Тест"'); await tap('#attOk'); }
  assert.ok(await waitFor('document.getElementById("liveBadge")', 8000));
  await evaluate('document.getElementById("liveBadge").classList.remove("nudge")');
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 500, y: 500 });
  await new Promise((r) => setTimeout(r, 1700)); // «подсказка» после входа уже не мигает
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 520, y: 500 });
  await tap('#themeToggle'); // настоящее нажатие мышью
  await new Promise((r) => setTimeout(r, 200));
  assert.equal(await evaluate('document.getElementById("liveBadge").classList.contains("nudge")'), false, 'тема не дёргает плашку');
  assert.deepEqual(errors(), []);
});

// 15.11 (Кирилл: «таблетка перекрывает уведомление и подсказку, кнопка плохо выглядит»): уведомления — сверху;
// у кнопок «таблетки» нет системных подсказок (title) — свои, над ней; режим урока — переключатель «Объяснение | Практика»
ui('«таблетка»: уведомления сверху, свои подсказки, переключатель «Объяснение | Практика»', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI режим', students: '', position: 'js/21' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  await open(`/js/21/?live=${room.code}`);
  assert.ok(await waitFor('document.querySelector(".seg2 [data-m=live][aria-checked=true]")', 10000), 'включено «Объяснение»');
  assert.equal(await evaluate('document.querySelectorAll("#topbar [title]").length'), 0, 'системных подсказок нет');
  await evaluate('document.getElementById("toast").classList.add("visible")');
  const r = await evaluate('(() => { const t = document.getElementById("toast").getBoundingClientRect(), d = document.getElementById("topbar").getBoundingClientRect(); return { toast: t.bottom, dock: d.top }; })()');
  assert.ok(r.toast < r.dock, 'уведомление выше «таблетки»: ' + JSON.stringify(r));
  await evaluate('document.querySelector(".seg2 [data-m=free]").click()');
  assert.ok(await waitFor('document.querySelector(".seg2 [data-m=free][aria-checked=true]")', 8000), 'переключилось на «Практику»');
  assert.deepEqual(errors(), []);
});

// 15.11: подсказка отрезка прогресса — как обычно над отрезком; выше только если под ней видна «таблетка»
ui('подсказка прогресса: у края — над отрезком, под «таблеткой» — выше неё', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI прогресс', students: '', position: 'js/21' });
  await call('POST', '/api/live/create', { lesson: 'js/21', group: g.id });
  await open('/js/21/#1');
  const hoverSeg = async (which) => {
    const p = await evaluate(`(() => { const s = [...document.querySelectorAll('#progBar .seg')]; const e = ${which === 'edge' ? 's[s.length - 1]' : "s.find((x) => { const a = x.getBoundingClientRect(), b = document.getElementById('topbar').getBoundingClientRect(); return a.left > b.left && a.right < b.right; })"}; const r = e.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.bottom - 2 }; })()`);
    await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y });
    await new Promise((r) => setTimeout(r, 200));
    return evaluate("document.getElementById('progBar').classList.contains('tip-high')");
  };
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 700, y: 400 });
  assert.equal(await hoverSeg('edge'), false, 'у края — подсказка как обычно');
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 700, y: 400 });
  assert.equal(await hoverSeg('mid'), true, 'под «таблеткой» — выше неё');
  assert.deepEqual(errors(), []);
});

// 15.11 (Кирилл: «таблетка перекрывает важное»): слайд — выше «таблетки», они не пересекаются
ui('слайд выше «таблетки»: кнопки слайда не перекрыты', async () => {
  await open('/js/21/#1');
  await cdp('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 600, y: 300 });
  const r = await evaluate("(() => { const d = document.querySelector('.deck').getBoundingClientRect(), k = document.getElementById('topbar').getBoundingClientRect(); return { deck: d.bottom, dock: k.top }; })()");
  assert.ok(r.deck <= r.dock + 1, 'низ слайда выше «таблетки»: ' + JSON.stringify(r));
  assert.deepEqual(errors(), []);
});

// 15.11: фон под «таблеткой» и вокруг слайда — цвета слайда (светлая и тёмная тема)
ui('фон вокруг слайда — того же цвета, что слайд', async () => {
  for (const theme of ['light', 'dark']) {
    await open('/js/21/#1');
    await evaluate(`localStorage.setItem('metalabs-theme', '${theme}')`);
    await open('/js/21/#1');
    const c = await evaluate("[getComputedStyle(document.body).backgroundColor, getComputedStyle(document.querySelector('.deck')).backgroundColor]");
    assert.equal(c[0], c[1], theme + ': фон страницы = фон слайда');
  }
});

// 15.11 (запрос преподавателя: «полная информация, кто понимает, куда тыкал»): «После урока» — ученики × вопросы;
// ученик — «Мои ответы»: что нажимал, верный ответ, объяснение
ui('голосования: у преподавателя — разбор «ученики × вопросы», у ученика — «Мои ответы»', async () => {
  const { lessonPlan } = await import('../../server/services/pace.js');
  const q = lessonPlan('js/02').slides.filter((s) => s.type === 'quiz').map((s) => s.i).slice(-1)[0];
  const { code, g } = await js02Room(), st = g.students[0];
  await call('POST', `/api/live/${code}/go`, { state: { slide: q } });
  await call('POST', `/api/live/${code}/beat`, { device: 'pv-dev', pin: st.pin, visible: true });
  await call('POST', `/api/live/${code}/poll/start`, { slide: q, correct: 0, seconds: 60, round: 1 });
  await call('POST', `/api/live/${code}/poll/answer`, { device: 'pv-dev', slide: q, choice: 1 });
  await call('POST', `/api/live/${code}/poll/answer`, { device: 'pv-dev', slide: q, choice: 0 });
  await call('POST', `/api/live/${code}/poll/close`, { slide: q, force: true });
  await open(`/teacher/l/js/02?g=${g.id}`);
  await tap('[data-tab=after]');
  assert.ok(await waitFor('document.querySelector("#lpPollsCard:not([hidden]) .pv-table .pv-fixed")', 10000), 'разбор: «исправился»');
  assert.match(await evaluate('document.querySelector(".pv-fixed").title'), /нажимал: B → A/);
  // ученик на том же уроке
  await open(`/js/02/?live=${code}`, { teacher: false });
  await evaluate("localStorage.setItem('mlp_device', 'pv-dev')");
  await open(`/js/02/?live=${code}`, { teacher: false });
  assert.ok(await waitFor('document.querySelector(".att-chip [data-a=my]")', 12000), 'кнопка «Мои ответы»');
  await tap('.att-chip [data-a=my]');
  assert.ok(await waitFor(`document.querySelector(".att-my")?.innerText.includes("Вы: " + mlLetter(${q}, 1) + " → " + mlLetter(${q}, 0))`), 'путь ответа теми буквами, что на слайде');
  assert.match(await evaluate('document.querySelector(".att-my").innerText'), /сначала нет, потом верно/);
  assert.deepEqual(errors(), []);
});

// 15.11: сводка «ученик на уроке» — на странице урока и ученика; личная страница ученика и родителя (/me/) с телефона;
// у ученика в «Моих ответах» — «Все мои уроки»
ui('сводка «ученик на уроке» и личная страница ученика и родителя', async () => {
  const st = seed.g.students[0];
  await open(`/teacher/l/js/14?g=${seed.g.id}`);
  await tap('[data-tab=after]');
  assert.ok(await waitFor('document.querySelector("#lpSumCard:not([hidden]) .sm-table tbody tr")', 10000), 'сводка на странице урока');
  await open(`/teacher/students/${st.id}`);
  assert.ok(await waitFor('/по каждому: был ли/.test(document.body.innerText)', 10000), 'сводка на странице ученика');
  const link = await call('POST', `/api/teacher/students/${st.id}/report-link`, {});
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path + '#/path', { teacher: false }); // уроки — в разделе «Путь» (docs/UX.md §5б2)
    assert.ok(await waitFor('/Мои уроки/.test(document.body.innerText) && document.querySelector(".me-st")', 10000), 'личная страница');
    assert.match(await evaluate('document.title'), new RegExp(st.lastName));
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'без горизонтальной прокрутки');
    assert.deepEqual(errors(), []);
    // 21.11: кабинет на телефоне — нижняя панель: все разделы в экране (единая шкала шрифтов раздвинула её — «Программа курса» уехала за край); 26.11: разделов 6, «Сотрудники» в меню профиля
    await open('/teacher/');
    assert.ok(await waitFor('document.querySelectorAll(".shell nav a").length === 5 && document.querySelector("#pairs, #now")'), 'кабинет на телефоне');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell nav a")].filter((a) => a.getBoundingClientRect().right > innerWidth + 1 || a.getBoundingClientRect().left < 0).map((a) => a.innerText)'), [], 'нижняя панель: все разделы в экране');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'кабинет: без горизонтальной прокрутки');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  // ученик: «Мои ответы» → «Все мои уроки» (устройство pv-dev привязано в тесте голосований)
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  await evaluate("localStorage.setItem('mlp_device', 'pv-dev')");
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  if (await waitFor('document.querySelector(".att-chip [data-a=my]")', 12000)) {
    await tap('.att-chip [data-a=my]');
    assert.ok(await waitFor('[...document.querySelectorAll(".att-card a")].some((a) => /Все мои уроки/.test(a.textContent) && /\\/me\\/\\?k=/.test(a.getAttribute("href")))'), 'ссылка на все уроки');
  }
});

// 19.11 (Кирилл: «Нужно внимание 20 — Айтимбеков Адилет, Байдалиева Алия и ещё 18» — не понятно, в чём проблема):
// сценарий docs/SCENARIOS.md «Нужно внимание»: карточка → причина у каждого; «Написать» — текст правится, ссылка WhatsApp
// родителю с этим текстом; «Заметка / отложить» → ученик уходит в «Отложены» с заметкой
ui('нужно внимание: причина, «Написать» с правкой текста, заметка и «отложить»', async () => {
  const att = await import('../../server/services/attendance.js');
  const { getDb } = await import('../../server/db.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'UI внимание', students: 'Асанова Алина\nБекова Айпери', position: 'js/14' });
  const st = Object.fromEntries(g.students.map((x) => [x.lastName, x]));
  await (await getDb()).run('UPDATE students SET parent_phone = ?, enrolled_at = ? WHERE id = ?', ['996700111222', Date.now(), st['Бекова'].id]);
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  const t0 = Date.now();
  for (let t = 0; t <= 40 * 60_000; t += 30_000) {
    if (t % 60_000 === 0) await att.teacherSeen(room.code, '10.0.0.1', t0 + t);
    await att.beat(room.code, { device: 'ui-care', pin: st['Асанова'].pin, visible: true }, '10.0.0.1', t0 + t);
  }
  await att.teacherStop(room.code, t0 + 40 * 60_000);

  await open(`/teacher/groups/${g.id}`);
  assert.ok(await waitFor('/Нужно внимание\\s*1/.test(document.querySelector("#gStudents [data-seg=care]")?.innerText || "")'), 'у учеников — «Нужно внимание 1»');
  await tap('#gStudents [data-seg=care]');
  assert.ok(await waitFor('!document.querySelector("[data-gpane=care]").hidden && /присутствие 0%/.test(document.querySelector("#careCard").innerText)'), 'вкладка «Внимание» — список с причинами');
  // 21.11 (docs/UX.md §5г): яркая кнопка на экране одна (шапка группы — «Начать урок»); шрифты — только из шкалы
  assert.equal(await evaluate(`[...document.querySelectorAll('a, button')].filter((b) => b.checkVisibility() && getComputedStyle(b).backgroundColor === getComputedStyle(document.documentElement).getPropertyValue('--brand').trim().replace(/^#(..)(..)(..)$/, (m, r, g, b) => 'rgb(' + [r, g, b].map((x) => parseInt(x, 16)).join(', ') + ')')).length`), 1, 'одна яркая кнопка на вкладке «Внимание»');
  const sizes = await evaluate(`[...new Set([...document.querySelectorAll('main *')].filter((e) => e.checkVisibility() && [...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())).map((e) => parseFloat(getComputedStyle(e).fontSize)))].sort((a, b) => a - b)`);
  assert.deepEqual(sizes.filter((x) => ![12, 13, 14, 16, 18, 28, 40].includes(x)), [], 'размеры шрифта вне шкалы: ' + sizes);
  await tap(`#careCard [data-care-write="${st['Бекова'].id}"]`);
  assert.ok(await waitFor('/Бекова Айпери.*присутствие 0%/.test(document.querySelector("#careText")?.value || "")'), 'готовый текст родителю');
  assert.ok(await evaluate('!!document.querySelector("[name=careTo][value=parent]:checked")'), 'у ученицы номера нет — сразу родителю');
  await tap('[name=careTo][value=student]');
  assert.ok(await waitFor('/^Айпери, здравствуйте/.test(document.querySelector("#careText").value) && document.querySelector("#careWa").classList.contains("hidden")'), 'ученице: свой текст, ссылки нет — номера нет');
  await tap('[name=careTo][value=parent]');
  await evaluate('(() => { const t = document.querySelector("#careText"); t.value = "Здравствуйте! Айпери не было на уроке."; t.dispatchEvent(new Event("input")); })()');
  assert.equal(await evaluate('document.querySelector("#careWa").href'), 'https://wa.me/996700111222?text=' + encodeURIComponent('Здравствуйте! Айпери не было на уроке.'));
  await tap('.overlay [data-r="0"]');
  await tap(`#careCard [data-care-note="${st['Бекова'].id}"]`);
  assert.ok(await waitFor('document.querySelector("#careNoteText")'));
  await evaluate('document.querySelector("#careNoteText").value = "Улетела в Россию"; document.querySelector("#careUntil").value = "7"');
  await tap('.overlay [data-r="1"]');
  assert.ok(await waitFor('/Отложены: 1/.test(document.querySelector("#careCard")?.innerText || "") && /Никого/.test(document.querySelector("#careCard").innerText)'), 'ушла в «Отложены»: ' + await evaluate('document.querySelector("#careCard")?.innerText'));
  assert.match(await evaluate('document.querySelector("#careCard details").textContent'), /Улетела в Россию/);
  assert.deepEqual(errors(), []);
});

// 15.11: «Скопировать ключ для помощника» — видна и у группы без ссылок анкеты (иначе помощнику нечем войти)
// 20.11 (Кирилл: «чтобы всё было легко»): найти ученика по всем группам — поле в шапке, «/» к нему, Enter — карточка ученика
ui('поиск ученика в шапке: имя → группа и карточка; номер родителя → кнопка «Родителю»', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI поиск', students: 'Жумабаева Нурайым', position: 'js/14' });
  const { getDb } = await import('../../server/db.js');
  await (await getDb()).run('UPDATE students SET parent_phone = ? WHERE id = ?', ['996700987654', g.students[0].id]);
  await open('/teacher/groups');
  assert.ok(await waitFor('document.querySelector(".shell-find-in")'), 'поле поиска в шапке');
  await evaluate("document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '/', bubbles: true }))");
  assert.equal(await evaluate('document.activeElement.className'), 'shell-find-in', '«/» — к полю поиска');
  const type = (q) => evaluate(`(() => { const i = document.querySelector('.shell-find-in'); i.value = ${JSON.stringify(q)}; i.dispatchEvent(new Event('input')); })()`);
  await type('нурай жума');
  assert.ok(await waitFor("document.querySelector('.shell-find-list:not([hidden])')?.innerText.includes('UI поиск')"), 'имя в любом порядке → ученик и его группа');
  await type('987 654');
  const parent = await waitFor("document.querySelector('.shell-find-wa[href=\"https://wa.me/996700987654\"]')").then(() => evaluate("document.querySelector('.shell-find-wa')?.textContent"));
  assert.equal(parent, 'Написать родителю', 'номер родителя → WhatsApp родителю');
  await evaluate("document.querySelector('.shell-find-in').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))");
  assert.ok(await waitFor(`location.pathname === '/teacher/students/${g.students[0].id}'`), 'Enter → карточка ученика');
  assert.deepEqual(errors(), []);
});

// 21.11 (Кирилл: «дату обратно вверх; уведомления нужны — как почта; заголовки с подзаголовками на страницах не нужны»; docs/UX.md §5и)
ui('верхняя панель: дата и колокольчик уведомлений; открыл — прочитано; у разделов меню нет заголовков, у группы — её название', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI колокольчик', students: 'Звонков Захар', position: 'js/14' });
  await open('/teacher/');
  const day = new Date().toLocaleDateString('ru-RU', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'Asia/Bishkek' }); // Chrome проверок живёт по Бишкеку
  assert.ok(await waitFor(`document.querySelector(".shell-date")?.textContent.toLowerCase() === ${JSON.stringify(day)}`), 'дата — в верхней панели');
  assert.ok(await waitFor('!document.querySelector(".shell-bell .shell-count").hidden'), 'есть новое — число у колокольчика');
  // 21.11 (Кирилл: «подсказки, уведомления, профиль — по исследованиям»; docs/UX.md §5к): справа одна панель — дата · «?» · уведомления · профиль в углу
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell-tools > *")].map((e) => e.matches(".shell-date") ? "дата" : e.matches(".shell-help") ? "?" : e.matches(".shell-notes") ? "уведомления" : e.querySelector(".shell-me") ? "профиль" : e.className)'), ['дата', '?', 'уведомления', 'профиль']);
  assert.ok(await evaluate('(() => { const t = document.querySelector(".shell-tools").getBoundingClientRect(), f = document.querySelector(".shell-find-in").getBoundingClientRect(); return t.top === f.top && t.height === f.height; })()'), 'панель справа — вровень с поиском');
  await tap('.shell-bell');
  assert.ok(await waitFor('!document.querySelector(".shell-note-list").hidden && /Обновление кабинета/.test(document.querySelector(".shell-note-list").innerText)'), 'список уведомлений');
  assert.ok(await evaluate('document.querySelector(".shell-bell .shell-count").hidden'), 'открыл — число ушло');
  assert.ok(await waitFor('(async () => (await (await fetch("/api/teacher/notices")).json()).unread === 0)()'), 'на сервере — прочитано');
  await evaluate('document.body.click()');
  assert.ok(await evaluate('document.querySelector(".shell-note-list").hidden'), 'клик мимо — закрыто');
  for (const page of ['#/', '#/exams', '#/groups', '#/program']) {
    await open('/teacher/' + page);
    assert.ok(await waitFor('document.querySelector("#app main") && !document.body.classList.contains("routing") && document.querySelector("#app main").children.length'), page);
    assert.equal(await evaluate('document.querySelectorAll("#app main h1").length'), 0, 'без заголовка: ' + page);
  }
  // панель остаётся при прокрутке; полоса тумана под ней нажатия не перехватывает (21.11, Кирилл: «как в тумане плавное исчезновение»)
  if (await evaluate('innerWidth') > 760) {
    await evaluate('document.querySelector("main")?.classList.remove("page-in"); window.scrollTo(0, 400)');
    assert.ok(await waitFor('scrollY > 100 && Math.round(document.querySelector(".shell-top").getBoundingClientRect().top) === 0'), 'панель на месте после прокрутки');
    assert.ok(await evaluate('(() => { const t = document.querySelector(".shell-top").getBoundingClientRect(), f = document.querySelector(".shell-find").getBoundingClientRect(); const e = document.elementFromPoint(f.left + 40, t.bottom - 8); return !!e && !e.closest(".shell-top"); })()'), 'туман пропускает нажатия к содержимому');
  }
  await open(`/teacher/groups/${g.id}`);
  assert.ok(await waitFor('/UI колокольчик/.test(document.querySelector("#app main h1")?.innerText || "")'), 'у группы — её название');
  assert.deepEqual(errors(), []);
});

// 21.11 шрифты кабинета (Кирилл: «каждую букву обосновать»; docs/UX.md §5з): по каждому видимому тексту на страницах кабинета —
// шрифт Manrope, моноширинный только у кода ученика, адреса, клавиш; размер из шкалы; толщина 400/500/600/700, 700 — только от 18
// (тот же обход — и для страниц менеджера, тест «менеджер: записать на пробный…»)
// контраст каждой видимой надписи внутри main к её настоящему фону (полупрозрачные подложки смешаны), WCAG: (L1+0,05)/(L2+0,05)
const CONTRAST_SCAN = (min) => `(() => { const rgb = (s) => { const m = s.match(/[\\d.]+/g).map(Number), k = s.startsWith('color(') ? 255 : 1; return { r: m[0] * k, g: m[1] * k, b: m[2] * k, a: m[3] ?? 1 }; };
  const over = (t, b) => ({ r: t.r * t.a + b.r * (1 - t.a), g: t.g * t.a + b.g * (1 - t.a), b: t.b * t.a + b.b * (1 - t.a), a: 1 });
  const lum = (c) => [c.r, c.g, c.b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)).reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
  const bgOf = (e) => { const layers = []; for (let x = e; x; x = x.parentElement) { const c = rgb(getComputedStyle(x).backgroundColor); if (c.a > 0) layers.push(c); if (c.a >= 1) break; }
    let b = rgb(getComputedStyle(document.body).backgroundColor); if (b.a < 1) b = document.documentElement.classList.contains('dark') ? { r: 0, g: 0, b: 0, a: 1 } : { r: 255, g: 255, b: 255, a: 1 };
    for (const l of layers.reverse()) b = over(l, b); return b; };
  const bad = [], w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); let n;
  while ((n = w.nextNode())) { const t = n.textContent.trim(), e = n.parentElement; if (!t || !e.checkVisibility()) continue;
    const bg = bgOf(e), fg = over(rgb(getComputedStyle(e).color), bg), L = [lum(fg), lum(bg)].sort((x, y) => y - x), r = (L[0] + 0.05) / (L[1] + 0.05);
    if (r < ${min}) bad.push(r.toFixed(2) + ' «' + t.slice(0, 24) + '»'); }
  return [...new Set(bad)]; })()`;
const FONT_SCAN = `(() => { const bad = []; const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
    while ((n = w.nextNode())) { const t = n.textContent.trim(), e = n.parentElement; if (!t || !e || !e.checkVisibility()) continue;
      const cs = getComputedStyle(e), fam = cs.fontFamily.split(',')[0].replace(/"/g, '').trim(), sz = parseFloat(cs.fontSize), wt = cs.fontWeight;
      const code = !!e.closest('.gp-pin, .lp-url, .mono, kbd, code, pre, .ex-code');
      if (fam !== (code ? 'JetBrains Mono' : 'Manrope')) bad.push(fam + ' «' + t.slice(0, 20) + '»');
      if (![12, 13, 14, 16, 18, 28, 40].includes(sz)) bad.push(sz + 'px «' + t.slice(0, 20) + '»');
      if (!['400', '500', '600', '700'].includes(wt) || (wt === '700') !== (sz >= 18)) bad.push(sz + '/' + wt + ' «' + t.slice(0, 20) + '»'); }
    return [...new Set(bad)]; })()`;
ui('шрифты кабинета: одно семейство, моноширинный — только код и клавиши, размеры из шкалы, 700 — только заголовки', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI шрифты', students: 'Шрифтов Семён', position: 'js/14' });
  const scan = FONT_SCAN;
  for (const page of ['#/', '#/groups', `#/groups/${g.id}`, `#/groups/${g.id}?tab=students`, `#/students/${g.students[0].id}`, '#/program', '#/program/tree', `#/l/js/14?g=${g.id}`, '#/exams', '#/trials']) {
    await open('/teacher/' + page);
    assert.ok(await waitFor('document.querySelector("#app main") && !document.body.classList.contains("routing")'), page);
    await evaluate('document.querySelector("main")?.classList.remove("page-in")');
    assert.deepEqual(await evaluate(scan), [], 'шрифты на ' + page);
  }
  assert.deepEqual(errors(), []);
});

// 02.12 (Кирилл прислал снимок кнопки «Подготовиться к уроку» со страницы группы: текст подчёркнут, отступов нет; «я именно про такие
// мелкие косяки»): раскладка .btn была описана только внутри «Сегодня», строк групп и кабинета менеджера, в остальных местах
// ссылка-кнопка рисовалась как подчёркнутая ссылка с фоном. Обход всех страниц учителя: у всего, что выглядит кнопкой (есть фон или
// рамка), нет подчёркивания, есть поля, это не строчный элемент и высота не меньше 26; у кнопок и полей шрифт кабинета, а не браузера;
// в рядах управления высоты совпадают (поле поиска и кнопки рядом, поля формы и её кнопка)
const BUTTON_SCAN = `(() => { const bad = [], alpha = (s) => { const m = s.match(/[\\d.]+/g); return !m ? 0 : m.length > 3 ? Number(m[3]) : 1; };
  // кнопкой выглядит то, у чего есть фон или рамка со всех сторон; строка-ссылка с одной линией сверху — не кнопка
  const box = (c) => alpha(c.backgroundColor) > 0.05 || (parseFloat(c.borderTopWidth) > 0 && parseFloat(c.borderLeftWidth) > 0 && c.borderTopStyle !== 'none' && alpha(c.borderTopColor) > 0.05);
  const name = (e) => e.tagName.toLowerCase() + (typeof e.className === 'string' && e.className ? '.' + e.className.trim().split(/\\s+/).slice(0, 2).join('.') : '');
  for (const e of document.querySelectorAll('#app a, #app button, #app input, #app select, #app textarea')) { if (!e.checkVisibility()) continue;
    const c = getComputedStyle(e), b = e.getBoundingClientRect(), t = (e.textContent || e.value || e.placeholder || '').trim().replace(/\\s+/g, ' ').slice(0, 24); if (!b.width) continue;
    if ((e.tagName === 'A' || e.tagName === 'BUTTON') && box(c)) {
      if (c.textDecorationLine.includes('underline')) bad.push('подчёркнута: ' + name(e) + ' «' + t + '»');
      if (parseFloat(c.paddingLeft) < 6 && t.length > 1) bad.push('без полей (' + c.padding + '): ' + name(e) + ' «' + t + '»');
      if (c.display === 'inline') bad.push('строчная: ' + name(e) + ' «' + t + '»');
      if (b.height < 26) bad.push('ниже 26 (' + Math.round(b.height) + '): ' + name(e) + ' «' + t + '»'); }
    if (e.tagName !== 'A') { const fam = c.fontFamily.split(',')[0].replace(/"/g, '').trim(); if (fam !== 'Manrope' && fam !== 'JetBrains Mono') bad.push('шрифт браузера ' + fam + ': ' + name(e) + ' «' + t + '»'); } }
  for (const row of document.querySelectorAll('#app .gp-toolbar, #app .staff-form, #app .st-filters')) { const hs = [...row.children].flatMap((x) => (x.matches('input, select, button, a, .seg') ? [x] : [...x.querySelectorAll('input, select')])).filter((x) => x.checkVisibility() && x.type !== 'checkbox').map((x) => Math.round(x.getBoundingClientRect().height));
    if (hs.length > 1 && Math.max(...hs) - Math.min(...hs) > 2) bad.push('в ряду ' + name(row) + ' разные высоты: ' + hs.join(', ')); }
  return [...new Set(bad)]; })()`;
ui('кнопки кабинета: на всех страницах учителя у кнопки есть поля и нет подчёркивания; в рядах управления одна высота', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI кнопки', students: 'Кнопкин Пётр', position: 'js/14' });
  for (const page of ['#/', '#/groups', `#/groups/${g.id}`, `#/students/${g.students[0].id}`, '#/program', '#/program/l/js/15', '#/program/tree', `#/l/js/14?g=${g.id}&tab=prep`, `#/l/js/14?g=${g.id}&tab=lesson`, `#/l/js/14?g=${g.id}&tab=after`, '#/exams', '#/trials', '#/staff']) {
    await open('/teacher/' + page);
    assert.ok(await waitFor('document.querySelector("#app main") && !document.body.classList.contains("routing")'), page);
    await evaluate('document.querySelector("main")?.classList.remove("page-in"); document.querySelectorAll("#app details").forEach((d) => { d.open = true; })');
    assert.deepEqual(await evaluate(BUTTON_SCAN), [], 'кнопки на ' + page);
  }
  // тот самый случай со снимка: «Сейчас» на странице группы — настоящая кнопка
  await open(`/teacher/groups/${g.id}`);
  assert.ok(await waitFor('document.querySelector("#gNowBtn a.btn")'), 'в «Сейчас» у группы есть кнопка');
  assert.deepEqual(JSON.parse(await evaluate('(() => { const c = getComputedStyle(document.querySelector("#gNowBtn a.btn")); return JSON.stringify([c.textDecorationLine, c.display, parseFloat(c.paddingLeft) >= 12, parseFloat(c.paddingTop) >= 6]); })()')), ['none', 'inline-flex', true, true], 'кнопка «Сейчас»: без подчёркивания, с полями');
  assert.deepEqual(errors(), []);
});

// 02.12 (Кирилл по снимку «Групп» на экране 2000: «Группы неудобно и некрасиво стоят»; docs/UX.md §5з40): было название слева,
// кнопки в правом углу и пустота между ними, сведения под названием переносились, полоска из точек ничего не объясняла.
// Широкое окно: колонки с шапкой, каждая строка стоит под подписями шапки. Обычное окно и телефон: без шапки, присутствие в
// строке сведений, страница не шире окна
ui('«Группы»: в широком окне колонки с шапкой ровно по всем строкам, кнопки у правого края, всё по одной линии; в обычном окне и на телефоне без шапки', async () => {
  await call('POST', '/api/teacher/groups', { title: 'UI строки групп', students: 'Строков Иван', position: 'js/14' });
  const at = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 1, mobile: false });
  try {
    await at(1680, 950);
    await open('/teacher/groups');
    assert.ok(await waitFor('document.querySelectorAll(".groups .grow .gl-t").length >= 2 && innerWidth === 1680'), 'строки групп в широком окне');
    // плашку «Нужно внимание» ставим в первую строку сами: в учебных данных таких учеников нет, а криво стояла именно она
    await evaluate(`(() => { const c = document.querySelector('.groups .grow .g-care'); if (c) c.outerHTML = '<a class="gcare" href="#"><i class="k">Нужно внимание: </i>16 →</a>'; })()`);
    const wide = JSON.parse(await evaluate(`(() => { const box = (e) => e.getBoundingClientRect(), left = (e) => Math.round(box(e).left), mid = (e) => Math.round((box(e).top + box(e).bottom) / 2);
      const rows = [...document.querySelectorAll('.groups .grow')].filter((r) => r.querySelector('.gl-t')), cells = ['.g-name', '.gl-t', '.g-pres', '.gcare, .g-care', '.acts'];
      return JSON.stringify({ head: [...document.querySelectorAll('.ghead span')].map((x) => x.textContent), headX: [...document.querySelectorAll('.ghead span')].slice(0, 4).map(left),
        rows: rows.map((r) => cells.slice(0, 4).map((q) => left(r.querySelector(q)))), mids: rows.map((r) => cells.map((q) => mid(r.querySelector(q)))),
        right: rows.map((r) => Math.round(box(document.querySelector('.groups')).right - box(r.querySelector('.acts')).right)), care: !!document.querySelector('.groups .gcare'),
        bar: document.querySelectorAll('.gbar').length, fits: document.documentElement.scrollWidth <= document.documentElement.clientWidth }); })()`));
    assert.deepEqual(wide.head, ['Группа', 'Следующий урок', 'Присутствие', 'Нужно внимание', ''], 'шапка колонок: кнопки последними');
    for (const r of wide.rows) assert.deepEqual(r, wide.headX, 'каждая строка стоит под подписями шапки');
    // 02.12 (Кирилл по снимку: «кнопки в правый край надо и нужно внимание по вертикали тоже выровняй, чтобы всё ровно было»)
    assert.ok(wide.care, 'плашка «Нужно внимание» в строке есть');
    for (const m of wide.mids) assert.ok(Math.max(...m) - Math.min(...m) <= 1, 'название, урок, присутствие, плашка и кнопки стоят по одной линии: ' + m.join(', '));
    for (const d of wide.right) assert.ok(d >= 20 && d <= 28, 'кнопки урока у правого края строки, с её полем: ' + d);
    assert.ok(wide.bar === 0 && wide.fits, 'полоски из точек нет, страница не шире окна');
    await at(1280, 800);
    assert.ok(await waitFor('innerWidth === 1280 && getComputedStyle(document.querySelector(".ghead")).display === "none"'), 'обычное окно: шапки колонок нет');
    assert.ok(await evaluate('[...document.querySelectorAll(".g-pres")].every((x) => !x.checkVisibility()) && document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'присутствие стоит в строке сведений, отдельной колонки нет');
    await at(390, 844);
    assert.ok(await waitFor('innerWidth === 390'), 'телефон');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth && document.querySelector(".groups .grow .acts .btn").getBoundingClientRect().right <= innerWidth'), 'на телефоне строка столбиком и не шире экрана');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  assert.deepEqual(errors(), []);
});

// 25.11 «Дерево навыков» (Кирилл: «единицей знаний был навык… есть чёткое дерево развития»): docs/SCENARIOS.md, docs/UX.md §5з4
ui('дерево навыков: открывается из «Программы курса»; у навыка видно, на чём он стоит; связь ведёт к навыку; строка раскрывается без сдвига', async () => {
  const sk = (id) => `[...document.querySelectorAll('details.sk')].find((x) => x.dataset.id === '${id}')`;
  // 26.11 строки ссылок под программой нет: дерево открывается нажатием на навык на странице урока (ниже) или по адресу
  await open('/teacher/program/tree');
  assert.ok(await waitFor('document.querySelectorAll("#list details.sk").length === 19'), 'раздел «Старт»: 19 навыков двух вводных занятий');
  assert.equal(await evaluate('document.querySelector("[data-nav=program]").getAttribute("aria-current")'), 'page', 'в меню выбрана «Программа курса»');
  assert.match(await evaluate('document.querySelector(".about").innerText'), /Навыков в курсе 716\. Начальных 4: с них начинают/);
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#tabs .tab")].slice(0, 3).map((b) => b.innerText.replace(/\\s+/g, " ").trim())'), ['Старт 19', 'HTML&CSS 175', 'Git & GitHub 43']);
  assert.equal(await evaluate('document.querySelector("#pace").hidden'), true, 'у раздела без дополнительных навыков строки про темп нет');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#list details.sk summary")].slice(0, 2).map((s) => s.innerText.replace(/\\s+/g, " ").trim())'), ['Тег начальный навык с него начинают', 'Закрывающий тег стоит на: Тег']);
  // 26.11 весь курс расписан по навыкам: раздел Git такой же, как HTML&CSS; новичку до первого урока Git нужен один навык
  await evaluate('document.querySelector("[data-tab=git]").click()');
  assert.equal(await evaluate('document.querySelector(".sk-les h2").innerText.replace(/\\s+/g, " ").trim()'), 'Git #1 · Локальный репозиторий обязательных: 10 · дополнительных: 2 · новичку до урока: 1');
  assert.equal(await evaluate('document.querySelectorAll("#list details.sk").length'), 43);
  // раздел HTML&CSS расписан по навыкам: у урока обязательные и дополнительные, у раздела два темпа, у урока порог входа для новичка
  await evaluate('document.querySelector("[data-tab=html]").click()');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".sk-les h2")].slice(0, 3).map((h) => h.innerText.replace(/\\s+/g, " ").trim())'), [
    'HTML&CSS #1 · Принципы HTML знакомимся: 7 · новичку до урока: 11',
    'HTML&CSS #2 · Структура HTML-документа обязательных: 6 · новичку до урока: 11',
    'HTML&CSS #3 · Контент: заголовки, ссылки, картинки обязательных: 11 · новичку до урока: 8']);
  // 26.11 этапы блока: у каждого результат; с первого урока этапа входит новичок. Над списком итоговая работа блока
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".sk-stage")].map((e) => e.innerText.replace(/\\s+/g, " ").trim())').then((a) => a.slice(0, 2)), ['Этап 2 из 5 · Содержимое К концу этапа: сайт из двух страниц: заголовки, меню из ссылок, картинки, списки', 'Этап 3 из 5 · Оформление К концу этапа: оформленная страница: цвета, шрифты, карточки с отступами и рамкой']);
  assert.equal(await evaluate('document.querySelectorAll(".sk-stage").length'), 4);
  assert.match(await evaluate('document.querySelector("#goal").innerText'), /^Итоговая работа: своя страница\. Шапка с меню/);
  // 27.11 (Кирилл: «идея со вторым занятием фигня»): в HTML&CSS дополнительных нет, второго темпа нет; иконка вкладки теперь урок второго месяца
  assert.equal(await evaluate('document.querySelector("#pace").hidden'), true, 'у раздела без дополнительных строки про темп нет');
  assert.equal(await evaluate(`${sk('html.favicon')}.querySelector('summary span').innerText.replace(/\\s+/g, ' ').trim()`), 'стоит на: Название вкладки: title (HTML&CSS #2), Атрибут: имя="значение" (HTML&CSS #2)');
  assert.equal(await evaluate('document.querySelector(".sk-les h2 a").getAttribute("href")'), '/teacher/l/html/01', 'название урока ведёт в урок');
  await evaluate('document.querySelector("[data-tab=start]").click()'); // рабочее место теперь на втором занятии раздела «Старт»
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".sk-les h2 small")].map((h) => h.innerText.trim())'), ['знакомимся: 9', 'знакомимся: 10 · новичку до урока: 4'], 'занятия ознакомительной недели подписаны «знакомимся», а не «обязательных»');
  // строка раскрывается: название не сдвигается и не меняет цвет (правило «при нажатии ничего не сдвигается»)
  assert.deepEqual(await evaluate(`(() => { const d = ${sk('start.cycle')}, b = d.querySelector('summary b'), y = b.getBoundingClientRect().top, c = getComputedStyle(b).color; d.querySelector('summary').click(); return [d.open, b.getBoundingClientRect().top - y, getComputedStyle(b).color === c]; })()`), [true, 0, true]);
  assert.match(await evaluate(`${sk('start.cycle')}.querySelector('dl').innerText.replace(/\\s+/g, ' ')`),
    /Стоит на Открыть папку в VS Code Файл страницы и расширение \.html Всё до него: 5 Редактор кода .*Открывает F12: как браузер понял код HTML&CSS #1 Вводит Ctrl\+S F5 Упражнения узнать 2 · собрать 1 · написать 0 Слайды нет, навыку учит задание с подсказками/);
  // связь ведёт к навыку: «F12» лежит в другом разделе, страница сама открывает раздел и строку
  await evaluate(`${sk('start.cycle')}.querySelector('.sk-ref[data-sk="html.devtools"]').click()`);
  assert.ok(await waitFor(`document.querySelector('.tab.on')?.dataset.tab === 'html' && ${sk('html.devtools')}?.open === true`), 'переход к навыку в разделе «HTML&CSS»');
  // телефон: без прокрутки вбок, строка не ниже 44 точек
  await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 883, deviceScaleFactor: 2, mobile: true });
  try {
    assert.ok(await waitFor('innerWidth === 370'), 'узкое окно');
    assert.deepEqual(await evaluate('[document.documentElement.scrollWidth <= document.documentElement.clientWidth, Math.min(...[...document.querySelectorAll("details.sk summary")].map((s) => s.getBoundingClientRect().height)) >= 44]'), [true, true]);
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  assert.deepEqual(errors(), []);
});

// 26.11 (Кирилл: «чтобы отображалось уроками у учителя, а внутрь урока когда учитель заходит, там список навыков на урок»)
ui('урок у преподавателя: внутри список навыков урока; дополнительные отдельно, по выбору учителя; «новичку до урока»; связь ведёт в дерево', async () => {
  await open('/teacher/l/html/03');
  assert.ok(await waitFor('document.querySelector("#lpSkills") && !document.querySelector("#lpSkills").hidden'), 'блок навыков на вкладке «Подготовка»');
  assert.equal(await evaluate('document.querySelector("[data-pane=prep]").firstElementChild.id'), 'lpSkills', 'навыки стоят первыми: с них начинается подготовка к уроку');
  assert.equal(await evaluate('document.querySelector("#lpStage").innerText'), 'Этап 2 из 5 · Содержимое. К концу этапа: сайт из двух страниц: заголовки, меню из ссылок, картинки, списки.', 'над навыками сказано, к чему идёт этап');
  // 27.11: у урока HTML&CSS дополнительных нет (второго занятия нет), урок это одно занятие
  assert.equal(await evaluate('document.querySelectorAll("#lpSkillsBody .note")[1].innerText'), 'Обязательных: 11. Это одно занятие.');
  assert.deepEqual(await evaluate('[document.querySelectorAll("#lpCore details.sk").length, !!document.querySelector("#lpExtra")]'), [11, false]);
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#lpCore details.sk summary")].slice(2, 4).map((s) => s.innerText.replace(/\\s+/g, " ").trim())'), ['Ссылка: a и href стоит на: Атрибут: имя="значение" (HTML&CSS #2)', 'Полный адрес: https:// стоит на: Ссылка: a и href']);
  assert.equal(await evaluate('document.querySelector("#lpEntry summary").innerText.trim()'), 'Новичку до этого урока: 8 навыков');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#lpEntry .sk-ref")].map((b) => b.dataset.sk)'), ['html.tag', 'html.tag.close', 'html.element', 'html.void', 'html.nesting', 'html.nesting.order', 'html.h1', 'html.attr']);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 883, deviceScaleFactor: 2, mobile: true });
  try {
    // 28.11: в полном прогоне окно не сужалось до 370 и за 10 секунд — значит, страница шире окна; в сообщении — что выступает
    assert.ok(await waitFor('innerWidth === 370', 10000), 'узкое окно: ' + await evaluate('innerWidth + " / " + document.documentElement.scrollWidth + " · " + [...document.querySelectorAll("body *")].filter((e) => { if (e.getBoundingClientRect().right <= 372) return false; for (let p = e; p; p = p.parentElement) { const c = getComputedStyle(p); if (c.position === "fixed" || (p !== e && /auto|hidden|scroll|clip/.test(c.overflowX))) return false; } return true; }).slice(0, 6).map((e) => e.tagName + "." + String(e.className).slice(0, 40) + (e.id ? "#" + e.id : "") + " " + Math.round(e.getBoundingClientRect().right)).join(", ")'));
    assert.deepEqual(await evaluate('[document.documentElement.scrollWidth <= document.documentElement.clientWidth, Math.min(...[...document.querySelectorAll("#lpSkills details.sk summary")].map((s) => s.getBoundingClientRect().height)) >= 44]'), [true, true]);
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  // связь ведёт на страницу дерева: там навык открыт на своём месте в программе
  await evaluate('document.querySelector("#lpEntry").open = true; document.querySelector(\'#lpEntry .sk-ref[data-sk="html.attr"]\').click()');
  assert.ok(await waitFor('location.pathname + location.search === "/teacher/program/tree?sk=html.attr" && [...document.querySelectorAll("details.sk")].find((x) => x.dataset.id === "html.attr")?.open === true && document.querySelector(".tab.on")?.dataset.tab === "html"'), 'дерево открыто на навыке');
  // урок другого раздела расписан так же: навыки строками, старых «тем теста» нет; дополнительные отдельным списком
  await open('/teacher/l/git/01');
  assert.ok(await waitFor('document.querySelectorAll("#lpSkills details.sk").length === 12'), 'Git #1: 10 обязательных и 2 дополнительных навыка');
  assert.match(await evaluate('document.querySelector("#lpSkillsBody").innerText'), /Зачем Git/);
  assert.equal(await evaluate('[...document.querySelectorAll("#lpSkillsBody .note")].find((n) => /^Обязательных/.test(n.innerText)).innerText'), 'Обязательных: 10. Это одно занятие. Дополнительных: 2. Их можно поставить в занятие галочкой, если хватает времени.');
  assert.deepEqual(await evaluate('[document.querySelectorAll("#lpExtra details.sk").length, document.querySelector("#lpSkills h3").innerText, getComputedStyle(document.querySelector("#lpExtra .sk-extra")).display]'), [2, 'Дополнительные · по выбору учителя', 'none']);
  // строка раскрывается без сдвига и смены цвета; у дополнительного навыка свои слайды (карточка объяснения) и упражнения
  assert.deepEqual(await evaluate(`(() => { const d = document.querySelector('#lpExtra details.sk[data-id="git.amend"]'), b = d.querySelector('summary b'), y = b.getBoundingClientRect().top, c = getComputedStyle(b).color; d.querySelector('summary').click(); return [d.open, b.getBoundingClientRect().top - y, getComputedStyle(b).color === c]; })()`), [true, 0, true]);
  assert.match(await evaluate('document.querySelector("#lpExtra details.sk[data-id=\\"git.amend\\"] dl").innerText.replace(/\\s+/g, " ")'), /Умеет .* Ошибка новичка .* Упражнения узнать \d+ · собрать \d+ · написать \d+ Слайды [1-9]/);
  assert.deepEqual(errors(), []);
});

// 02.01 (Кирилл: «сделай что бы учитель мог после прохождения выбрать какие доп уроки провести»)
ui('уроки по выбору: программа пройдена, учитель отмечает темы на странице группы, ученик видит их на своём пути', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI выбор', students: 'Асанова Алина', position: 'nest/16' });
  await open('/teacher/groups/' + g.id);
  assert.ok(await waitFor('!!document.querySelector("#gLessons")'));
  assert.equal(await evaluate('!!document.querySelector("#pgPlus")'), false, 'программа идёт: выбирать рано');
  await call('POST', `/api/teacher/groups/${g.id}/program`, { done: 'nest/16' });
  await open('/teacher/groups/' + g.id);
  assert.ok(await waitFor('document.querySelector("#pgPlus")?.open && document.querySelectorAll("#pgPlus fieldset").length === 5'), 'пять тем, карточка раскрыта');
  const box = (id) => `document.querySelector('#pgPlus input[value="${id}"]')`, now = 'document.querySelector("#pgPlusNow").innerText', save = 'document.querySelector("#pgPlusForm button").disabled';
  assert.deepEqual([await evaluate(now), await evaluate(save)], ['0 из 10', true]);
  // второй урок темы тянет первый; снятый первый снимает второй; порядок тем: как отмечали
  await evaluate(`${box('plus/08')}.click()`);
  assert.equal(await evaluate(now), '2 из 10 · Tailwind #1, Tailwind #2');
  await evaluate(`${box('plus/01')}.click()`);
  assert.equal(await evaluate(now), '3 из 10 · Tailwind #1, Tailwind #2, Docker #1');
  await evaluate(`${box('plus/07')}.click()`);
  assert.equal(await evaluate(now), '1 из 10 · Docker #1');
  // больше десяти не сохранить, и сказано, сколько убрать
  for (const id of ['03', '06', '08', '11']) await evaluate(`${box('plus/' + id)}.click()`);
  assert.ok((await evaluate(now)).endsWith('уберите 1') && await evaluate(save), await evaluate(now));
  await evaluate(`${box('plus/11')}.click()`);
  for (const t of ['light', 'dark']) { await evaluate(`document.documentElement.classList.remove("light", "dark"); document.documentElement.classList.add("${t}")`); assert.deepEqual(await evaluate(CONTRAST_SCAN(4.5)), [], t); }
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  try { assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'на телефоне вбок не уезжает'); } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  await evaluate('document.querySelector("#pgPlusForm button").click()');
  assert.ok(await waitFor('/выбрано 10 из 10/.test(document.querySelector("#pgPlus summary")?.innerText || "") && !document.querySelector("#pgPlus").open'), 'сохранено: одна строка со счётом');
  const p = await call('GET', `/api/teacher/groups/${g.id}/program`);
  assert.deepEqual([p.plus.on.length, p.current[0].name], [10, 'Docker #1']);
  // в расписании группы урок назван как везде, а не «plus #1»
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '23:50' })) });
  await open('/teacher/groups/' + g.id);
  assert.ok(await waitFor('/^Docker #1\\. Первый контейнер/.test(document.querySelector("#gSess .ss-l")?.textContent.trim() || "")'), await evaluate('document.querySelector("#gSess")?.textContent.slice(0, 300)'));
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [] });
  // ученик: свой блок «По выбору», следующий урок стоит текущим
  const { token } = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  await open('/me/?k=' + token, { teacher: false });
  await sleep(600);
  await open('/me/path', { teacher: false });
  assert.ok(await waitFor('/По выбору/.test(document.body.innerText) && /Docker #1/.test(document.body.innerText)'), await evaluate('document.body.innerText.slice(0, 600)'));
  assert.deepEqual(errors(), []);
});
// 26.11 (Кирилл: «в программу курса зашла, а там блоки html css | js и так далее с уроками. В уроке учителю надо, чтоб были обязательные
// навыки и он мог дополнительные поставить. И ссылка на ютуб чтоб ожидалась. Больше ничего»)
ui('программа курса: блоки с уроками, тестированием и повторением; в уроке обязательные навыки, выбор дополнительных с пересчётом времени, запись YouTube', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI программа', students: 'Асанова Алина', position: 'html/12' });
  await open('/teacher/program');
  assert.ok(await waitFor('document.querySelectorAll("#tabs .tab").length === 8'), 'семь блоков и «По выбору»');
  await evaluate('document.querySelector("[data-tab=html]").click()');
  // 27.11 у вкладки только название: «HTML&CSS 28» считало и второй месяц, а обычная группа проходит 15 уроков
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#tabs .tab")].map((b) => b.innerText.trim())'), ['HTML&CSS', 'Git & GitHub', 'JavaScript', 'TypeScript', 'React', 'Node.js', 'NestJS', 'По выбору']);
  // 26.11 (Кирилл: «убери весь ненужный текст… просто список уроков, а справа две кнопки») и 27.11 («сложный очень… красиво и удобно»,
  // docs/UX.md §5з19): номер, название, справа «Презентация» и «Об уроке»; ни этапов, ни описаний, ни объёма. У вводных «Старт» номер
  // и раздел в названии
  assert.ok(await evaluate('!document.querySelector("#goal, .sk-stage, .pr-g, .pr-dot, .pr-acts, #list .btn")'), 'лишнего нет: ни плашек, ни кнопок в рамках');
  const rowsOf = `[...document.querySelectorAll("#list .pr-row")].map((r) => [r.querySelector(".pr-n").innerText, r.querySelector(".pr-t").innerText, r.querySelector(".pr-deck")?.innerText.trim() || "", r.querySelector(".pr-go").innerText])`;
  // 27.11 вечер (Кирилл: «начальные тоже надо за уроки считать»): «Старт» 1–2 с номерами под своей подписью, потом HTML&CSS с 1, как на странице группы
  assert.deepEqual((await evaluate(rowsOf)).slice(0, 3), [
    ['1', 'Как страница превращается в код', 'Презентация', 'Об уроке'], ['2', 'Рабочее место и структура страницы', 'Презентация', 'Об уроке'],
    ['1', 'Принципы HTML', 'Презентация', 'Об уроке']]);
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#list .pr-sep")].map((p) => [p.querySelector("b").innerText, p.nextElementSibling.querySelector(".pr-n").innerText])'),
    [['Старт', '1'], ['HTML&CSS', '1'], ['Второй месяц', '14']], 'подписи разделов блока HTML&CSS и первый урок под каждой');
  // вся строка открывает урок (ссылка названия), «Презентация» — презентацию в новой вкладке
  assert.deepEqual(await evaluate(`(() => { const r = [...document.querySelectorAll(".pr-lesson")].find((x) => x.querySelector(".pr-t").innerText === "Позиционирование"); const d = r.querySelector(".pr-deck");
    return [r.querySelector(".pr-t").getAttribute("href"), d.getAttribute("href"), d.target, r.querySelectorAll("a").length]; })()`),
    ['/teacher/program/l/html/11', '/kit/?l=html/11', '_blank', 2], '«Об уроке» — сама строка, «Презентация» открывает презентацию урока');
  // 27.11 порядок: урок 13 → тестирование (02.01: занятий на повторение в программе нет, ссылка на слабые темы у тестирования); второй месяц (14–26) в конце под своей строкой, а не между 13 и тестированием
  const order = (await evaluate(rowsOf)).map(([n, t]) => n || t);
  assert.deepEqual(order.slice(order.indexOf('13'), order.indexOf('13') + 3), ['13', 'Тестирование 1. HTML&CSS', '14']);
  assert.equal(await evaluate('document.querySelector("#prSecond span").innerText'), 'только у группы, растянутой на два месяца');
  // 27.11 вечер (Кирилл: «у каждой технологии свой персональный цвет»): цвет из данных курса у вкладки, выбранная залита им,
  // номер урока на его подложке; в блоке из одного раздела подписей нет
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#tabs .tab")].map((b) => b.style.getPropertyValue("--c"))'), ['#e34f26', '#c084fc', '#e8c547', '#3178c6', '#61dafb', '#5fa04e', '#e0234e', '#0f8a7e']);
  // текст выбранной вкладки белый у всех (27.11: «белый думаю лучше читаться будет»; 02.12 по вкладкам JavaScript и React: «не подходит же чёрный, на белый надо»), цвет затемнён до 5,5:1
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#tabs .tab")].map((b) => [b.style.getPropertyValue("--fill"), b.style.getPropertyValue("--on")])'),
    [['#b8401f', '#ffffff'], ['#7f57a6', '#ffffff'], ['#796625', '#ffffff'], ['#2b6aae', '#ffffff'], ['#316f80', '#ffffff'], ['#447338', '#ffffff'], ['#ca2046', '#ffffff'], ['#0d756b', '#ffffff']]);
  const look = `[getComputedStyle(document.querySelector("#tabs .tab.on")).backgroundColor, getComputedStyle(document.querySelector("#list .pr-n")).backgroundColor, document.querySelectorAll("#list .pr-sep").length]`;
  const htmlLook = await evaluate(look);
  await evaluate('document.querySelector("[data-tab=js]").click()');
  const jsLook = await evaluate(look);
  assert.ok(htmlLook[0] !== jsLook[0] && htmlLook[1] !== jsLook[1] && jsLook[2] === 0, 'у JavaScript свой цвет вкладки и номеров, подписей разделов нет: ' + JSON.stringify([htmlLook, jsLook]));
  // весь текст читается на своём фоне (Кирилл: «весь текст хорошо читался с учётом фона»): на всех вкладках в обеих темах не ниже 5,5:1
  // (правило кабинета 4,5:1; здесь с запасом). Текст на заливке выбранной вкладки тёмный или белый, что контрастнее её цвету
  for (const theme of ['light', 'dark']) {
    await evaluate(`document.documentElement.classList.remove("light", "dark"); document.documentElement.classList.add("${theme}")`);
    for (const b of ['html', 'git', 'js', 'ts', 'react', 'node', 'nest', 'plus']) {
      await evaluate(`document.querySelector("[data-tab=${b}]").click()`);
      assert.deepEqual(await evaluate(CONTRAST_SCAN(5.5)), [], `${theme}, ${b}: текст бледнее 5,5:1`);
    }
  }
  await evaluate('document.documentElement.classList.remove("dark"); document.documentElement.classList.add("light"); document.querySelector("[data-tab=html]").click()');
  assert.deepEqual(await evaluate(`(() => { const r = [...document.querySelectorAll(".pr-lesson")].find((x) => x.querySelector(".pr-n").innerText === "14"); return [r.querySelector(".pr-t").innerText, r.querySelector(".pr-deck").getAttribute("href")]; })()`),
    ['План лендинга и разделы', '/kit/?l=htmlx/14']);
  assert.ok(await evaluate('![...document.querySelectorAll(".pr-t")].some((b) => /второе занятие/.test(b.innerText))'), 'вторых занятий в программе нет');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".pr-mark")].map((r) => [r.querySelector(".pr-t").innerText, r.querySelector(".pr-go").innerText, r.querySelector(".pr-t").getAttribute("href")])'),
    [['Тестирование 1. HTML&CSS', 'Провести тест', '/teacher/exams']], 'у тестирования одна строка');
  assert.equal(await evaluate('document.querySelector(".pr-mark .pr-deck").getAttribute("href")'), '/teacher/program/review/t1/1', 'слабые темы группы: ссылкой у тестирования');
  assert.ok(await evaluate('[...document.querySelectorAll(".pr-row")].every((r) => r.getBoundingClientRect().height >= 44) && document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'строки не ниже 44 точек, вбок не уезжает');
  // в узком окне (у Кирилла окно просмотра 370): «Презентация» под названием, справа стрелка без подписи; строка урока ниже прежних 120 точек
  await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 883, deviceScaleFactor: 2, mobile: true });
  try {
    assert.ok(await waitFor('innerWidth === 370'), 'узкое окно');
    assert.ok(await evaluate(`(() => { const r = [...document.querySelectorAll(".pr-lesson")].find((x) => x.querySelector(".pr-t").innerText === "Позиционирование"), t = r.querySelector(".pr-t").getBoundingClientRect(), d = r.querySelector(".pr-deck").getBoundingClientRect();
      return r.getBoundingClientRect().height <= 84 && d.top >= t.bottom && d.height >= 44 && !r.querySelector(".pr-go span").checkVisibility() && document.documentElement.scrollWidth <= document.documentElement.clientWidth; })()`), 'строка урока в узком окне: две строки, кнопка не меньше 44 точек');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  // настоящее нажатие мышью на пустое место строки открывает урок (ссылка названия растянута на строку)
  await evaluate(`(() => { const r = [...document.querySelectorAll(".pr-lesson")].find((x) => x.querySelector(".pr-t").innerText === "Позиционирование"); r.id = "prPos"; })()`);
  const at = await evaluate(`(() => { const r = document.querySelector("#prPos"); r.scrollIntoView({ block: "center" }); const b = r.getBoundingClientRect(); return { x: b.left + b.width * 0.6, y: b.top + b.height / 2 }; })()`);
  for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: at.x, y: at.y, button: 'left', clickCount: 1 });
  // урок HTML&CSS: все навыки обязательные, урок целиком в одном занятии (27.11: fixed, sticky и z-index на самом уроке)
  assert.ok(await waitFor('document.querySelectorAll("#lpCore details.sk").length === 8 && !document.querySelector("#lpExtra")'), 'урок: 8 обязательных, дополнительных нет');
  assert.equal(await evaluate('document.querySelector("#plPlan").innerText'), 'Занятие: объяснение 39 мин, перерыв 10, практика 41.');
  assert.equal(await evaluate('!!document.querySelector("#plSecond")'), false, 'ссылки «Второе занятие урока» нет');
  // урок с дополнительными: 23.12 у Git #4 объяснение заняло все 40 минут, запас под дополнительный навык есть у React #17 (35 минут): дополнительный ставится галочкой, движок пересчитывает время
  await open('/teacher/program/l/react/17');
  assert.ok(await waitFor('document.querySelectorAll("#lpCore details.sk").length === 4 && document.querySelectorAll("#lpExtra .pl-x").length === 1'), 'урок: 4 обязательных и 1 дополнительный навык');
  assert.equal(await evaluate('document.querySelector("#plPlan").innerText'), 'Занятие: объяснение 35 мин, перерыв 10, практика 45.');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#lpExtra [data-x]")].map((i) => i.disabled)'), [false], 'у каждого дополнительного навыка есть слайды: поставить в занятие можно любой');
  await evaluate('document.querySelector("[data-x=\'react.project.board\']").click()');
  assert.ok(await waitFor('document.querySelector("#plPlan").innerText === "Занятие: объяснение 40 мин, перерыв 10, практика 40."'), 'движок пересчитал занятие с дополнительным навыком');
  assert.equal(await evaluate('document.querySelector("#plDeck").getAttribute("href")'), '/kit/?l=react/17&extra=react.project.board');
  // 26.11 выбор запомнен у группы: страницу открыли заново, галочка и расклад на месте
  assert.match(await evaluate('document.querySelector("#plSaved").innerText'), /^Выбор запоминается для группы «.+»: тренажёр даст её ученикам упражнения по этим навыкам\.$/);
  await open('/teacher/program');
  await open('/teacher/program/l/react/17');
  assert.ok(await waitFor('document.querySelector("[data-x=\'react.project.board\']")?.checked === true && document.querySelector("#plPlan")?.innerText === "Занятие: объяснение 40 мин, перерыв 10, практика 40."'), 'галочка и расклад восстановлены из сохранённого выбора группы');
  // запись: поле ждёт ссылку YouTube; сохранили: ссылка на месте
  assert.ok(await waitFor('!!document.querySelector("#plWait") && !!document.querySelector("#recUrl")'), 'поле ждёт ссылку на запись');
  await evaluate(`(() => { const s = document.querySelector('#plGroup'); if (s) { s.value = ${JSON.stringify(g.id)}; s.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  assert.ok(await waitFor(`document.querySelector('#plRecBody').dataset.g === ${JSON.stringify(g.id)} && !!document.querySelector('#recUrl')`), 'показана запись выбранной группы');
  await evaluate(`(() => { document.querySelector('#recUrl').value = 'https://youtu.be/dQw4w9WgXcQ'; document.querySelector('#recSave').click(); })()`);
  assert.ok(await waitFor('/dQw4w9WgXcQ/.test(document.querySelector(".rec-parts")?.innerText || "") && !document.querySelector("#plWait")'), 'запись сохранена и показана');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 883, deviceScaleFactor: 2, mobile: true });
  try {
    assert.ok(await waitFor('innerWidth === 370'), 'узкое окно');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth && Math.min(...[...document.querySelectorAll(".pl-pick")].map((l) => l.getBoundingClientRect().height)) >= 44'), 'в узком окне без прокрутки вбок, галочки не меньше 44 точек');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  // 26.11: на странице урока выбрана группа, у которой этот урок следующий (раньше первая в списке)
  await open('/teacher/program/l/html/12');
  // 27.11: у урока HTML&CSS дополнительных нет, галочек выбора нет: проверяем выбранную группу по её записи
  assert.ok(await waitFor(`document.querySelector('#plRecBody')?.dataset.g === ${JSON.stringify(g.id)}`), 'выбрана группа, у которой урок следующий: её запись');
  // 28.11: JavaScript #15 был примером урока, где обязательное само не помещается (подсказка «С этого навыка продолжите на следующем
  // занятии»). Уроки доведены до уровня TypeScript #1 (docs/STANDARD.md §2.6.5): обязательное помещается в 40 минут, лишние показы
  // необязательные. Таких уроков в курсе больше нет: обрезку перегруженного урока проверяет tests/kit/core.test.js
  await open('/teacher/program/l/js/15');
  assert.ok(await waitFor('/^Занятие: объяснение \\d+ мин, перерыв 10, практика \\d+\\.$/.test(document.querySelector("#plPlan")?.innerText || "")'), 'JavaScript #15 помещается: без «Не помещается»');
  // урок другого раздела: те же обязательные и дополнительные
  await open('/teacher/program/l/git/01');
  assert.ok(await waitFor('document.querySelectorAll("#lpCore details.sk").length === 10 && document.querySelectorAll("#lpExtra [data-x]").length === 2'));
  assert.deepEqual(errors(), []);
});

// 25.12 (проверка интерфейса): выбор доп. навыков группы не загрузился (сбой сети) → галочки стояли пустыми, и первое же нажатие записывало
// у группы только его: прежний выбор пропадал
ui('урок в «Программе»: выбор доп. навыков не загрузился — галочки закрыты, сохранённое у группы цело', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI доп навыки', students: 'Асанова Алина', position: 'js/01' });
  const xs = (await call('GET', '/api/teacher/kit/lessons/js/01/skills')).extra.filter((x) => x.slides).map((x) => x.id);
  assert.ok(xs.length > 1, 'в JavaScript #1 есть два доп. навыка со слайдами');
  const url = `/api/teacher/groups/${g.id}/kit/extras/js/01`;
  await call('PUT', url, { skills: [xs[0]] });
  await open('/teacher/program');
  await evaluate(`(() => { const f = window.fetch; window.fetch = (u, o) => (/kit\\/extras/.test(u) && (o?.method || 'GET') === 'GET' ? Promise.resolve(new Response('{"error":"нет"}', { status: 500 })) : f(u, o)); location.hash = '#/program/l/js/01'; })()`);
  assert.ok(await waitFor(`document.querySelector('[data-x="${xs[1]}"]')`), 'доп. навыки на странице');
  await sleep(500);
  await evaluate(`(() => { const s = document.querySelector('#plGroup'); if (s && s.value !== '${g.id}') { s.value = '${g.id}'; s.dispatchEvent(new Event('change', { bubbles: true })); } })()`);
  await sleep(300);
  await evaluate(`document.querySelector('[data-x="${xs[1]}"]').click()`);
  await sleep(400);
  assert.deepEqual((await call('GET', url)).skills, [xs[0]], 'сохранённый выбор группы не затёрт');
  assert.deepEqual(errors(), []);
});

// 20.11 меню слева (Кирилл: «навигация и меню — по исследованиям»): разделы ментора со значком и подписью, выбранный подсвечен;
// «Ученики» — все ученики, фильтры, имя → карточка. 21.11 вкладка «Расписание» убрана (Кирилл: «нужна ли?» — пары дня, следующий урок,
// «кто был» и «задать расписание» уже есть на «Сегодня» и в группе): старая ссылка ведёт на «Сегодня»
ui('меню слева: Сегодня · Тесты · Группы · Ученики · Программа курса; старая ссылка «Расписания» — на «Сегодня»; все ученики', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI ученики', students: 'Токтогулов Эрлан', position: 'js/14' });
  await open('/teacher/schedule');
  assert.ok(await waitFor('location.pathname === "/teacher/" && document.querySelector("[data-nav=home][aria-current=page]")'), '#/schedule → «Сегодня»');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell nav a span")].map((a) => a.innerText.trim())'), ['Сегодня', 'Пробный', 'Группы', 'Программа', 'Тесты']); // 22.11 «Тесты» — своим пунктом
  // 26.11 (Кирилл: «сотрудники не нужны учителю точно»): у владельца «Сотрудники» — в меню профиля, рядом с «Базой»
  assert.ok(await evaluate('!!document.querySelector(".shell-top .shell-menu a[data-nav=staff][href=\\"/teacher/staff\\"]") && !document.querySelector(".shell nav [data-nav=staff]")'), '«Сотрудники» — в меню профиля, не слева');
  // 21.11 (Кирилл, образец «Vision»): подписи «Работа / Люди / Курс» — обычными буквами и тише пунктов; знак MetaLabs — по центру меню
  assert.ok(await evaluate('(() => { const g = getComputedStyle(document.querySelector(".shell-group")), a = getComputedStyle(document.querySelector(".shell nav a span")); return g.textTransform === "none" && parseFloat(g.fontSize) < parseFloat(a.fontSize) && +g.fontWeight < +a.fontWeight; })()'), 'подписи групп тише пунктов');
  if (await evaluate('innerWidth') > 760) assert.ok(await evaluate('(() => { const sh = document.querySelector(".shell").getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(document.querySelector(".shell-brand")); const b = r.getBoundingClientRect(); const ic = document.querySelector(".shell nav a svg").getBoundingClientRect(); return Math.abs(b.left - ic.left) <= 1; })()'), 'знак — слева, по одной линии со значками пунктов (22.11)');
  assert.ok(await evaluate('getComputedStyle(document.querySelector(".shell")).position === "fixed" && document.querySelector(".shell").getBoundingClientRect().left <= 24'), 'меню слева (поле окна — 24)');
  assert.ok(await waitFor('document.querySelector("#pairs")'), '«Пары сегодня»');
  assert.equal(await evaluate('document.querySelectorAll(\'a[href*="schedule"]\').length'), 0, 'ссылок на убранную вкладку нет');
  await open(`/teacher/students/${g.students[0].id}`); // 08.12: списка всех учеников нет (docs/UX.md §5з52), карточка — по адресу
  assert.ok(await waitFor('/Токтогулов Эрлан/.test(document.querySelector("h1")?.innerText || "")'), 'карточка ученика');
  assert.deepEqual(errors(), []);
});

// 28.11 (Кирилл: «Надо доработать страницу группы… не надо никуда данные и прочее перекидывать и записывать и отправлять, так что
// много можно убрать»; docs/UX.md §5з23): на странице группы нет анкеты, ссылок на пройденные уроки, исправления латиницы, записи
// гостей, выгрузок CSV, «Копировать сообщение» и «Ссылки ученику и родителю»; ученики строками, имя ведёт в карточку;
// формат «очно / онлайн / гибрид» (гибрид с 24.12) — в «Действиях», у онлайн-ученика метка; в окне 370 ничего не уезжает вбок
ui('страница группы: без пересылки данных; ученики строками; формат в «Действиях»; окно 370 без прокрутки вбок', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI группа без лишнего', students: 'Константинопольский-Задунайский Александр Владиславович\nОнлайнова Ольга', position: 'js/14' });
  const st = g.students.find((x) => x.lastName === 'Онлайнова');
  await open(`/teacher/groups/${g.id}`);
  assert.ok(await waitFor('document.querySelectorAll(".gp-students .gp-st[data-name]").length === 2'), 'ученики строками');
  assert.equal(await evaluate('document.querySelectorAll("#anketaBox, #anketaCard, #linksBox, #latinBox, #guestsBox, [data-share], [data-msg], a[href*=csv], table.gp-students, .gp-mode").length'), 0, 'убранного нет');
  assert.ok(!/анкет|саппорт|латиниц|CSV/i.test(await evaluate('document.querySelector("main").innerText')), 'и слов о нём нет');
  assert.equal(await evaluate(`document.querySelector('.gp-st[data-name] .gp-st-link').getAttribute('href')`), `/teacher/students/${g.students[0].id}`, 'имя ведёт в карточку');
  // формат меняют редко: в «Действиях»; онлайн-ученик с меткой у имени
  await evaluate(`document.querySelector('[data-mode="online"][data-id="${st.id}"]').closest('details').open = true`);
  assert.equal(await evaluate(`[...document.querySelectorAll('[data-mode][data-id="${st.id}"]')].map((b) => b.innerText).join(', ')`), 'Формат: онлайн, Формат: гибрид');
  await tap(`[data-mode="online"][data-id="${st.id}"]`);
  assert.ok(await waitFor(`[...document.querySelectorAll('.gp-st')].find((r) => r.querySelector('[data-id="${st.id}"]'))?.querySelector('.gp-who .pill')?.innerText === 'онлайн'`), 'стала онлайн: метка у имени');
  // окно 370 (у Кирилла окно просмотра узкое): страница не шире окна, строка ученика не шире списка
  await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 883, deviceScaleFactor: 2, mobile: true });
  try {
    assert.ok(await waitFor('innerWidth === 370'));
    assert.ok(await waitFor('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'без прокрутки вбок: ' + await evaluate('document.documentElement.scrollWidth'));
    assert.ok(await evaluate('[...document.querySelectorAll(".gp-st[data-name]")].every((r) => r.getBoundingClientRect().right <= document.querySelector(".gp-students").getBoundingClientRect().right + 1)'), 'строки в пределах списка');
    assert.ok(await evaluate('getComputedStyle(document.querySelector(".gp-st[data-name] .gp-l")).display !== "none"'), 'в узком окне у значений подписи');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  assert.deepEqual(errors(), []);
});

// 28.11 (Кирилл: «Тогда они будут знать, как готовиться и у них будет тренажер»; SPEC.md §7.25), 28.11 днём (Кирилл: «Сделай что бы
// тест с тренажером и вопросами с урока были единой системой»; §7.26): группа прошла уроки тестирования — в тренажёре ученика блок:
// что будет, сколько тем уже подтверждено и вход в режим подготовки; в нём вопросы тестирования, ответ проверяется сразу; окно 370
ui('тренажёр: подготовка к тестированию — блок с готовностью по темам и режим на вопросах тестирования; окно 370', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI подготовка', students: 'Тестов Тимур', position: 'js/13' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 883, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path + '#/train', { teacher: false });
    assert.ok(await waitFor('document.querySelector("#trExam")', 10000), 'блок подготовки в тренажёре');
    assert.equal(await evaluate('document.querySelector("#trExam h2").innerText'), 'Тестирование 3. JavaScript, уроки 1–12');
    assert.match(await evaluate('document.querySelector("#trExam").innerText'), /80 минут: 30 вопросов и 2 задачи на код по пройденным урокам\. Вопросы — из тестов уроков и этого тренажёра\./);
    assert.match(await evaluate('document.querySelector("#trExam .tr-sum").innerText.replace(/\\s+/g, " ")'), /^0 из \d+ тем тестирования, где последний ответ верный/, 'готовность по темам');
    assert.equal(await evaluate('document.querySelectorAll("#trExam a[href*=\'/quiz/\']").length'), 0, 'не уводит на отдельные страницы тестов');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'без прокрутки вбок');
    // режим подготовки: вопрос тестирования, ответ проверяется сразу
    await tap('#trExam a.action');
    assert.ok(await waitFor('location.pathname === "/me/train/testing" && /Подготовка/.test(document.querySelector(".tr-mode")?.innerText || "") && document.querySelector("#trTask")', 10000), 'режим подготовки с вопросом');
    assert.match(await evaluate('document.querySelector(".tr-mode").innerText'), /Тестирование 3/);
    assert.equal(await evaluate('document.querySelectorAll("#trExam").length'), 0, 'внутри подготовки блока «что будет» нет');
    await tap('.tr-card [data-opt="0"]');
    await tap('#trGo');
    assert.ok(await waitFor('document.querySelector(".tr-res")', 10000), 'ответ проверен');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'и в режиме подготовки без прокрутки вбок');
    // 02.01: «Дальше» уходила под нижнее меню, а фокус с клавиатуры терялся; вариант с тегами внутри фразы разваливался на столбцы
    assert.ok(await waitFor('document.activeElement.id === "trGo" && document.querySelector("#trGo").getBoundingClientRect().bottom <= document.querySelector(".me-nav").getBoundingClientRect().top'), '«Дальше» видна и в фокусе');
    assert.ok(await evaluate('[...document.querySelectorAll(".tr-opt")].every((b) => b.childNodes.length === 1)'), 'вариант одной фразой');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  assert.deepEqual(errors(), []);
});

// 20.11 (docs/UX.md, К5): обратимое — с «Вернуть» во всплывающем сообщении. 29.11 (Кирилл: «почему ушёл, обязательно узнавать»):
// сначала окно «Почему уходит?» — без причины не убрать; ушедший открывает кабинет — там вопрос «почему»; ответ — в карточке ученика
ui('убрать ученика из группы — с причиной и «Вернуть»; ушедший отвечает в кабинете, ответ в карточке', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI вернуть', students: 'Возвратов Влад\nОстаев Олег', position: 'js/14' });
  const st = g.students.find((x) => x.lastName === 'Возвратов');
  await open(`/teacher/groups/${g.id}?tab=students`);
  assert.ok(await waitFor(`document.querySelector('[data-out="${st.id}"]')`));
  const out = async () => { await evaluate(`document.querySelector('[data-out="${st.id}"]').closest('details').open = true`); await tap(`[data-out="${st.id}"]`); };
  await out();
  assert.ok(await waitFor('document.querySelector(".overlay #lvT")'), 'окно «Почему уходит?»');
  await tap('.overlay button.action:not(.secondary)');
  assert.ok(await waitFor('/Выберите причину/.test(document.querySelector("#lvErr")?.textContent || "")'), 'без причины не убрать');
  assert.equal(await evaluate(`!!document.querySelector('.gp-students [data-out="${st.id}"]')`), true, 'ещё в списке');
  await tap('.overlay [name=reason][value=time]');
  await tap('.overlay button.action:not(.secondary)');
  assert.ok(await waitFor('/убран\\(а\\) из группы/.test(document.querySelector(".toast")?.innerText || "") && document.querySelector(".toast .toast-act")'), 'сообщение с «Вернуть»');
  assert.ok(await waitFor(`!document.querySelector('.gp-students [data-out="${st.id}"]')`), 'убран из списка');
  await tap('.toast .toast-act');
  assert.ok(await waitFor(`document.querySelector('.gp-students [data-out="${st.id}"]')`), '«Вернуть» — снова в списке');
  // 27.12: вернуть позже, из «Убраны из группы», — тоже только с причиной, как у менеджера
  await out();
  assert.ok(await waitFor('document.querySelector(".overlay #lvT")'));
  await tap('.overlay [name=reason][value=time]');
  await tap('.overlay button.action:not(.secondary)');
  assert.ok(await waitFor(`document.querySelector('[data-back="${st.id}"]')`), 'строка «Убраны из группы»');
  await evaluate(`document.querySelector('[data-back="${st.id}"]').closest('details').open = true`);
  await tap(`[data-back="${st.id}"]`);
  assert.ok(await waitFor('document.querySelector(".overlay #bkT")'), 'окно «Почему возвращается?»');
  await tap('.overlay button.action:not(.secondary)');
  assert.ok(await waitFor('/Выберите причину/.test(document.querySelector("#bkErr")?.textContent || "")'), 'без причины не вернуть');
  await tap('.overlay [name=reason][value=changed]');
  await tap('.overlay button.action:not(.secondary)');
  assert.ok(await waitFor(`!document.querySelector('.overlay') && document.querySelector('.gp-students [data-out="${st.id}"]')`), 'вернули — снова в списке');
  // убрали насовсем: ученик открывает свой кабинет — один вопрос, ответ виден в карточке
  await out();
  assert.ok(await waitFor('document.querySelector(".overlay #lvT")'));
  await tap('.overlay [name=reason][value=silent]');
  await tap('.overlay button.action:not(.secondary)');
  assert.ok(await waitFor(`!document.querySelector('.gp-students [data-out="${st.id}"]')`), 'убран');
  const link = await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: false });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path, { teacher: false });
    assert.ok(await waitFor('document.querySelector("#exitForm")'), 'кабинет ушедшего: вопрос «почему»');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'без прокрутки вбок');
    await tap('#exitForm [name=reason][value=money]');
    await evaluate(`document.querySelector('#exitForm [name=note]').value = 'Подорожало'`);
    await tap('#exitForm button.action');
    assert.ok(await waitFor('/Спасибо/.test(document.querySelector("#exitForm")?.innerText || "")'), 'ответ принят');
  } finally { await cdp('Emulation.clearDeviceMetricsOverride'); }
  await open(`/teacher/students/${st.id}`);
  assert.ok(await waitFor('/Почему ушёл:[\\s\\S]*Не выходит на связь[\\s\\S]*Сам ученик:[\\s\\S]*Дорого, нет денег: Подорожало/.test(document.querySelector(".why-card")?.innerText || "")'), 'в карточке обе причины');
  assert.deepEqual(errors(), []);
});

// 29.11 (Кирилл: «новый вид слайда к каждому навыку с кодом: напечатайте код за столько-то времени»): слайд перед практикой,
// коды тем урока из объяснений; «Старт» → таймер; верно — зелёным, ошибка — красным; набрал — знаков в минуту
// 01.12: «Печатаем код» — только настоящие нажатия (подмена текста из консоли и вставка откатываются)
async function typeKeys(t) {
  for (const ch of t) {
    const o = ch === '\n' ? { key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, text: '\r' } : ch === '\b' ? { key: 'Backspace', code: 'Backspace', windowsVirtualKeyCode: 8 } : { key: ch, text: ch, unmodifiedText: ch };
    await cdp('Input.dispatchKeyEvent', { type: ch === '\b' ? 'rawKeyDown' : 'keyDown', ...o }); await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: o.key });
  }
}
// 01.01 (Кирилл: «то, что печатают, были реальными проектами… которые собираются… в конце чтобы скачать и посмотреть могли»)
const inFrame = async (expr) => { // страница ученика в рамке sandbox: спрашиваем её через отдельный мир DevTools
  const find = (t) => (t.frame.name === 'view' || /srcdoc/.test(t.frame.url) ? t.frame : (t.childFrames || []).map(find).find(Boolean));
  const f = find((await cdp('Page.getFrameTree')).frameTree); if (!f) return null;
  const { executionContextId } = await cdp('Page.createIsolatedWorld', { frameId: f.id });
  return (await cdp('Runtime.evaluate', { expression: expr, contextId: executionContextId, returnByValue: true })).result.value;
};
const projectSteps = async (l) => { const { parse, wanted } = await import('../../web/project/parts.js'), dir = path.join(ROOT, 'course', l, 'project'); return JSON.parse(fs.readFileSync(path.join(dir, 'project.json'), 'utf8')).files.flatMap((f) => parse(fs.readFileSync(path.join(dir, f), 'utf8'))).filter((p) => p.step).sort((a, b) => a.step - b.step).map((p) => wanted(p.text)); };
const steps16 = () => projectSteps('js/16');
ui('проект урока: печатаю по шагам, собранное сразу работает, перезагрузка не теряет, в конце скачиваю', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await open('/project/?l=js/16', { teacher: false });
  await evaluate("localStorage.clear()"); await cdp('Page.reload');
  assert.ok(await waitFor("/Шаг 1 из 6/.test(document.getElementById('count').textContent)"), 'первый шаг');
  const S = await steps16(), text = (id) => evaluate(`document.getElementById('${id}').textContent`), focused = () => evaluate("document.activeElement.id || document.activeElement.tagName");
  // 02.01: на ноутбуке печатать можно сразу; Tab из кода не уводит
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  assert.equal(await focused(), 'in');
  await typeKeys(S[0].slice(0, 4) + '#');
  assert.equal(await evaluate("document.querySelectorAll('#code .cur.bad').length"), 1, 'неверный знак красный и дальше не пускает');
  await typeKeys('ы');
  assert.match(await text('note'), /Русская раскладка/);
  await cdp('Input.insertText', { text: S[0].slice(4, 20) });
  assert.match(await text('note'), /Вставлять нельзя/);
  // 02.01: курсор в невидимом поле увели (Ctrl+A, стрелки), следующий знак всё равно встаёт на своё место
  await typeKeys(S[0].slice(4, 12));
  await evaluate("document.getElementById('in').select()"); await typeKeys(S[0].slice(12, 20));
  await evaluate("document.getElementById('in').setSelectionRange(0, 0)"); await typeKeys(S[0].slice(20, 30));
  await cdp('Page.reload');
  assert.ok(await waitFor("/Шаг 1 из 6/.test(document.getElementById('count').textContent)"));
  assert.equal(await evaluate(`JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('ml-project:')))).at`), 30, 'после перезагрузки продолжаю с того же знака');
  // 02.01: тот же проект печатают в соседней вкладке: эта вкладка продолжает с того же места, а не затирает его
  await evaluate(`(() => { const k = Object.keys(localStorage).find((x) => x.startsWith('ml-project:')), v = JSON.stringify({ ...JSON.parse(localStorage.getItem(k)), at: 32 }); localStorage.setItem(k, v); dispatchEvent(new StorageEvent('storage', { key: k, newValue: v })); })()`);
  await typeKeys(S[0].slice(32));
  assert.ok(await waitFor("!document.getElementById('next').hidden"), 'шаг собран: «Дальше»');
  await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
  await sleep(200);
  assert.match(await text('count'), /Шаг 1/, '02.01: Enter по привычке после последней строки подсказку не пропускает');
  assert.ok(await waitFor("document.activeElement.id === 'next'"), 'через секунду Enter нажимает «Дальше»');
  await tap('#next');
  await typeKeys(S[1]);
  assert.ok(await waitFor("!document.getElementById('next').hidden"));
  await sleep(500);
  assert.equal(await inFrame("document.querySelector('#bean').click(), document.querySelector('#score').textContent"), '1', 'второй шаг напечатан: щелчок по зерну считает очки');
  for (const code of S.slice(2)) { await tap('#next'); await typeKeys(code); assert.ok(await waitFor("!document.getElementById('next').hidden")); }
  await tap('#next');
  assert.ok(await waitFor("document.getElementById('zip')"), 'в конце «Скачать проект»');
  assert.match(await text('step'), /Проект собран/);
  assert.equal(await text('note'), '', '02.01: подсказки прошлого шага под собранным проектом нет');
  await tap('#again'); await tap('#again');
  assert.deepEqual([await text('again'), await text('count')], ['Точно? Всё сотрётся', 'Готово'], '02.01: одно нажатие, даже двойное, собранное не стирает');
  // скачанное — настоящий архив с файлами проекта без меток
  const zip = await evaluate(`(async () => { let b; const o = URL.createObjectURL; URL.createObjectURL = (x) => { b = x; return o(x); }; HTMLAnchorElement.prototype.click = function () { window.__name = this.download; }; document.getElementById('zip').click();
    for (let i = 0; i < 40 && !b; i++) await new Promise((r) => setTimeout(r, 50)); const t = new TextDecoder().decode(await b.arrayBuffer()); return JSON.stringify({ name: window.__name, pk: t.slice(0, 2), files: ['index.html', 'style.css', 'script.js'].every((f) => t.includes('igra-poymay-zerno/' + f)), marks: /[▸◂]/.test(t) }); })()`);
  assert.deepEqual(JSON.parse(zip), { name: 'igra-poymay-zerno.zip', pk: 'PK', files: true, marks: false });
  assert.deepEqual(errors(), []);
});
// 02.01: рамка загружалась заново с верха, и то, о чём говорит подпись шага, оставалось ниже её края
ui('проект урока: после шага рамка показывает то, что он добавил', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await open('/project/?l=htmlx/24', { teacher: false });
  await evaluate("localStorage.clear(); localStorage.setItem('ml-project:anon:htmlx/24', JSON.stringify({ n: 5, at: 0, errors: 0, ms: 0 }))"); await cdp('Page.reload');
  assert.ok(await waitFor("/Шаг 6/.test(document.getElementById('count').textContent)"));
  await sleep(800);
  assert.equal(await inFrame("(() => { const r = document.querySelector('.bag').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()"), true, 'список «Что взять» виден');
  await evaluate('localStorage.clear()');
});

// 02.01, третья волна: у скриптов новое рисует сама страница, и на телефоне оно стояло ниже края; «Нравится 0» не находилось по слову «Нравится»
ui('проект урока с телефона: после шага скрипта видно то, что изменилось, и кнопка, которую просят нажать', async () => {
  const phone = { width: 360, height: 640, deviceScaleFactor: 1, mobile: true }, at = async (l, n) => {
    await open('/project/?l=' + l, { teacher: false });
    await evaluate(`localStorage.clear(); localStorage.setItem('ml-project:anon:${l}', JSON.stringify({ n: ${n}, at: 0, errors: 0, ms: 0 }))`); await cdp('Page.reload');
    assert.ok(await waitFor(`/Шаг ${n + 1} /.test(document.getElementById('count').textContent)`));
  };
  const seen = (sel) => inFrame(`(() => { const r = document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight; })()`);
  await cdp('Emulation.setDeviceMetricsOverride', phone);
  try {
    await at('js/14', 0); await sleep(1500);
    await typeKeys((await projectSteps('js/14'))[0]);
    assert.ok(await waitFor("!document.getElementById('next').hidden")); await sleep(2500);
    assert.equal(await seen('#voice'), true, 'js/14, шаг 1: слова диктора под табло видны');
    await at('react/12', 2); await sleep(1500);
    await typeKeys((await projectSteps('react/12'))[2]);
    assert.ok(await waitFor("!document.getElementById('next').hidden")); await sleep(2500);
    assert.equal(await seen('.cats button'), true, 'react/12, шаг 3: «Нравится» видна');
  } finally { await evaluate('localStorage.clear()'); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  assert.deepEqual(errors(), []);
});

ui('проект урока с телефона: код и проект вкладками, по ширине ничего не вылезает', async () => {
  const phone = (height) => cdp('Emulation.setDeviceMetricsOverride', { width: 375, height, screenWidth: 375, screenHeight: 740, deviceScaleFactor: 2, mobile: true });
  await phone(740); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  try {
    await open('/project/?l=js/16', { teacher: false });
    await evaluate("localStorage.clear()"); await cdp('Page.reload');
    assert.ok(await waitFor("/Шаг 1 из 6/.test(document.getElementById('count').textContent)"));
    const vis = (s) => evaluate(`document.querySelector('${s}').getBoundingClientRect().width > 0`);
    assert.deepEqual([await vis('.pj-code'), await vis('.pj-out')], [true, false], 'сначала код');
    await tap('[data-tab="out"][aria-pressed]');
    assert.deepEqual([await vis('.pj-code'), await vis('.pj-out')], [false, true], '«Мой проект»');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'нет прокрутки вбок');
    await tap('[data-tab="code"][aria-pressed]'); await tap('#code');
    // 02.01: клавиатура закрыла низ экрана: печатаемый знак всё время над ней
    await phone(330);
    assert.ok(await waitFor("document.body.classList.contains('pj-kb')"));
    const first = (await steps16())[0], seen = `(() => { const c = document.querySelector('#code .cur')?.getBoundingClientRect(), b = document.querySelector('#scroll').getBoundingClientRect(); return !c || c.top >= b.top && c.bottom <= b.bottom && b.bottom < innerHeight; })()`;
    for (let i = 0; i < first.length; i += 9) { assert.ok(await evaluate(seen), 'виден знак ' + i); await typeKeys(first.slice(i, i + 9)); }
    await phone(740);
    assert.deepEqual([await vis('.pj-code'), await vis('.pj-out'), await vis('#next')], [false, true, true], '02.01: шаг закончен, на экране результат и «Дальше»');
    await sleep(700);
    assert.ok(await inFrame("innerWidth > 300 && document.body.innerText.trim().length > 0 && document.body.getBoundingClientRect().height > 50"), 'в рамке собранная страница, а не белый экран');
    await tap('#next');
    assert.deepEqual([await vis('.pj-code'), await vis('.pj-out')], [true, false], '«Дальше» возвращает к коду');
    assert.ok(await evaluate("parseFloat(getComputedStyle(document.getElementById('in')).fontSize) >= 16"), 'айфон не приближает страницу при наборе');
  } finally { await evaluate('localStorage.clear()'); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});
// 02.01 (Кирилл: «не на отдельной странице печатали, а прям с нуля прописывали команду, затем прописывали код и так по частям на время…
// в конце видели результат и у себя могли его развернуть»): весь проект собирают на слайде
const slideType = async () => { await tap('[data-action="type-start"]'); assert.ok(await waitFor("!document.querySelector('#tpIn').readOnly"), '«Старт»'); await typeKeys(await evaluate('typeItems()[state().tyi || 0].code.split("\\n").map((l) => l.trim()).join("\\n")')); assert.ok(await waitFor("/знаков в минуту/.test(document.getElementById('tpRes')?.innerText || '')"), 'шаг напечатан'); };
ui('проект на слайде: команды с нуля, код по шагам на время, результат живой, в конце запуск у себя', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  await open('/js/16/?self'); await evaluate("Object.keys(localStorage).filter((k) => k.startsWith('ml-project:')).forEach((k) => localStorage.removeItem(k)); go(slides.findIndex((s) => s.project))");
  assert.ok(await waitFor('PJ.d && typeItems().length', 12_000), 'проект загрузился на слайд');
  assert.deepEqual(await evaluate("typeItems()[0].code.split('\\n')"), ['mkdir igra-poymay-zerno', 'cd igra-poymay-zerno', 'code .'], 'первыми идут команды терминала');
  assert.equal(await evaluate("[...document.querySelectorAll('.tp-dot')].map((x) => x.textContent).join('')"), '$123456');
  assert.equal(await evaluate("document.querySelectorAll('.pj-cmds li').length"), 3, 'у каждой команды сказано зачем');
  assert.ok(await evaluate("!document.querySelector('[data-action=\"type-next\"]')"), 'пока шаг не закончен, на слайде одно дело');
  await slideType(); await tap('[data-action="type-next"]');
  assert.match(await evaluate("document.querySelector('.pj-use').innerText"), /^Зачем: .{20}/, 'у шага сказано, зачем он в настоящей работе');
  assert.ok(await evaluate("new Set([...document.querySelectorAll('#tpCode i')].map((x) => getComputedStyle(x).color)).size >= 3"), 'код цветной');
  await slideType(); await tap('[data-action="type-next"]'); await slideType();
  await sleep(700);
  assert.equal(await inFrame("document.querySelector('#bean').click(), document.querySelector('#score').textContent"), '1', 'второй шаг напечатан: щелчок по зерну считает очки');
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.pj-see iframe')).opacity"), '1', 'рамка проекта видна');
  assert.equal(await evaluate("JSON.parse(localStorage.getItem(Object.keys(localStorage).find((k) => k.startsWith('ml-project:')))).n"), 2, 'дома на странице проекта продолжит с третьего шага');
  for (let k = 3; k <= 6; k++) { await tap('[data-action="type-next"]'); await slideType(); }
  await tap('[data-action="type-next"]');
  assert.ok(await waitFor("/Запустите у себя/.test(document.querySelector('.pj-home')?.innerText || '') && document.querySelector('[data-action=\"pj-zip\"]')"), 'в конце: как запустить у себя и «Скачать проект»');
  await evaluate("(() => { window.__zip = ''; const c = HTMLAnchorElement.prototype.click; HTMLAnchorElement.prototype.click = function () { if (this.download) window.__zip = this.download; else c.call(this); }; })()");
  await tap('[data-action="pj-zip"]');
  assert.ok(await waitFor("window.__zip === 'igra-poymay-zerno.zip'"), 'архив называется как папка из первой команды');
  await evaluate("Object.keys(localStorage).filter((k) => k.startsWith('ml-project:')).forEach((k) => localStorage.removeItem(k))");
  assert.deepEqual(errors(), []);
});
// 02.01: «Тесты кода #2» ждал собранных страниц, которых у записанного проекта нет, и слайд говорил «проверьте интернет»
ui('проект каждого урока загружается на слайд', async () => {
  const ids = fs.readdirSync(path.join(ROOT, 'course')).flatMap((t) => (fs.statSync(path.join(ROOT, 'course', t)).isDirectory() ? fs.readdirSync(path.join(ROOT, 'course', t)).map((n) => `${t}/${n}`) : [])).filter((id) => fs.existsSync(path.join(ROOT, 'course', id, 'project/project.json')));
  assert.ok(ids.length >= 105, 'проектов: ' + ids.length);
  await open('/js/16/?self');
  assert.deepEqual(await evaluate(`import('/project/slide.js').then(async ({ loadParts }) => { const bad = []; for (const id of ${JSON.stringify(ids)}) await loadParts(id, '').then((d) => { if (d.items.length < d.steps || d.items.some((x) => !x.code)) bad.push(id + ': нет кода'); }, (e) => bad.push(id + ': ' + e.message)); return bad; })`), []);
});

ui('проект на слайде с телефона: одно дело на экране, вбок ничего не вылезает', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 740, deviceScaleFactor: 2, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  try {
    await open('/react/05/?self'); await evaluate('go(slides.findIndex((s) => s.project))');
    assert.ok(await waitFor('PJ.d && typeItems().length', 12_000));
    const vis = (q) => evaluate(`(document.querySelector('${q}')?.getBoundingClientRect().height || 0) > 0`);
    assert.deepEqual([await vis('.tp-ed'), await vis('.pj-see')], [true, false], 'печатают: виден код');
    await slideType();
    assert.deepEqual([await vis('.tp-ed'), await vis('.pj-see')], [false, true], 'закончили: виден проект');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'нет прокрутки вбок');
    await tap('[data-action="type-next"]');
    assert.deepEqual([await vis('.tp-ed'), await vis('.pj-see')], [true, false]);
  } finally { await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  assert.deepEqual(errors(), []);
});
ui('проект на трансляции: шаг начинает преподаватель, на доске ход класса, не успевшему шаг дописан', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI проект', students: 'Токтосунова Айдана\nИсаев Бекзат', position: 'js/16' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/16', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  await open(`/js/16/?live=${room.code}`, { teacher: false });
  await bindByPin(room.code, g.students[0].pin);
  assert.ok(await waitFor("document.querySelector('.att-chip.on')"), 'ученик на уроке');
  const slide = await evaluate('slides.findIndex((s) => s.project)'); // на странице слайдов больше, чем в файле урока
  const push = (st) => call('PUT', `/api/live/${room.code}`, { state: { seq: Date.now() + 1000, mode: 'live', slide, st } });
  await push({ tyi: 0 });
  assert.ok(await waitFor("document.querySelector('#tpIn[readonly]') && /Преподаватель нажмёт/.test(document.querySelector('.tp-bar').textContent)", 12_000), 'ждёт «Старт» преподавателя');
  await push({ tyi: 0, tyRun: 'pj1', tyAt: Date.now() });
  assert.ok(await waitFor("!document.querySelector('#tpIn').readOnly"), '«Старт» пришёл');
  await typeKeys('mkdir igra');
  const row = async (item, run) => (await call('GET', `/api/live/${room.code}/typing/board?item=${item}&run=${run}`)).students.find((x) => x.chars);
  let me; for (let k = 0; k < 20 && me?.chars !== 10; k++) { await sleep(300); me = await row(0, 'pj1'); }
  assert.equal(me?.chars, 10, 'ход ученика на доске');
  // второй шаг кода ученик не печатал вовсе: преподаватель закончил, и проект у него всё равно идёт дальше
  await push({ tyi: 2, tyRun: 'pj2', tyAt: Date.now(), tyStop: 'pj2' });
  assert.ok(await waitFor("/шаг 2 из 6/i.test(document.querySelector('.intro .tag').textContent) && document.querySelector('.pj-split.done .pj-see iframe')", 12_000), 'шаг закончен');
  await sleep(900);
  assert.equal(await inFrame("document.querySelector('#bean').click(), document.querySelector('#score').textContent"), '1', 'шаг дописан за ученика: зерно считает очки');
  await push({ tyi: 7 });
  assert.ok(await waitFor("document.querySelector('[data-action=\"pj-zip\"]')", 12_000), 'в конце и ученик видит «Скачать проект»');
  // у преподавателя: до «Старт» код разбирают вместе, во время набора доска класса
  await open(`/js/16/#${slide + 1}`);
  assert.ok(await waitFor("TEACHER && PJ.d && document.querySelector('.tp-lead .pj-split') && !document.getElementById('tpIn')", 12_000), 'код и проект на экране, поля набора у преподавателя нет');
  await evaluate(`(() => { liveRoom = '${room.code}'; const st = state(); st.tyi = 0; st.tyRun = 'pj1'; st.tyAt = Date.now(); render(false); })()`);
  assert.ok(await waitFor("document.querySelector('#tpBoard .tp-st')", 8000), 'время идёт: доска класса');
  await evaluate('liveRoom = ""; localStorage.clear()');
  assert.deepEqual(errors(), []);
});
// прежний набор кода на время остался у хакатонов и запасным: уроки этих тестов получили проекты (01.01), здесь проект убираем до показа
const uiTyping = (name, fn) => ui(name, async () => {
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "Object.defineProperty(window,'LESSON',{configurable:true,get(){return this.__l},set(v){v.slides.forEach((s)=>{delete s.project});this.__l=v}})" });
  try { await fn(); } finally { await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); }
});
uiTyping('презентация: «Печатаем код» — ученик сам: коды тем урока, таймер, цвета кода и подсветка набранного, результат', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); // тесты до этого меняют размер окна
  await open('/js/02/?self'); // 23.12: второй код урока с кавычкой и русским словом теперь у JS #2
  const n = await evaluate("slides.findIndex((s) => s.type === 'type') + 1");
  assert.ok(n > 0 && await evaluate(`slides[${n}].type === 'practice'`), 'слайд стоит прямо перед практикой');
  await open('/js/02/?self#' + n);
  assert.ok(await waitFor("document.querySelectorAll('.tp-dot').length >= 3 && document.querySelector('#tpIn[readonly]')"), 'несколько кодов; до «Старт» поле закрыто');
  const code = await evaluate('typeItems()[0].code');
  assert.ok(!/\/\//.test(code) && code.length >= 12, 'код без комментариев: ' + code);
  assert.match(await evaluate("document.getElementById('tpTime').textContent"), /^\d\d:\d\d$/);
  assert.ok(await evaluate("document.querySelectorAll('#tpCode .token').length >= 2"), 'код в цветах кода, а не одним цветом');
  await tap('[data-action="type-start"]');
  assert.ok(await waitFor("!document.querySelector('#tpIn').readOnly"), '«Старт» — можно печатать');
  assert.equal(await evaluate("document.activeElement.id"), 'tpIn', 'после «Старт» можно сразу печатать');
  assert.ok(await evaluate("document.querySelector('#tpEd.code-window .code-head') && document.querySelectorAll('#tpCode .line-no').length === typeItems()[0].code.split('\\n').length"), 'код в окне редактора с номерами строк');
  assert.match(await evaluate("document.querySelector('.intro .tag').textContent"), /печатаем/i, 'шапка — тема, откуда код');
  await typeKeys(code.slice(0, 3) + '#');
  assert.equal(await evaluate("document.querySelectorAll('#tpCode i.ok').length"), 3, 'набранное верно — в полную силу');
  assert.equal(await evaluate("document.querySelectorAll('#tpCode i.bad').length"), 1, 'ошибка красная');
  assert.ok(await evaluate("document.querySelectorAll('#tpCode i.cur').length === 1 && getComputedStyle(document.querySelector('#tpCode i.w')).opacity < 0.5"), 'курсор один, ещё не набранное приглушено');
  assert.match(await evaluate("document.getElementById('tpStatus').innerText"), /Ошибок: 1/, 'полоса снизу: ошибки');
  await evaluate(`(() => { const i = document.getElementById('tpIn'); i.value = ${JSON.stringify(code)}; i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  assert.equal(await evaluate("document.getElementById('tpIn').value"), code.slice(0, 3) + '#', 'подмена текста из консоли откатилась');
  await cdp('Input.insertText', { text: code.slice(3, 12) }); // так приходит вставка и подсказка клавиатуры: много знаков разом
  assert.equal(await evaluate("document.getElementById('tpIn').value"), code.slice(0, 3) + '#', 'много знаков разом — не набор');
  assert.match(await evaluate("document.getElementById('tpStatus').innerText"), /Вставлять нельзя/);
  await typeKeys('\b' + code.split('\n').map((l) => l.trimStart()).join('\n').slice(3)); // без отступов — тоже верно
  assert.ok(await waitFor("/знаков в минуту/.test(document.getElementById('tpRes')?.innerText || '') && /ошибок 1/.test(document.getElementById('tpRes').innerText)"), 'результат: скорость и ошибка, которую исправили');
  // 01.12 (вернули работу от 30.11): в итоге есть точность — доля верных нажатий; исправленная ошибка тоже нажатие
  assert.match(await evaluate("document.getElementById('tpRes').innerText"), /точность 9\d%/, 'итог: точность');
  assert.ok(await evaluate("document.querySelector('.tp-dot.done')"), 'первый код отмечен сделанным');
  await tap('[data-action="type-next"]');
  assert.ok(await waitFor("document.querySelectorAll('.tp-dot')[1].classList.contains('now') && document.querySelector('#tpIn').value === ''"), 'следующий код — поле пустое');
  // 01.12 (вернули работу от 30.11, Кирилл: «доработай как надо, продуманно»): второй код урока — с кавычками и русским словом в строке
  const flat = (await evaluate('typeItems()[1].code')).split('\n').map((l) => l.trimStart()).join('\n');
  const q = flat.indexOf('"'), ru = flat.search(/[А-Яа-яЁё]/);
  assert.ok(q > 0 && ru > q, 'в коде есть кавычка и русская буква в строке: ' + flat);
  await tap('[data-action="type-start"]');
  assert.ok(await waitFor("!document.querySelector('#tpIn').readOnly"));
  await typeKeys(flat.slice(0, q) + '“'); // телефон сам меняет кавычку на «умную»: это не ошибка ученика
  assert.equal(await evaluate("document.getElementById('tpIn').value.slice(-1)"), '"', '«умная» кавычка принята как обычная');
  assert.match(await evaluate("document.getElementById('tpStatus').innerText"), /Без ошибок/, 'и ошибкой не посчитана');
  await typeKeys('ы'); // клавиатура осталась на русском: в коде здесь не русская буква
  assert.equal(await evaluate("document.getElementById('tpIn').value.length"), q + 1, 'русская буква там, где в коде её нет, не принята');
  assert.match(await evaluate("document.getElementById('tpStatus').innerText"), /русская раскладка/i, 'подсказка: переключить раскладку');
  assert.equal(await evaluate('TYPE.errors'), 0, 'это не ошибка набора: точность не падает');
  await typeKeys(flat.slice(q + 1)); // дальше в строке русское слово: там, где оно в коде, русские буквы принимаются
  assert.ok(await waitFor("/знаков в минуту/.test(document.getElementById('tpRes')?.innerText || '')"), 'код с русским словом набран до конца');
  assert.match(await evaluate("document.getElementById('tpRes').innerText"), /точность 100%, без ошибок/, 'итог без ошибок: точность 100%');
  assert.deepEqual(errors(), []);
});

// 30.11 (Кирилл: «учителю не нужно печатать… время, чтобы учитель задавал сам»): у преподавателя поля нет, время на код − / +,
// «Старт» → идёт время и «Закончить» → 00:00, «Ещё раз»; без трансляции — подсказка, где печатают ученики.
// 02.12 (Кирилл: «зачем учителю код чтоб стоял пусть только прогресс учеников отображается»): кода у преподавателя тоже нет;
// раскладка одна на все три состояния — время, точки кодов и кнопки при нажатии не сдвигаются
uiTyping('презентация: «Печатаем код» у преподавателя — без кода и поля, своё время, «Старт», «Закончить», ничего не сдвигается', async () => {
  const n = await (async () => { await open('/js/04/'); return evaluate("slides.findIndex((s) => s.type === 'type') + 1"); })();
  await open('/js/04/#' + n);
  assert.ok(await waitFor("document.querySelector('.tp-lead #tpTime') && !document.querySelector('.tp-lead .code-window') && !document.getElementById('tpIn')"), 'у преподавателя нет ни кода, ни поля для набора');
  assert.match(await evaluate("document.querySelector('.tp-hint').textContent"), /Начните урок группы/);
  const sec = await evaluate('typeItems()[0].sec');
  await tap('[data-action="type-time"][data-value="15"]');
  await tap('[data-action="type-time"][data-value="15"]');
  assert.equal(await evaluate("document.getElementById('tpTime').textContent"), await evaluate(`formatTime(${sec + 30})`), 'время на код — +30 секунд, меняется сам таймер');
  const spot = `JSON.stringify(['#tpTime', '.tp-pick', '.tp-dots', '.tp-main', '[data-action="type-next"]', '.tp-hint'].map((q) => { const b = document.querySelector(q).getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }))`;
  const idle = await evaluate(spot);
  await tap('[data-action="type-start"]');
  assert.ok(await waitFor("document.querySelector('[data-action=\"type-stop\"]') && getComputedStyle(document.querySelector('.tp-pick')).visibility === 'hidden'"), 'идёт время: «Закончить», кнопки времени скрыты');
  assert.equal(await evaluate(spot), idle, 'время пошло — таймер, точки и кнопки на тех же местах');
  assert.ok(await evaluate('!!state().tyRun && state().tySec[0] === ' + (sec + 30)), 'запуск и время уходят ученикам в состоянии слайда');
  await tap('[data-action="type-stop"]');
  assert.ok(await waitFor("document.getElementById('tpTime').textContent === '00:00' && document.querySelector('[data-action=\"type-again\"]')"), '«Закончить» — 00:00, «Ещё раз»');
  assert.equal(await evaluate(spot), idle, '«Закончить» — снова ничего не сдвинулось');
  // 01.12 (вернули работу от 30.11): доска преподавателя показывает итог класса — точность и рост, без мест. Данные доски даёт
  // сервер (tests/lesson/typing.test.js), здесь проверяется только то, как они нарисованы
  const board = await evaluate(`(() => { const st = state(); TYPE.board = { key: (st.tyi || 0) + ':' + (st.tyRun || ''), data: { done: 2, typing: 0, cpm: 74, acc: 95, better: 1, compared: 2, students: [
    { name: 'Асанова Алина', chars: 60, of: 60, errors: 1, cpm: 80, done: true, started: true, acc: 98, prev: 60 },
    { name: 'Беков Тимур', chars: 60, of: 60, errors: 5, cpm: 68, done: true, started: true, acc: 92, prev: 70 }] } };
    const d = document.createElement('div'); d.innerHTML = typeBoardHtml(st); return JSON.stringify({ stats: [...d.querySelectorAll('.tp-stat')].map((x) => [x.querySelector('span').textContent, x.querySelector('b').textContent]),
      nums: [...d.querySelectorAll('.tp-st')].map((x) => [x.className, x.querySelector('.tp-num b').textContent, x.querySelector('.tp-up')?.textContent || '']) }); })()`);
  assert.deepEqual(JSON.parse(board).stats, [['Закончили', '2 из 2'], ['В среднем', '74 зн/мин'], ['Точность', '95%'], ['Быстрее прошлого раза', '1 из 2']], 'итог класса — четыре числа');
  assert.deepEqual(JSON.parse(board).nums, [['tp-st full', '80', '↑20'], ['tp-st full', '68', '']], 'у ученика скорость; рост — только у того, кто напечатал быстрее своего прошлого раза');
  assert.deepEqual(errors(), []);
});

// 30.11: трансляция идёт — преподаватель нажал «Старт» с 1:30 на код → у ученика на телефоне то же время, он печатает →
// у преподавателя на доске его ход; преподаватель «Закончить» → у ученика итог
uiTyping('«Печатаем код» на трансляции: время от преподавателя, ход ученика на доске, «Закончить» — итог у ученика', async () => {
  await call('POST', `/api/live/${seed.code}/go`, { state: { slide: 0 } });
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  if (await waitFor("document.querySelector('#attMail')", 2500)) await bindByPin(seed.code, seed.pin);
  assert.ok(await waitFor("document.querySelector('.att-chip.on') && document.body.classList.contains('live-follow')"), 'ученик на уроке');
  const slide = await evaluate("slides.findIndex((s) => s.type === 'type')");
  const push = (st) => call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now() + 1000, mode: 'live', slide, st } });
  await push({ tyi: 0, tySec: { 0: 90 } });
  assert.ok(await waitFor("document.querySelector('#tpIn[readonly]') && /Преподаватель нажмёт/.test(document.querySelector('.tp-bar').textContent)"), 'ждёт «Старт» преподавателя');
  // 01.12: у ученика на трансляции слайд не выделяется и не перетаскивается (у Кирилла оставалась «тень» текста)
  assert.equal(await evaluate("getComputedStyle(document.querySelector('.slide h2')).userSelect"), 'none', 'заголовок не выделяется');
  assert.equal(await evaluate("(() => { const e = new DragEvent('dragstart', { bubbles: true, cancelable: true }); document.querySelector('.slide h2').dispatchEvent(e); return e.defaultPrevented; })()"), true, 'и не перетаскивается');
  assert.equal(await evaluate("getComputedStyle(document.getElementById('tpIn')).userSelect"), 'text', 'а поле набора работает');
  assert.equal(await evaluate("document.getElementById('tpTime').textContent"), '01:30', 'время — от преподавателя');
  await push({ tyi: 0, tySec: { 0: 90 }, tyRun: 'rui1', tyAt: Date.now() });
  assert.ok(await waitFor("!document.querySelector('#tpIn').readOnly"), '«Старт» пришёл — печатает');
  const code = await evaluate('typeItems()[0].code');
  await typeKeys(code.slice(0, 5));
  let me = null;
  for (let k = 0; k < 20 && !(me && me.chars === 5); k++) { await sleep(300); me = (await call('GET', `/api/live/${seed.code}/typing/board?item=0&run=rui1`)).students.find((x) => x.name.startsWith('Асанова')); }
  assert.ok(me && me.started && me.chars === 5 && !me.done, 'ход ученика дошёл до доски: ' + JSON.stringify(me));
  await push({ tyi: 0, tySec: { 0: 90 }, tyRun: 'rui1', tyAt: Date.now(), tyStop: 'rui1' });
  assert.ok(await waitFor("/знаков в минуту|Время вышло/.test(document.getElementById('tpRes')?.innerText || '')"), '«Закончить» — у ученика итог');
  assert.match(await evaluate("document.getElementById('tpRes').innerText"), /точность \d+%/, 'в итоге ученика на трансляции есть точность');
  for (let k = 0; k < 20 && !(me && me.done); k++) { await sleep(300); me = (await call('GET', `/api/live/${seed.code}/typing/board?item=0&run=rui1`)).students.find((x) => x.name.startsWith('Асанова')); }
  assert.ok(me.done, 'на доске — закончил');
  // 27.12: обновил страницу после итога: итог на месте, печатать заново не просят
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  assert.ok(await waitFor("/точность \\d+%/.test(document.getElementById('tpRes')?.innerText || '') && /Готово/.test(document.querySelector('.tp-wait').textContent)"), 'после F5 итог остался');
  assert.equal(await evaluate("document.getElementById('tpIn').readOnly"), true, 'печатать заново не просят');
  // доска у преподавателя: та же трансляция с его стороны
  await open(`/js/14/#${slide + 1}`);
  assert.ok(await waitFor('TEACHER'), 'вид преподавателя');
  await evaluate(`(() => { liveRoom = '${seed.code}'; const st = state(); st.tyi = 0; st.tyRun = 'rui1'; st.tyAt = Date.now() - 100000; st.tyStop = 'rui1'; render(false); })()`);
  assert.ok(await waitFor("document.querySelector('#tpBoard .tp-st .tp-num b') && /Закончили\\d+ из/.test(document.querySelector('.tp-stats').textContent)", 6000), 'у преподавателя доска: ученик закончил, у него скорость');
  // 02.12: на трансляции у преподавателя только ход учеников — кода нет; плитки помещаются без прокрутки;
  // «Ещё раз» и «Закончить» не сдвигают ни время, ни итог класса, ни плитки (ученики не пропадают, пока сервер отвечает)
  assert.ok(await evaluate("!document.querySelector('.tp-lead .code-window') && (() => { const g = document.querySelector('.tp-grid'); return g.scrollHeight <= g.clientHeight + 1; })()"), 'кода нет, плитки помещаются');
  const spot = `JSON.stringify(['#tpTime', '.tp-dots', '.tp-main', '.tp-stats', '.tp-st', '.tp-meter'].map((q) => { const b = document.querySelector(q).getBoundingClientRect(); return [Math.round(b.left), Math.round(b.top), Math.round(b.width), Math.round(b.height)]; }))`;
  const over = await evaluate(spot), tiles = await evaluate("document.querySelectorAll('#tpBoard .tp-st').length"); // в общей комнате тестов учеников может быть больше одного
  await tap('[data-action="type-again"]');
  assert.ok(tiles >= 1 && await evaluate("document.querySelectorAll('#tpBoard .tp-st').length") === tiles, '«Ещё раз»: плитки учеников на месте сразу, без «Ждём учеников…»');
  assert.equal(await evaluate(spot), over, '«Ещё раз» — время пошло, ничего не сдвинулось');
  await tap('[data-action="type-stop"]');
  assert.ok(await waitFor("document.querySelector('[data-action=\"type-again\"]')"), 'снова закончили');
  assert.equal(await evaluate(spot), over, '«Закончить» — ничего не сдвинулось');
  assert.deepEqual(errors(), []);
});

// 30.11 (проход всех уроков в окне 1000×560): слайд с деревом папок при листании ронял движок — у строк дерева нет номера строки,
// подгонка размера кода его ждала («Cannot read properties of null»), и слайд дорисовывался не до конца. 11 уроков, в том числе HTML #2
ui('листание через слайд с деревом папок — без ошибок, слайд дорисован', async () => {
  await open('/html/02/');
  const n = await evaluate("slides.findIndex((s) => s.type === 'theory' && typeof s.code === 'string' && treeLines(s.code))");
  assert.ok(n > 0, 'в HTML #2 есть объяснение с деревом папок');
  await evaluate(`go(${n})`);
  assert.ok(await waitFor(`current === ${n} && document.getElementById('slideCounter').textContent.startsWith('${String(n + 1).padStart(2, '0')}')`), 'слайд открыт, счётчик обновлён');
  assert.deepEqual(errors(), []);
});

// 30.11 (Кирилл по снимку TypeScript #2, практика, окно ~1000×560: «многое криво отображается»): сводка «Автопроверка» появляется
// через секунду после показа слайда — место уже рассчитано без неё, и строка о расширении VS Code налезала на «Старт таймера»;
// в нижней панели «▶ Продолжить трансляцию» налезала на «Перерыв»
const overlaps = (sel) => `(() => { const els = [...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.getClientRects().length && e.offsetWidth && !e.hidden); const bad = [];
  for (let i = 0; i < els.length; i++) for (let j = i + 1; j < els.length; j++) { if (els[i].contains(els[j]) || els[j].contains(els[i])) continue;
    const a = els[i].getBoundingClientRect(), b = els[j].getBoundingClientRect();
    if (a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1) bad.push((els[i].id || els[i].className || els[i].textContent.trim().slice(0, 20)) + ' × ' + (els[j].id || els[j].className || els[j].textContent.trim().slice(0, 20))); }
  return bad; })()`;
ui('окно ~1000×560: «Автопроверка» на практике и нижняя панель с «Продолжить трансляцию» ни на что не налезают', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1000, height: 560, deviceScaleFactor: 1, mobile: false });
  try {
    await open('/ts/02/');
    const n = await evaluate("slides.findIndex((s) => s.type === 'practice' && s.practice === 'joint') + 1");
    await open('/ts/02/#' + n);
    assert.ok(await waitFor("document.getElementById('pcLive') && document.getElementById('timerDisplay')"), 'слайд практики с местом под автопроверку');
    await sleep(500); // место рассчитано без сводки
    const side = '.task-side .flow li, .task-side .task-links > *, #timerDisplay, .task-timer button, .vsc-note, #pcLive, .task-card';
    assert.deepEqual(await evaluate(overlaps(side)), [], 'до сводки ничего не налезает');
    const show = `(() => { const real = window.fetch; window.fetch = (u, o) => (String(u).endsWith('/practice') ? Promise.resolve(new Response(JSON.stringify({ parts: { joint: { students: new Array(35).fill(0), tried: 0, complete: 0 } } }), { headers: { 'Content-Type': 'application/json' } })) : real(u, o));
      liveRoom = 'abcd1234'; liveMode = 'closed'; liveLabel(); pcLiveStart(); })()`;
    await evaluate(show);
    assert.ok(await waitFor("!document.getElementById('pcLive').hidden && /Автопроверка/.test(document.getElementById('pcLive').textContent)"), 'сводка появилась');
    await sleep(400);
    const inside = await evaluate("(() => { const c = document.querySelector('.task-side').getBoundingClientRect(); return [...document.querySelectorAll('.task-side .vsc-note, .task-timer button, #pcLive')].every((e) => { const r = e.getBoundingClientRect(); return r.bottom <= c.bottom + 1; }); })()");
    assert.deepEqual(await evaluate(overlaps(side)), [], 'после сводки ничего не налезает');
    assert.ok(inside, 'и не вылезает за край слайда');
    assert.ok(await waitFor("document.getElementById('liveReadyGo')"), 'в панели «Продолжить трансляцию»');
    assert.deepEqual(await evaluate(overlaps('#topbar button, #topbar .bar-count, #topbar .live-ready > span')), [], 'в нижней панели ничего не налезает');
    assert.equal(await evaluate("(() => { const s = document.querySelector('#liveReady span'); return s.scrollWidth <= s.clientWidth; })()"), true, '«Трансляция завершена» — целиком');
    assert.deepEqual(errors(), []);
    // 02.01: на уроке, где карточка задания занимает всё место, сводка сплющивалась вдвое
    await open('/js/14/#1');
    await evaluate("go(slides.findIndex((s) => s.type === 'practice'))");
    assert.ok(await waitFor("document.getElementById('pcLive')"));
    await evaluate(show);
    assert.ok(await waitFor("!document.getElementById('pcLive').hidden"));
    assert.ok(await evaluate("(() => { const e = document.getElementById('pcLive'); return e.clientHeight >= e.scrollHeight; })()"), 'сводка видна целиком');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 29.11 (Кирилл: «при скролле я могу смещать подсказки… сделай профессионально»): пока подсказка открыта, страница не прокручивается
// (колесо, клавиши), рамка стоит на элементе и после смены размера окна; закрыли — прокрутка вернулась
ui('подсказки: прокрутка не сдвигает рамку, рамка на элементе и после смены размера, после закрытия прокрутка работает', async () => {
  await open('/teacher/program');
  assert.ok(await waitFor("document.querySelector('#app main') && window.mlTour"), 'страница программы');
  await evaluate("window.ML_TOUR_OFF = false; window.mlTour.show()");
  assert.ok(await waitFor("document.querySelector('.tour-hole') && !document.querySelector('.tour.center')"), 'подсказка с рамкой у элемента');
  const gap = `(() => { const h = document.querySelector('.tour-hole').getBoundingClientRect(); const el = [...document.querySelectorAll('body *')].find((e) => { const r = e.getBoundingClientRect(); return Math.abs(r.top - 6 - h.top) < 1.5 && Math.abs(r.left - 6 - h.left) < 1.5 && Math.abs(r.width + 12 - h.width) < 1.5; }); return !!el; })()`;
  assert.equal(await evaluate(gap), true, 'рамка ровно вокруг элемента');
  const y0 = await evaluate('scrollY');
  await cdp('Input.dispatchMouseEvent', { type: 'mouseWheel', x: 400, y: 400, deltaX: 0, deltaY: 600 });
  await evaluate("window.dispatchEvent(new KeyboardEvent('keydown', { key: 'PageDown', bubbles: true }))");
  await sleep(300);
  assert.equal(await evaluate('scrollY'), y0, 'колесо и клавиши не прокручивают страницу');
  assert.equal(await evaluate(gap), true, 'рамка осталась на элементе');
  // 27.12: рамку замерили, пока страница ещё выезжает (на медленном компьютере), — после движения она встаёт на элемент
  await evaluate("(() => { const st = document.createElement('style'); st.textContent = '@keyframes uiSlide { from { transform: translateY(40px) } }'; document.head.append(st); document.querySelector('#app main').style.animation = 'uiSlide .6s linear'; setTimeout(() => dispatchEvent(new Event('resize')), 200); })()");
  await sleep(1100);
  assert.equal(await evaluate(gap), true, 'страница доехала, рамка на элементе');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 900, height: 700, deviceScaleFactor: 1, mobile: false });
  await sleep(400);
  assert.equal(await evaluate(gap), true, 'другой размер окна — рамка снова на элементе');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await evaluate("document.querySelector('.tour-skip').click()");
  assert.equal(await evaluate("getComputedStyle(document.documentElement).overflow"), 'visible', 'закрыли — прокрутка вернулась');
  assert.deepEqual(errors(), []);
});

// 29.11 (Кирилл: «Практика по git и github плохо сейчас продумана… через сайт, чтобы они могли попрактиковаться в использовании команд»)
ui('тренажёр Git: команды в терминале, шаги засчитываются, файлы и история видны; на телефоне без прокрутки вбок', async () => {
  const me = await call('POST', `/api/teacher/students/${seed.g.students[0].id}/report-link`, { renew: false }); // кабинет на этом устройстве — тренажёр пишет за учеником
  await open('/gitsim/?m=git/01', { teacher: false });
  // 02.01: на общем компьютере чужая пройденная работа следующему не достаётся, код урока остаётся в ссылках
  await evaluate(`localStorage.setItem('gitsim:git/01', JSON.stringify({ world: { user: 'a', cwd: '', home: {}, github: {}, n: 0, events: [] }, done: Array(10).fill(true), log: [], complete: true })); localStorage.setItem('mlp_me', ${JSON.stringify(me.token)}); localStorage.setItem('mlp_who', 'proverka-git')`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false });
  await open('/gitsim/?m=git/01&live=abcd', { teacher: false });
  assert.ok(await waitFor("/Сделано 0 из 10/.test(document.getElementById('mission').innerText)"), 'чужой прогресс не показан');
  assert.equal(await evaluate("[...document.querySelectorAll('.gs-tab')].every((a) => /live=abcd/.test(a.href))"), true, 'вкладки помнят урок');
  assert.ok(await waitFor("document.querySelector('#cmd') && document.querySelector('.gs-step.now')"), 'терминал и активный шаг');
  const type = async (c) => { await evaluate(`(() => { const i = document.getElementById('cmd'); i.value = ${JSON.stringify(c)}; document.getElementById('line').requestSubmit(); })()`); };
  await type('git status');
  assert.ok(await waitFor("/not a git repository/.test(document.getElementById('out').innerText)"), 'ошибка как у Git');
  for (const c of ['cd coffee-site', 'git init', 'git status', 'git add .']) await type(c);
  assert.ok(await waitFor("[...document.querySelectorAll('.gs-file .chip')].every((c) => c.textContent === 'готов к снимку')"), 'после add — «готов к снимку»');
  await type('git commit -m "Главная кофейни"');
  assert.ok(await waitFor("/Сделано 5 из 10/.test(document.getElementById('mission').innerText) && /Главная кофейни/.test(document.getElementById('history').innerText)"), 'пять шагов и снимок в истории');
  let rec = null;
  for (let k = 0; k < 20 && !(rec && rec.done >= 5); k++) { rec = (await call('GET', `/api/teacher/students/${seed.g.students[0].id}/report`)).gitsim.find((x) => x.mission === 'git/01'); await sleep(150); }
  assert.ok(rec && rec.done >= 5, 'результат записан за учеником: ' + JSON.stringify(rec));
  await tap('[data-hint]');
  assert.ok(await waitFor("/echo/.test(document.querySelector('.gs-step.now pre')?.innerText || '')"), 'подсказка — команда');
  await tap('[data-edit="index.html"]');
  await evaluate("document.getElementById('editText').value += '\\n<p>Меню</p>'; document.getElementById('editForm').requestSubmit()");
  assert.ok(await waitFor("[...document.querySelectorAll('.gs-file')].some((f) => /index.html/.test(f.innerText) && /изменён/.test(f.innerText))"), 'правка в «редакторе» — файл изменён');
  // 02.01: активный шаг, подсказка и итог видны в списке без ручной прокрутки; карточки справа не сжаты
  const seen = (sel) => evaluate(`(() => { const a = document.getElementById('mission').getBoundingClientRect(), b = document.querySelector('${sel}').getBoundingClientRect(); return b.top >= a.top && b.bottom <= a.bottom; })()`);
  for (const c of ['git diff', 'git commit -am "Меню"']) await type(c);
  assert.ok(await waitFor("/Сделано 8 из 10/.test(document.getElementById('mission').innerText)")); assert.equal(await seen('.gs-step.now'), true, 'активный шаг виден');
  for (const c of ['git log --oneline', 'echo "ой" > index.html', 'git restore index.html']) await type(c);
  assert.ok(await waitFor("document.querySelector('.gs-done')")); assert.equal(await seen('.gs-done'), true, 'итог виден');
  assert.equal(await evaluate("document.querySelectorAll('.gs-tab-ok').length"), 1, 'галочка появилась сразу');
  assert.equal(await evaluate("[...document.querySelectorAll('.gs-side .gs-card')].every((c) => c.scrollHeight <= c.clientHeight)"), true, 'содержимое карточек внутри карточек');
  // 02.01: имя на экране; в соседней вкладке вошёл другой: эта открывается за него, а не пишет ему чужие шаги
  assert.ok(await waitFor(`document.getElementById('who').textContent === ${JSON.stringify(seed.g.students[0].fullName || seed.g.students[0].name)}`), 'чья работа, видно: ' + await evaluate("document.getElementById('who').textContent"));
  await evaluate("window.__old = 1; localStorage.setItem('mlp_who', 'drugoy'); dispatchEvent(new StorageEvent('storage', { key: 'mlp_me', newValue: 'x' }))");
  assert.ok(await waitFor("!window.__old && /Сделано 0 из 10/.test(document.getElementById('mission')?.innerText || '')"), 'страница открылась заново, чужих шагов нет');
  // на телефоне: всё в столбик, без прокрутки вбок
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open('/gitsim/?m=git/02', { teacher: false });
    assert.ok(await waitFor("document.querySelector('#cmd')"));
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'без прокрутки вбок');
  } finally { await cdp('Emulation.clearDeviceMetricsOverride'); }
  await evaluate("localStorage.removeItem('mlp_who')");
  assert.deepEqual(errors(), []);
});

// 29.11 (Кирилл: «"как думаете" стоит сразу несколько окон… активной должна быть одна, а учитель поочерёдно каждую спрашивал»)
ui('презентация: «Как думаете» — активна одна карточка, пробел открывает её, активной становится следующая', async () => {
  await open('/js/04/');
  const n = await evaluate("slides.findIndex((s) => s.type === 'guess') + 1");
  assert.ok(n > 0, 'в уроке есть «Как думаете»');
  await open('/js/04/#' + n);
  assert.ok(await waitFor("document.querySelectorAll('.guess-card.gc-act').length === 1 && document.querySelectorAll('.guess-card').length > 1"), 'одна активная');
  const total = await evaluate("document.querySelectorAll('.guess-card').length");
  assert.equal(await evaluate("document.querySelectorAll('.guess-card.gc-wait').length"), total - 1, 'остальные ждут');
  assert.equal(await evaluate("[...document.querySelectorAll('.guess-card')].indexOf(document.querySelector('.gc-act'))"), 0, 'активна первая');
  assert.equal(await evaluate("document.getElementById('cursorToggle').checkVisibility()"), false, 'у преподавателя кнопки «курсор» нет: она для учеников');
  const box = "JSON.stringify([...document.querySelectorAll('.guess-card')].map((c) => { const r = c.getBoundingClientRect(); return [Math.round(r.x), Math.round(r.y), Math.round(r.width), Math.round(r.height)]; }))";
  const before = await evaluate(box);
  await evaluate("window.dispatchEvent(new KeyboardEvent('keydown', { key: ' ', bubbles: true }))");
  assert.ok(await waitFor("document.querySelectorAll('.guess-card')[0].classList.contains('open') && document.querySelectorAll('.guess-card')[1].classList.contains('gc-act')"), 'пробел: первая открыта, активна вторая');
  assert.equal(await evaluate(box), before, 'при открытии ничего не сдвинулось');
  await evaluate("window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }))");
  assert.ok(await waitFor("!document.querySelectorAll('.guess-card')[0].classList.contains('open') && document.querySelectorAll('.guess-card')[0].classList.contains('gc-act')"), '↑ закрыл её снова');
  assert.deepEqual(errors(), []);
});

// 30.11 (SPEC.md §7.28): батлы и в кабинете ученика на сайте — до выхода приложения в магазины это единственный путь
ui('батлы в кабинете ученика: список одноклассников, «Вызвать» — игра в окне тренажёра, после 5 ответов итог', async () => {
  const st = seed.g.students[0], link = await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: false });
  await open(link.path + '#/train/battles', { teacher: false });
  assert.ok(await waitFor("document.querySelector('.tr-battle [data-challenge]')"), 'в списке одноклассник с кнопкой «Вызвать»');
  assert.match(await evaluate("document.querySelector('.tr-battle li span').textContent"), /^[А-ЯЁ][а-яё]+ [А-ЯЁ]\.$/, 'имя и первая буква фамилии');
  await evaluate("document.querySelector('.tr-battle [data-challenge]').click()");
  assert.ok(await waitFor("/^\\/me\\/train\\/battle\\//.test(location.pathname) && document.querySelector('.tr-card .tr-body') && /Батл:/.test(document.querySelector('.tr-mode')?.textContent || '')"), 'игра: упражнение и строка «Батл: … вопрос 1 из 5»');
  const id = await evaluate("location.pathname.split('/').pop()");
  // ответы через сервер (виды упражнений разные), потом страница: итог
  let q = await call('POST', `/api/me/${link.token}/battles/${id}/play`, {});
  while (q.question) q = await call('POST', `/api/me/${link.token}/battles/${id}/answer`, { item: q.question.item.id, answer: 'не знаю' });
  await evaluate('location.reload()');
  assert.ok(await waitFor("/Ваша игра сыграна/.test(document.querySelector('.tr-end')?.textContent || '')"), 'итог: игра сыграна, ждём соперника');
  assert.deepEqual(errors(), []);
  await open(link.path + '#/train/battle/netTakogoBatla', { teacher: false });
  assert.ok(await waitFor("/не найден/.test(document.querySelector('.tr-wait')?.textContent || '') && !!document.querySelector('a.action[href$=\"train/battles\"]')"), 'батл не открылся: причина и «К батлам» (02.01)');
});

// 02.12 (Кирилл по снимку «Групп»: «Почему начать урок одна кнопка фиолетовая? Почему у 15 группы сегодня тест? Сегодня у 17 группы
// тест вообще-то. И нужен код ученика для меня… Пусть код будет 000000»; docs/UX.md §5з45):
// 1) строка про тест урока стоит у той группы, чьи ученики его проходили, а не у первой по списку с тем же уроком позади;
// 2) у группы с парой сегодня подписано время: яркая кнопка больше не загадка; 3) в меню профиля «Тестовый ученик»
ui('«Группы»: тест урока у группы, чьи ученики его проходили; у пары сегодня подписано время; в меню профиля «Тестовый ученик»', async () => {
  const a = await call('POST', '/api/teacher/groups', { title: 'UI строка теста А', students: 'Жумабеков Айбек', position: 'js/15' });
  const b = await call('POST', '/api/teacher/groups', { title: 'UI строка теста Б', students: 'Сыдыкова Айдана', position: 'js/15' });
  const { hhmm, TZ } = await import('../../server/services/attendance.js');
  const t = hhmm(Date.now() + 2 * 3600_000);
  await call('PUT', `/api/teacher/groups/${b.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t })) });
  await call('POST', '/api/lesson/start', { lessonId: 'js/14', fullName: 'Сыдыкова Айдана' });
  await open('/teacher/groups');
  await evaluate('location.reload()'); // страница могла остаться от прошлого теста на том же адресе: группы созданы после её загрузки
  assert.ok(await waitFor(`document.querySelector('.grow-link[href$="/groups/${b.id}"]')`), 'строки групп');
  const row = (id) => `document.querySelector('.grow-link[href$="/groups/${id}"]').closest('.grow')`;
  assert.match(await evaluate(`${row(b.id)}.querySelector('.gtest')?.innerText || ''`), /^Сегодня проходили тест урока · .+: прошли 1/, 'тест у группы, чья ученица его проходит');
  assert.equal(await evaluate(`!!${row(a.id)}.querySelector('.gtest')`), false, 'у группы с тем же уроком позади, но без попыток, строки теста нет');
  const day = (ms) => new Date(ms).toLocaleDateString('ru-RU', { timeZone: TZ() }); // день по времени сайта (Бишкек), а не по часам машины
  if (day(Date.now() + 2 * 3600_000) === day(Date.now())) { // пара сегодня (не перевалила за полночь): на GitHub часы по Гринвичу, и в 22:18 по Бишкеку проверка ждала «сегодня в 00:18»
    assert.equal(await evaluate(`${row(b.id)}.querySelector('.gat')?.textContent`), 'сегодня в ' + t, 'у группы с парой сегодня подписано время');
    assert.equal(await evaluate(`!!${row(a.id)}.querySelector('.gat')`), false, 'у группы без пары сегодня подписи нет');
  }
  assert.equal(await evaluate("[...document.querySelectorAll('.grow')].filter((r) => r.querySelector('.acts .btn.main')).every((r) => r.querySelector('.gat, .glive'))"), true, 'у каждой яркой кнопки рядом причина: время пары или «идёт урок»');
  assert.equal(await evaluate("document.querySelector('.shell-menu [data-test-student]')?.textContent"), 'Тестовый ученик', 'пункт в меню профиля');
  await call('PUT', `/api/teacher/groups/${b.id}/schedule`, { schedule: [] }); // расписание убрать: соседним тестам не нужна лишняя пара сегодня
  assert.deepEqual(errors(), []);
});

// 02.12 (Кирилл: «Нужно так же что бы нельзя было безостановочно менять тему. Пусть лимит будет раз в 2 секунды хотя бы»;
// docs/UX.md §5з44): та же пауза в кабинете сотрудников. Кабинет ученика и презентация: в их тестах ниже и выше
ui('смена темы с паузой: в кабинете сотрудников второе нажатие сразу не срабатывает', async () => {
  await open('/teacher/');
  assert.ok(await waitFor("document.querySelector('[data-theme-toggle]')"), 'переключатель темы в меню');
  const was = await evaluate('document.documentElement.className');
  const dark = await evaluate('document.documentElement.classList.contains("dark")');
  await evaluate("document.querySelector('[data-theme-toggle]').click(); document.querySelector('[data-theme-toggle]').click()");
  assert.deepEqual(await evaluate('[document.documentElement.classList.contains("dark"), document.documentElement.classList.contains("theme-wait"), document.querySelector("[data-theme-toggle]").getAttribute("aria-checked")]'), [!dark, true, String(!dark)], 'из двух нажатий подряд сработало одно');
  await evaluate('document.documentElement.className = ' + JSON.stringify(was)); // тему вернуть: следующие тесты идут в прежней
  await evaluate('localStorage.removeItem("ml_theme")');
  assert.deepEqual(errors(), []);
});

// 02.12 (Кирилл: «чтобы у учеников в LMS была возможность соревноваться… уже сегодня… чтобы у них это работало как нужно»;
// docs/UX.md §5з43, сценарий в docs/SCENARIOS.md): батлы были спрятаны под упражнением, вызов видел только колокольчик, рейтинг
// недели показывался после всех упражнений дня. Теперь: строка «Батлы» первой в тренажёре; у вызванного метка в меню и строка,
// которая ведёт сразу в игру; на экране батлов счёт за 7 дней и рейтинг недели
// С 02.12 вечером «Батлы» отдельный пункт меню (docs/UX.md §5з46): строка в тренажёре осталась только для вызова
ui('соревнование: «Батлы» отдельным пунктом меню; вызванный видит метку в меню и строку «… вызывает на батл»; на экране батлов счёт и рейтинг недели', async () => {
  const [a, b] = seed.g.students;
  const la = await call('POST', `/api/teacher/students/${a.id}/report-link`, { renew: false }), lb = await call('POST', `/api/teacher/students/${b.id}/report-link`, { renew: false });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); // меню компьютера: окно задаём сами
  await open(la.path + '#/train', { teacher: false });
  assert.ok(await waitFor("document.querySelector('.tr-card') && document.querySelector('.me-nav a[href=\"/me/train/battles\"]')"), 'тренажёр и пункт «Батлы» в меню');
  assert.deepEqual(await evaluate(`(() => { const a = document.querySelector('.me-nav a[href="/me/train/battles"]'); return [a.textContent.trim(), getComputedStyle(a).display !== 'none', !!document.querySelector('.tr-duel')]; })()`),
    ['Батлы', true, false], '«Батлы» отдельным пунктом меню на виду; пока не вызвали, строки вызова в тренажёре нет');
  // вызов: если прошлый тест уже вызвал этого ученика, берём тот батл (пара играет не чаще раза в день)
  let inc = await call('GET', `/api/me/${lb.token}/battles/incoming`);
  if (!inc.length) { await call('POST', `/api/me/${la.token}/battles`, { opponent: b.id }); inc = await call('GET', `/api/me/${lb.token}/battles/incoming`); }
  const id = inc[0].id;
  const badge = `document.querySelector('.me-nav a[href="/me/train/battles"] .me-badge')?.textContent || ''`;
  await open(lb.path, { teacher: false });
  assert.ok(await waitFor(badge + " === '1'"), 'у вызванного на «Батлах» в меню метка «1»: вызов видно с любой страницы кабинета');
  await evaluate("location.hash = '#/train'");
  assert.ok(await waitFor("document.querySelector('.tr-duel.on')"), 'строка вызова в тренажёре');
  assert.deepEqual(await evaluate(`(() => { const r = document.querySelector('.tr-duel.on'), sp = r.querySelector('span'); return [/ вызывает на батл$/.test(r.querySelector('b').textContent), r.getAttribute('href'), getComputedStyle(r).color, getComputedStyle(sp).color, sp.scrollWidth <= sp.clientWidth]; })()`),
    [true, '/me/train/battle/' + id, 'rgb(255, 255, 255)', 'rgb(255, 255, 255)', true], 'кто вызвал; строка ведёт сразу в игру; текст на фирменной заливке белый и помещается');
  await evaluate("document.querySelector('.tr-duel.on').click()");
  assert.ok(await waitFor("/Батл:/.test(document.querySelector('.tr-mode')?.textContent || '')"), 'игра открылась одним нажатием');
  assert.equal(await evaluate(badge), '', 'вызов открыт: метки в меню больше нет');
  // оба доигрывают через сервер (виды упражнений разные); на экране батлов итог, счёт за 7 дней и рейтинг недели
  for (const l of [la, lb]) { let q = await call('POST', `/api/me/${l.token}/battles/${id}/play`, {}); while (q.question) q = await call('POST', `/api/me/${l.token}/battles/${id}/answer`, { item: q.question.item.id, answer: 'не знаю' }); }
  await evaluate("location.hash = '#/train/battles'");
  assert.ok(await waitFor("document.querySelector('#trWeek')"), 'в «Итогах» счёт за 7 дней');
  assert.match(await evaluate("document.querySelector('#trWeek').textContent"), /^За 7 дней: сыграно 1, побед [01]\.$/);
  assert.match(await evaluate("document.querySelector('.me-page').innerText"), /(победа 0:0|в этот раз 0:0 у соперника), по времени|ничья 0:0/, 'верных поровну: сказано, что решило время');
  assert.equal(await evaluate("document.querySelector('.rt-tease b')?.textContent"), 'Рейтинг группы', 'на экране батлов строка рейтинга ведёт на его страницу');
  await evaluate("document.querySelector('.rt-tease').click()");
  // 24.12: в группе двое, рейтинг не появится никогда; раньше подсказка обещала «появится, когда наберут четверо»
  assert.ok(await waitFor("document.querySelectorAll('.rt-ways li').length === 8"), 'страница «Рейтинг»: восемь способов получить очки');
  assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты страницы «Рейтинг» из шкалы');
  assert.match(await evaluate("document.querySelector('.rt-top').textContent"), /хотя бы трое из группы|Наберите первые очки/, 'в группе двое: места нет, и сказано почему');
  assert.deepEqual(errors(), []);
});

// «Печать кода»: набрать текст не быстрее 900 знаков в минуту (быстрее сервер считает вставкой) и без пауз дольше 10 секунд (в счёт не идут)
async function typeSlowly(body, typeIn) {
  for (let k = 1; k <= 8; k++) { await sleep(Math.ceil((body.length / 900 * 60000 + 1500) / 8)); await typeIn(body.slice(0, Math.floor(body.length * k / 8))); }
}
// 02.12 (Кирилл: «надо добавить: батлы и тренажер печати»; docs/UX.md §5з46): «Печать кода» в кабинете ученика на сайте.
// Сервер был с 30.11 (server/services/speed.js), экрана на сайте не было
ui('печать кода в кабинете ученика: пункт меню, урок кода, печать по коду, после набора итог и рекорд; на телефоне переключатель из трёх частей', async () => {
  const st = seed.g.students[0], link = await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: false });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await open(link.path + '#/train/typing', { teacher: false });
  assert.ok(await waitFor("document.querySelector('#tyIn') && document.querySelector('#tyCode .cur')"), 'код и поле набора');
  // 03.12 (Кирилл: «/#/ из адреса зачем?» → «убирай»): старая ссылка с «#/» открывает тот же раздел, адрес становится обычным
  assert.deepEqual(await evaluate('[location.pathname, location.hash, new URLSearchParams(location.search).has("k")]'), ['/me/train/typing', '', true], 'старая ссылка с #/: раздел в пути, ключ ?k= на месте');
  await evaluate('location.reload()');
  assert.ok(await waitFor("location.pathname === '/me/train/typing' && document.querySelector('#tyIn')"), 'перезагрузка по чистому адресу: тот же раздел');
  assert.deepEqual(await evaluate(`[document.querySelector('.me-nav a[aria-current]').textContent.trim(), getComputedStyle(document.getElementById('app')).backgroundImage, document.querySelectorAll('.ty-stat b')[2].textContent, /^Код из урока \\S.* · \\S/.test(document.querySelector('.ty-from').textContent)]`).then((x) => x.with(1, /linear-gradient/.test(x[1]))),
    ['Печать кода', true, '—', true], 'пункт меню отмечен, небо как на главной, рекорда ещё нет, видно, из какого урока код');
  // код без отступов и значков конца строки: так его набирают и так сравнивает сервер
  const body = await evaluate(`document.querySelector('#tyCode').innerText.replace(/↵/g, '').split('\\n').map((l) => l.trim()).join('\\n')`);
  const typeIn = (text) => evaluate(`(() => { const i = document.querySelector('#tyIn'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(i, ${JSON.stringify(text)}); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await typeIn(body.slice(0, 5) + '¤');
  assert.deepEqual(await evaluate(`['ok', 'bad', 'cur'].map((c) => document.querySelectorAll('#tyCode span.' + c).length)`), [5, 1, 1], 'верные знаки, ошибка и текущий знак подсвечены');
  assert.equal(await evaluate("document.querySelector('#tyAcc').textContent"), '83%', 'точность видна во время набора: 5 верных из 6 нажатий');
  // 02.12, Кирилл: «если один раз неправильно, чтобы дальше ученика не пропускало»: неверный знак в поле не остаётся, текущий знак красный
  assert.equal(await evaluate("document.querySelector('#tyIn').value.length"), 5, 'неверный знак дальше не пропускает');
  assert.equal(await evaluate("document.querySelector('#tyCode .cur').classList.contains('bad')"), true, 'текущий знак красный, пока не нажат верный');
  await typeIn(body.slice(0, 6));
  assert.deepEqual(await evaluate(`['ok', 'bad'].map((c) => document.querySelectorAll('#tyCode span.' + c).length)`), [6, 0], 'верный знак снимает красный и двигает набор');
  // 02.01: вставка отброшена, и сказано почему; русская раскладка названа и ошибкой не считается; набор после этого засчитан
  await evaluate("document.querySelector('#tyIn').dispatchEvent(new ClipboardEvent('paste', { bubbles: true, cancelable: true }))");
  assert.match(await evaluate("document.querySelector('#tyHint').textContent"), /Вставлять нельзя/);
  const at = [...body].findIndex((c, i) => i >= 6 && /[a-z]/.test(c)), acc = () => evaluate("document.querySelector('#tyAcc').textContent");
  await typeIn(body.slice(0, at)); const was = await acc(); await typeIn(body.slice(0, at) + 'щ');
  assert.match(await evaluate("document.querySelector('#tyHint').textContent"), /Русская раскладка/); assert.equal(await acc(), was);
  await typeSlowly(body, typeIn);
  assert.ok(await waitFor("document.querySelector('.ty-end .ty-stat b')"), 'после последнего знака итог приходит сам');
  assert.match(await evaluate("document.querySelector('.ty-end').innerText.replace(/\\s+/g, ' ').trim()"), /^\d+ знак(а|ов)? в минуту (9\d|100)% точность \d+ ваш рекорд Новый рекорд Это ваш первый результат\. Ещё код$/, 'итог: скорость знаками в минуту, точность, рекорд');
  assert.equal(await evaluate("document.activeElement.hasAttribute('data-ty-next')"), false, 'Enter по привычке после последней строки итог не закрывает (02.01)');
  assert.ok(await waitFor("document.activeElement.hasAttribute('data-ty-next')"), 'через секунду Enter даёт следующий код');
  await evaluate("document.querySelector('[data-ty-next]').click()");
  assert.ok(await waitFor("document.querySelector('#tyIn') && /^\\d+$/.test(document.querySelectorAll('.ty-stat b')[2].textContent)"), 'следующий код; рекорд стоит в строке над ним');
  // телефон: «Печать» третьей частью переключателя под «Практикой»
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  assert.deepEqual(await evaluate(`[[...document.querySelectorAll('.me-switch a')].map((a) => a.textContent.trim() + (a.hasAttribute('aria-current') ? '*' : '')), document.documentElement.scrollWidth <= document.documentElement.clientWidth]`), [['Тренажёр', 'Батлы', 'Печать*'], true], 'переключатель из трёх частей, без прокрутки вбок');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  assert.deepEqual(errors(), []);
});

// 26.12 (STATUS «Известные проблемы» 25.12): связь пропала в момент отправки итога «Печати кода» — набранное не пропадает:
// «Набор закончен», итог уйдёт сам; связь вернулась — «Отправить сейчас» (или само) даёт тот же итог, набирать заново не надо
ui('печать кода: обрыв связи при отправке итога, итог уходит после возврата связи', async () => {
  const st = seed.g.students[1], link = await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: false });
  await open(link.path + '#/train/typing', { teacher: false });
  assert.ok(await waitFor("document.querySelector('#tyIn') && document.querySelector('#tyCode .cur')"), 'код и поле набора');
  const body = await evaluate(`document.querySelector('#tyCode').innerText.replace(/↵/g, '').split('\\n').map((l) => l.trim()).join('\\n')`);
  const typeIn = (text) => evaluate(`(() => { const i = document.querySelector('#tyIn'); Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(i, ${JSON.stringify(text)}); i.dispatchEvent(new Event('input', { bubbles: true })); })()`);
  await typeSlowly(body.slice(0, -1), typeIn);
  await cdp('Network.enable');
  await cdp('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  try {
    await typeIn(body);
    assert.ok(await waitFor("/Связь пропала/.test(document.querySelector('.ty-end')?.innerText || '')"), 'набор закончен, итог ждёт связи');
    assert.ok(await evaluate("!!document.querySelector('[data-ty-send]') && !document.querySelector('#tyIn')"), 'кнопка «Отправить сейчас», пустого поля нет');
  } finally { await cdp('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 }); }
  await evaluate("document.querySelector('[data-ty-send]')?.click()");
  assert.ok(await waitFor("document.querySelector('.ty-end .ty-stat b') && /Новый рекорд|Засчитано|Не засчитано/.test(document.querySelector('.ty-end').innerText)"), 'итог пришёл после возврата связи');
});

// 30.11 (Кирилл: «батлы… по тестам, кто больше ответит и ответит правильно»; SPEC.md §7.28): батл группы на уроке
ui('батл группы: у ученика окно с вопросом, ответ касанием, «Ответ принят»; верный вариант только после «Показать ответ»; закрыли — окна нет', async () => {
  await call('POST', `/api/live/${seed.code}/go`, { state: { slide: 0 } });
  const push = (cb) => call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now() + 1000, mode: 'live', slide: 0, st: {}, cb } });
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  if (await waitFor("document.querySelector('#attMail')", 2500)) await bindByPin(seed.code, seed.pin);
  assert.ok(await waitFor("document.querySelector('.att-chip.on') && document.body.classList.contains('live-follow')"), 'ученик на уроке');
  const v = await call('POST', `/api/live/${seed.code}/battle`, { action: 'start' });
  assert.equal(v.phase, 'ask', JSON.stringify(v));
  await push({ id: v.id, phase: 'ask', n: 1 });
  assert.ok(await waitFor("!document.getElementById('cbOverlay').hidden && document.querySelectorAll('.cb-opt').length >= 2"), 'окно батла с вариантами');
  assert.equal(await evaluate("document.querySelectorAll('.cb-opt.right').length"), 0, 'верного варианта до «Показать ответ» нет');
  await evaluate("document.querySelector('.cb-opt').click()");
  if (v.item.type === 'multi') await evaluate("document.querySelector('[data-cb=\"send\"]').click()");
  assert.ok(await waitFor("/Ответ принят/.test(document.getElementById('cbNote').textContent)"), 'ответ принят');
  const r = await call('POST', `/api/live/${seed.code}/battle`, { action: 'next' });
  assert.equal(r.answered, 1, 'ответ дошёл до сервера');
  await push({ id: v.id, phase: 'reveal', n: 1 });
  assert.ok(await waitFor("document.querySelectorAll('.cb-opt.right').length >= 1 && /^(Верно!|Не совсем) ·/.test(document.getElementById('cbInfo').textContent)"), 'показан верный вариант и итог ответа');
  await call('POST', `/api/live/${seed.code}/battle`, { action: 'stop' });
  await push(null);
  assert.ok(await waitFor("document.getElementById('cbOverlay').hidden"), 'батл закрыт — окна нет');
  // 27.12: учитель переоткрыл урок посреди батла (другой ноутбук) — батл продолжается у него и у учеников
  const v2 = await call('POST', `/api/live/${seed.code}/battle`, { action: 'start' });
  await push({ id: v2.id, phase: 'ask', n: 1 });
  await open(`/js/14/?live=${seed.code}`);
  assert.ok(await waitFor("!document.getElementById('cbOverlay').hidden && document.querySelector('[data-cb=next]')"), 'окно батла у учителя с его кнопками');
  await sleep(500);
  assert.equal((await call('GET', `/api/live/${seed.code}`)).state.cb?.id, v2.id, 'у учеников батл не закрылся');
  await evaluate("document.querySelector('[data-cb=stop]').click()");
  assert.ok(await waitFor("document.getElementById('cbOverlay').hidden"), '«Закрыть» работает');
  assert.deepEqual(errors(), []);
});

// 27.12: ученик обновил страницу посреди соревнования: вопрос и его ответ на месте, второй раз ответить нельзя, дальше идёт со всеми
ui('соревнование: ученик обновил страницу после ответа — ответ засчитан один раз, следующий вопрос приходит', async () => {
  const L = `/api/live/${seed.code}`;
  await call('POST', L + '/go', { state: { slide: 0 } });
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  if (await waitFor("document.querySelector('#attMail')", 2500)) await bindByPin(seed.code, seed.pin);
  assert.ok(await waitFor("document.querySelector('.att-chip.on')"), 'ученик на уроке');
  let v = await call('POST', L + '/battle', { action: 'start' });
  const tell = () => call('PUT', L, { state: { seq: Date.now() + 1000, mode: 'live', slide: 0, st: {}, cb: { id: v.id, phase: v.phase, n: v.n } } });
  assert.equal(v.phase, 'ask', JSON.stringify(v));
  await tell();
  const shown = "!document.getElementById('cbOverlay').hidden && document.querySelectorAll('.cb-opt').length >= 2";
  assert.ok(await waitFor(shown), 'вопрос у ученика');
  await evaluate("document.querySelector('.cb-opt').click()");
  if (v.item.type === 'multi') await evaluate("document.querySelector('[data-cb=\"send\"]').click()");
  assert.ok(await waitFor("/Ответ принят/.test(document.getElementById('cbOverlay').innerText)"), 'ответ принят');
  await cdp('Page.reload');
  assert.ok(await waitFor(shown + " && /Ответ принят/.test(document.getElementById('cbOverlay').innerText)", 10000), 'после F5 тот же вопрос и «Ответ принят»: ' + await evaluate("document.getElementById('cbOverlay')?.innerText"));
  const was = v.n;
  v = await call('POST', L + '/battle', { action: 'next', n: v.n, phase: v.phase }); // «Показать ответ»
  assert.equal(v.answered, 1, 'ответ засчитан один раз');
  await tell();
  v = await call('POST', L + '/battle', { action: 'next', n: v.n, phase: v.phase }); // следующий вопрос
  await tell();
  assert.equal(v.n, was + 1);
  assert.ok(await waitFor(shown + " && !/Ответ принят/.test(document.getElementById('cbOverlay').innerText)", 10000), 'следующий вопрос, на него ещё не отвечал');
  await call('POST', L + '/battle', { action: 'stop' });
  await call('PUT', L, { state: { seq: Date.now() + 1000, mode: 'live', slide: 0, st: {} } });
  assert.ok(await waitFor("document.getElementById('cbOverlay').hidden"), 'закончили — окна нет');
  assert.deepEqual(errors(), []);
});

// 29.11 (Кирилл: «чтобы у учеников во время трансляции был мой курсор… могли включить и выключить, как тему»; «конкретно, что отошёл»)
ui('ученик на трансляции: курсор преподавателя включается и выключается; «Отойти» — экран с таймером и «Я здесь»', async () => {
  await call('POST', `/api/live/${seed.code}/go`, { state: { slide: 0 } }); // занятие идёт (долгий прогон: пульт мог «замолчать»)
  await open(`/js/14/?live=${seed.code}`, { teacher: false });
  if (await waitFor("document.querySelector('#attMail')", 2500)) await bindByPin(seed.code, seed.pin);
  assert.ok(await waitFor("document.querySelector('.att-chip.on') && document.body.classList.contains('live-follow')"), 'ученик следует за преподавателем');
  assert.ok(await evaluate("document.getElementById('cursorToggle').checkVisibility() && document.getElementById('cursorToggle').getAttribute('aria-pressed') === 'true'"), 'кнопка рядом с темой, курсор включён');
  await evaluate('cursorShow({ x: 0.5, y: 0.5, s: current })');
  assert.ok(await waitFor("document.querySelector('#tCursor.on')"), 'курсор преподавателя на слайде');
  await evaluate("document.getElementById('cursorToggle').click()"); // «таблетка» сверху видна при движении мыши — нажимаем без координат
  assert.ok(await waitFor("document.getElementById('cursorToggle').getAttribute('aria-pressed') === 'false' && !document.querySelector('#tCursor.on')"), 'выключил — курсора нет');
  await evaluate('cursorShow({ x: 0.3, y: 0.3, s: current })');
  assert.equal(await evaluate("!!document.querySelector('#tCursor.on')"), false, 'и новые движения не показываются');
  await evaluate("document.getElementById('cursorToggle').click()");
  assert.equal(await evaluate("localStorage.getItem('ml-cursor')"), 'on');
  // 29.11 (Кирилл: «курсор не видно»): без Ably (локально) точка преподавателя идёт через сервер, ученик её показывает
  assert.ok(await waitFor('noAbly'), 'Ably не настроен — курсор через сервер');
  await call('POST', `/api/live/${seed.code}/cursor`, { x: 0.4, y: 0.4, s: await evaluate('current') });
  assert.ok(await waitFor("document.querySelector('#tCursor.on')"), 'точка преподавателя через сервер — курсор у ученика');
  // «Перерыв»: экран «Перерыв» со временем; «Я здесь» — снова на уроке
  await tap('.att-chip [data-a="away"]');
  assert.ok(await waitFor("/Перерыв/.test(document.querySelector('.att-away')?.innerText || '') && /^0:0\\d$/.test(document.querySelector('.att-away-t').textContent)"), 'экран «Перерыв» со временем');
  await tap('#attHere');
  assert.ok(await waitFor("!document.querySelector('.att-away')"), '«Я здесь» — экран убран');
  assert.deepEqual(errors(), []);
  // после урока в кабинете: «Повторить, что прошло без вас» — перерыв 5 минут, за это время преподаватель показал слайд 3; открыл — дело ушло
  const { getDb } = await import('../../server/db.js');
  const db = await getDb(), st = seed.g.students[0];
  const m = await db.get('SELECT id FROM class_meetings WHERE room_code = ? ORDER BY started_at DESC LIMIT 1', [seed.code]);
  const t = Date.now() - 3 * 3600_000;
  await db.run('INSERT INTO away_log (meeting_id, name_key, student_id, started_at, ended_at) VALUES (?, ?, ?, ?, ?)', [m.id, st.key, st.id, t, t + 5 * 60_000]);
  await db.run('INSERT INTO slide_log (meeting_id, at, slide, step) VALUES (?, ?, ?, 0)', [m.id, t + 60_000, 2]);
  const link = await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: false });
  await open(link.path + '#/tasks', { teacher: false });
  assert.ok(await waitFor("/Повторить, что прошло без вас[\\s\\S]*перерыв 5 мин/.test(document.body.innerText) && document.querySelector('[data-missed]')"), 'дело «Повторить» в кабинете');
  assert.match(await evaluate("document.querySelector('[data-missed]').getAttribute('href')"), /\/js\/14\/\?live=\w+#3$/, 'открывает урок со слайда 3');
  await evaluate("(() => { const a = document.querySelector('[data-missed]'); a.addEventListener('click', (e) => e.preventDefault()); a.click(); })()"); // нажали «Повторить» (переход не нужен)
  await open('/', { teacher: false }); // ученик ушёл на урок и вернулся: кабинет открывается заново
  await open(link.path + '#/tasks', { teacher: false });
  assert.ok(await waitFor("document.querySelector('.me-page')", 6000));
  assert.equal(await evaluate("!!document.querySelector('[data-missed]')"), false, 'открыл — дело ушло');
});

// 17.11 (Кирилл, урок 22 «Один номерок — два исхода»): прошли «кофе есть» до конца, переключили на «молока нет» —
// а там сразу последний шаг, история уже рассказана. Другой вариант — с первого шага (так же лента «по очереди / Promise.all»).
test('презентация: переключили вариант на слайде с шагами — снова шаг 1', { skip: !CHROME && 'нет Chrome' }, async () => {
  const stepLabel = "([...document.querySelectorAll('.pane-heading span')].map((x) => x.textContent).find((t) => /^шаг/i.test(t)) || '').toUpperCase()";
  for (const [hash, last] of [['ticket', 3], ['all', 4]]) {
    await open(`/js/22/#${hash}`);
    assert.ok(await waitFor(`(${stepLabel}) === 'ШАГ 1 / ${last}'`), hash + ': открылся на шаге 1');
    for (let k = 1; k < last; k++) await tap('[data-action="next-step"]');
    assert.ok(await waitFor(`(${stepLabel}) === 'ШАГ ${last} / ${last}'`), hash + ': дошли до последнего шага');
    await tap('[data-action="conv"][data-value="1"]');
    assert.ok(await waitFor(`document.querySelector('[data-action="conv"][data-value="1"]').classList.contains('on')`), hash + ': второй вариант выбран');
    assert.equal(await evaluate(stepLabel), `ШАГ 1 / ${last}`, hash + ': другой вариант начинается с шага 1');
    await tap('[data-action="next-step"]');
    await tap('[data-action="conv"][data-value="1"]');
    assert.equal(await evaluate(stepLabel), `ШАГ 2 / ${last}`, hash + ': нажали уже выбранный вариант — шаг не сбрасывается');
  }
  assert.deepEqual(errors(), []);
});

// 17.11: стиль «таблетка» (look: 'pill') Кириллу не подошёл — урок 22 вернули в прежний вид. Урок без look — без класса look-*,
// надпись над заголовком прежняя («05 / КАК ДУМАЕТЕ»)
ui('урок без look — прежний стиль (урок 22 после отката «таблетки»)', async () => {
  await open('/js/22/#5');
  assert.ok(await waitFor("document.querySelector('.intro .tag')"), 'слайд урока 22');
  assert.equal(await evaluate("[...document.body.classList].some((c) => c.startsWith('look-'))"), false, 'нет класса стиля');
  assert.equal(await evaluate("document.querySelector('.intro .tag').textContent"), '05 / КАК ДУМАЕТЕ');
  assert.deepEqual(errors(), []);
});

// 17.11 (Кирилл, снимок «Что внутри обещания?»: «код тяжело читать»): в карточках «Как думаете» с «почему» код был 20 px
// (в масштабе слайда 1920) — место съедали поля и промежутки. Теперь код не мельче 23 px, а «почему» после открытия не обрезано.
ui('«Как думаете»: код в карточках читается (не мельче 23 px), «почему» не обрезано', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  // слайд 10 — четыре карточки (код короткий), 14 — две во всю ширину (код по 4 строки — в четыре карточки не влезал крупно)
  for (const [n, cards, min] of [[10, 4, 23], [14, 2, 30]]) {
    await open(`/js/22/#${n}`);
    assert.ok(await waitFor(`document.querySelectorAll('.guess-card > code').length === ${cards}`), `слайд ${n}: карточки`);
    await sleep(800);
    await evaluate("document.querySelector('[data-action=\"guess-all\"]').click()");
    await sleep(800);
    const font = await evaluate("Math.min(...[...document.querySelectorAll('.guess-card > code')].map((c) => parseFloat(getComputedStyle(c).fontSize)))");
    assert.ok(font >= min, `слайд ${n}: код ${font} px, нужно не меньше ${min}`);
    assert.equal(await evaluate("[...document.querySelectorAll('.guess-why')].filter((w) => w.scrollHeight > w.clientHeight + 2).length"), 0, `слайд ${n}: «почему» не обрезано`);
  }
  assert.deepEqual(errors(), []);
});

ui('программа курса по ссылке: без входа, все темы из карты курса, без домашних и ссылок на уроки', async () => {
  await open('/program/', { teacher: false });
  assert.ok(await waitFor("document.querySelectorAll('.trk li').length > 50"), 'список тем');
  const text = await evaluate('document.body.textContent');
  for (const t of ['Блок 1. Вёрстка и Git', 'Принципы HTML', 'Тестирование 1. HTML&CSS', 'Тестирование 2. Git и GitHub + HTML&CSS', 'Первая команда и переменные', 'Финальный хакатон: безопасный FullStack']) assert.ok(text.includes(t), t);
  assert.ok(!text.includes('Визитка в консоли'), 'домашних заданий нет');
  assert.equal(await evaluate("document.querySelectorAll('main a:not([href^=\"https://www.instagram.com/\"])').length"), 0, 'ссылок на уроки нет (подпись разработчика в подвале не в счёт)');
  assert.deepEqual(errors(), []);
});

// 25.11 (docs/ENGINE-TZ.md, раздел 8): первыми предлагаются семь тестирований курса в размер урока; полные тесты разделов свёрнуты ниже
ui('итоговое тестирование: первыми семь тестирований курса по 80 минут; полные тесты разделов свёрнуты; старого общего «Вёрстка и Git» нет', async () => {
  await open('/teacher/exams');
  assert.ok(await waitFor("document.querySelectorAll('#createForm .ex-block').length"), 'выбор теста');
  const tiles = await evaluate("[...document.querySelectorAll('#createForm .ex-step > .ex-body > .ex-blocks .ex-block')].map((b) => [b.querySelector('.ex-bn').textContent, b.querySelector('b').textContent, b.querySelector('.ex-meta').textContent])");
  assert.deepEqual(tiles.map((t) => t[0]), [1, 2, 3, 4, 5, 6, 7].map((n) => 'Тестирование ' + n));
  assert.deepEqual(tiles.map((t) => t[1]), ['HTML&CSS', 'Git и GitHub + HTML&CSS', 'JavaScript, уроки 1–12', 'JavaScript, уроки 13–24', 'TypeScript + JavaScript', 'React', 'Node.js и NestJS']);
  // 28.11 (Кирилл: «30 вопросов и 2 задание… 80 минут»; SPEC.md §7.25): на плитке правило, а не весь запас тестирования
  assert.ok(tiles.every((t) => t[2] === '30 вопросов из тестов уроков и тренажёра · 2 задачи на код · 80 мин'), 'у каждого: 30 вопросов, 2 задачи, 80 минут: ' + tiles.map((t) => t[2]).join(' | '));
  // у каждого ученика свой набор: «разные вопросы у соседей» у тестирования не выбирают; в итоге сказано правило
  assert.ok(await evaluate("document.querySelector('#variants').closest('label').hidden && !document.querySelector('#variants').checked"), 'галочки «разные вопросы» у тестирования нет');
  assert.match(await evaluate("document.querySelector('#summary').innerText"), /у каждого ученика свои 30 вопросов из тестов уроков и тренажёра по пройденным урокам и 2 задачи на код/);
  const full = await evaluate("({ open: document.querySelector('#fullTests').open, names: [...document.querySelectorAll('#fullTests .ex-block b')].map((b) => b.textContent) })");
  assert.equal(full.open, false, 'полные тесты разделов свёрнуты');
  assert.deepEqual(full.names.slice(0, 2), ['HTML&CSS', 'Git & GitHub']);
  assert.ok(!full.names.includes('Вёрстка и Git') && !tiles.some((t) => t[1] === 'Вёрстка и Git'), 'старый общий тест не предлагается');
  assert.ok(await evaluate("document.querySelectorAll('#createForm .ex-block[aria-checked=\"true\"]').length === 1"), 'выбран ровно один тест');
  assert.deepEqual(errors(), []);
});

// 25.12 (проверка интерфейса): «+1 день» двойным нажатием давало два дня, отказ сервера молчал, а «Мониторинг» (обновляется сам)
// рисовался поверх открытых «Настроек» вместе с начатой правкой
ui('страница теста: «+1 день» один раз, отказ виден, «Мониторинг» не стирает «Настройки»', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI тест кнопки', students: 'Асанова Алина', position: 'js/14' });
  const s = await call('POST', '/api/teacher/sessions', { block: 'html', groupId: g.id });
  await open('/teacher/exams/s/' + s.id);
  assert.ok(await waitFor('document.querySelector("#extendDay")'));
  await evaluate(`(() => { const f = window.fetch; window.__n = { patch: 0, late: 0 }; window.fetch = async (u, o) => {
    if (!/sessions\\/${s.id}$/.test(u)) return f(u, o);
    if (o?.method === 'PATCH') { window.__n.patch++; await new Promise((r) => setTimeout(r, 200)); return window.__deny ? new Response('{"error":"Сервер занят"}', { status: 500 }) : f(u, o); }
    await new Promise((r) => setTimeout(r, window.__slow || 0)); const r = await f(u, o); if (window.__slow) window.__n.late++; return r; }; })()`);
  await evaluate('(() => { const b = document.querySelector("#extendDay"); b.click(); b.click(); })()');
  await sleep(900);
  assert.equal(await evaluate('window.__n.patch'), 1, 'один день, а не два');
  await evaluate('window.__deny = true; document.querySelectorAll(".toast").forEach((x) => x.remove()); document.querySelector("#closeEntry").click()');
  assert.ok(await waitFor('/Сервер занят/.test(document.querySelector(".toast")?.textContent || "")'), 'отказ «Закрыть вход» виден');
  await evaluate('window.__slow = 900');
  await sleep(4300); // «Мониторинг» спросил сервер и ждёт ответа
  await evaluate('document.querySelector("[data-tab=settings]").click(); document.querySelector("#setForm").title.value = "Начатое"');
  assert.ok(await waitFor('window.__n.late > 0'), 'ответ «Мониторинга» пришёл');
  await sleep(300);
  assert.equal(await evaluate('document.querySelector("#setForm")?.elements.title.value'), 'Начатое', '«Настройки» и начатая правка на месте');
  assert.deepEqual(errors(), []);
});

// 22.11 (снимок Кирилла): кабинет открыт, вход истёк (12 часов) → «Ученики» показывали красное «Требуется вход преподавателя»
// с меню вокруг. Страницы сами ловят ошибки запросов, поэтому общий переход на вход не срабатывал. Нужно: сразу экран входа,
// после входа — та же страница.
test('вход истёк на открытом кабинете — экран входа, а не ошибка; после входа — та же страница', { skip: !CHROME && 'нет Chrome' }, async () => {
  for (const hash of ['#/program', '#/groups', `#/students/${seed.g.students[0].id}`]) {
    await open('/teacher/');
    assert.ok(await waitFor(`document.querySelector('[data-nav="home"]')`), 'кабинет открыт');
    await cdp('Network.clearBrowserCookies'); // вход истёк
    await evaluate(`location.hash = ${JSON.stringify(hash)}`);
    assert.ok(await waitFor(`document.querySelector('#loginForm')`), hash + ': экран входа');
    assert.ok(!(await evaluate(`document.body.innerText.includes('Требуется вход')`)), hash + ': без красной ошибки');
  }
  // открыто окно с набранным: на экран входа не уводим, текст на месте (27.12)
  await open('/teacher/groups');
  assert.ok(await waitFor('document.querySelector("#whyBox")'));
  await evaluate(`document.body.insertAdjacentHTML('beforeend', '<div class="overlay" id="ovT"><form><input value="набрано"></form></div>')`);
  await cdp('Network.clearBrowserCookies');
  await evaluate("import('/app/core.js').then((m) => m.api('/api/teacher/groups').catch(() => {}))");
  assert.ok(await waitFor("/Вход истёк/.test(document.querySelector('.toast')?.innerText || '')"), 'сказано, что делать');
  assert.equal(await evaluate("document.querySelector('#ovT input').value + location.pathname"), 'набрано/teacher/groups', 'окно и текст на месте');
  // комментарий к работе набран прямо на странице, 401 пришёл от фонового запроса: тоже не уводим
  await evaluate(`document.querySelectorAll('#ovT, .toast').forEach((x) => x.remove()); document.body.insertAdjacentHTML('beforeend', '<textarea id="taT"></textarea>'); document.querySelector('#taT').value = 'нет шага 3'`);
  await evaluate("import('/app/core.js').then((m) => m.api('/api/teacher/groups').catch(() => {}))");
  assert.ok(await waitFor("/Вход истёк/.test(document.querySelector('.toast')?.innerText || '')"), 'сказано и здесь');
  assert.equal(await evaluate("document.querySelector('#taT').value + location.pathname"), 'нет шага 3/teacher/groups', 'комментарий на месте');
  // вошли — открылась та же страница (27.11: вход на общем экране /me/, оттуда обратно на тот же раздел кабинета)
  await open('/teacher/groups', { teacher: false });
  assert.ok(await waitFor(`document.querySelector('#loginForm') && location.pathname === '/me/'`), 'вход сотрудника — на общем экране входа');
  await evaluate(`document.querySelector('#pw').value = 'ui-pass'; document.querySelector('#loginForm').requestSubmit()`);
  assert.ok(await waitFor(`location.pathname === '/teacher/groups' && document.querySelector('#whyBox')`), 'после входа — «Группы»');
});

// 25.12 (проверка интерфейса). Медленный ответ страницы, с которой ушли, рисовал её поверх новой; сбой сервера на «Сегодня» выглядел
// как «Создайте первую группу». Ответы задерживаем и портим прямо в странице (fetch), дальше обычный переход по меню
test('медленная сеть: ответ прошлой страницы не рисуется поверх новой; сбой сервера не выглядит как «групп нет»', { skip: !CHROME && 'нет Chrome' }, async () => {
  await open('/teacher/exams');
  assert.ok(await waitFor('document.querySelector("#createForm")'), 'кабинет открыт');
  await evaluate(`(() => { const f = window.fetch; window.fetch = async (u, o) => {
    if (/groups\\?archived/.test(u)) { await new Promise((r) => setTimeout(r, 900)); window.__late = 1; }
    if (/groups-board/.test(u)) return new Response('{"error":"Сервер занят"}', { status: 500 });
    return f(u, o); }; })()`);
  await evaluate('location.hash = "#/groups"');
  await sleep(150);
  await evaluate('location.hash = "#/staff"');
  assert.ok(await waitFor('window.__late && document.querySelector("#staffForm")'), 'открылись «Сотрудники», ответ «Групп» пришёл позже');
  await sleep(500);
  assert.ok(await evaluate('!!document.querySelector("#staffForm")'), '«Сотрудники» на месте: опоздавшие «Группы» их не стёрли');
  await evaluate('location.hash = "#/"');
  assert.ok(await waitFor('/Сервер занят/.test(document.querySelector("#app").innerText)'), '«Сегодня» говорит об ошибке');
  assert.ok(!(await evaluate('/Создайте первую группу/.test(document.querySelector("#app").innerText)')), 'и не зовёт создать первую группу');
  assert.deepEqual(errors(), []);
});

// 22.11 (Кирилл: «тесты и марафоны отдельно от программы»; docs/UX.md §5о): «Тесты» — пункт меню в «Работа», пока итоговый тест идёт —
// отметка «идёт» (эффект Зейгарник: незаконченное — видно с любой страницы); марафон — по желанию учителя: не пункт меню и не в профиле,
// а в «Программе курса» (ссылка «Марафон →» и карточки серий у блоков)
test('меню: «Тесты» с отметкой «идёт»; марафон — в «Программе курса», не в профиле', { skip: !CHROME && 'нет Chrome' }, async () => {
  await open('/teacher/exams');
  assert.ok(await waitFor('document.querySelector("[data-nav=exams][aria-current=page]")'), '«Тесты» выбраны на странице тестов');
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell nav a span")].map((a) => a.innerText.trim())'), ['Сегодня', 'Пробный', 'Группы', 'Программа', 'Тесты']);
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell-group")].map((g) => g.innerText.trim())'), ['Работа', 'Люди', 'Курс']);
  // 26.12 (Кирилл: «Такого, что бы не было исправь», снимок: толстая рамка вокруг выбранного пункта): нажал мышью, потом любую клавишу —
  // Chrome рисовал рамку фокуса у пункта. После нажатия мышью фокуса на пункте нет; с клавиатуры (Tab) — своя рамка набора, 2 px
  const shift = async () => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'Shift', code: 'ShiftLeft', windowsVirtualKeyCode: 16 }); };
  for (const sel of ['[data-nav=program]', '.shell-me']) {
    await tap(sel);
    await shift();
    assert.equal(await evaluate(`(() => { const a = document.activeElement; return a.matches('${sel}') && a.matches(':focus-visible') ? getComputedStyle(a).outlineStyle : 'none'; })()`), 'none', 'после нажатия мышью и клавиши рамки нет: ' + sel);
  }
  await evaluate('document.querySelector(".shell-me").click()'); // закрыть профиль
  await evaluate('document.querySelector("[data-nav=groups]").focus()');
  await shift();
  assert.equal(await evaluate('(() => { const s = getComputedStyle(document.activeElement); return document.activeElement.matches(":focus-visible") && s.outlineStyle + " " + s.outlineWidth; })()'), 'solid 2px', 'с клавиатуры — своя рамка 2 px');
  await tap('[data-nav=exams]');
  const badge = 'document.querySelector("[data-nav=exams] .shell-count")';
  assert.ok(await waitFor(`${badge} && !${badge}.hidden && ${badge}.innerText.trim() === "идёт"`), 'тест идёт — «идёт» у пункта');
  // закрыли все — отметки нет (потом открываем обратно: остальные тесты на них рассчитывают)
  const open_ = (await call('GET', '/api/teacher/sessions')).sessions.filter((s) => s.status === 'open');
  for (const s of open_) await call('PATCH', '/api/teacher/sessions/' + s.id, { status: 'closed' });
  await evaluate('location.hash = "#/program"');
  assert.ok(await waitFor(`${badge}.hidden`), 'тестов нет — отметки нет');
  for (const s of open_) await call('PATCH', '/api/teacher/sessions/' + s.id, { status: 'open' });
  // марафон: в профиле его нет (ссылка под «Программой курса» убрана 26.11: «что это за непонятная хрень?»)
  assert.equal(await evaluate('[...document.querySelectorAll(".shell-menu-i")].filter((a) => /Марафон/.test(a.innerText)).length'), 0, 'в профиле марафона нет');
  assert.deepEqual(errors(), []);
});

// 22.11 (снимок Кирилла: «что это за хрень?»): марафон из «Программы курса» открывался с меню кабинета без его стилей —
// меню и верхняя панель разваливались. Марафон — своя страница: без меню кабинета, у преподавателя — «← Программа курса»
test('марафон у преподавателя: без развалившегося меню кабинета, ссылка назад в «Программу курса»', { skip: !CHROME && 'нет Chrome' }, async () => {
  await open('/projects/');
  assert.ok(await waitFor('document.querySelector(".card, .series")'), 'марафон открылся');
  assert.ok(await waitFor('document.querySelector("a[href=\'/teacher/#/program\']")'), 'у преподавателя — назад в «Программу курса» (раздел /projects не трогаем: старая ссылка с #/ переписывается кабинетом)');
  assert.equal(await evaluate('document.querySelectorAll(".shell, .shell-top, .shell-find").length'), 0, 'меню кабинета нет');
  assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'без горизонтальной прокрутки');
  await open('/projects/', { teacher: false });
  assert.ok(await waitFor('document.querySelector(".card, .series")'));
  assert.equal(await evaluate('document.querySelectorAll("a[href=\'/teacher/program\']").length'), 0, 'у ученика ссылки в кабинет нет');
  assert.deepEqual(errors(), []);
});

// 08.12 (Кирилл: «вообще нужна ли эта страница ведь группе и так есть список учеников и есть поиск по ученикам»; docs/UX.md §5з52):
// списка всех учеников нет — старый адрес ведёт в «Группы», где внизу сводка «Почему пришли и почему ушли»; карточка ученика — «Группы › группа › имя».
// «Сейчас» · «Нужно внимание» — каждая группа ссылкой с числом, без метки «Сегодня» (22.11)
test('«Ученики» убраны: старый адрес ведёт в «Группы», сводка «Почему пришли и почему ушли» там; карточка ученика — из группы; «Сейчас» — группы ссылками', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI без учеников', students: 'Асанова Алина', position: 'js/14' });
  await open('/teacher/students');
  assert.ok(await waitFor('location.pathname === "/teacher/groups" && document.querySelector("#whyBox")'), 'старый адрес — «Группы»');
  assert.equal(await evaluate('document.querySelectorAll(".shell nav a[data-nav=students], .st-table").length'), 0, 'в меню «Учеников» нет, таблицы всех учеников нет');
  await evaluate('document.querySelector("#whyBox summary").click()');
  assert.ok(await waitFor('/Почему ушли/.test(document.querySelector("#whyBody").innerText)'), 'сводка раскрывается и загружается');
  await evaluate(`location.hash = '#/students/${g.students[0].id}'`);
  assert.ok(await waitFor('document.querySelector(".lp-crumbs") && /Группы ?› ?UI без учеников ?› ?Асанова Алина/.test(document.querySelector(".lp-crumbs").innerText.replace(/\\s+/g, " "))'), 'карточка: «Группы › группа › имя»');
  const { pickNow } = await import('../../web/app/today.js');
  const gg = (id, a) => ({ id, title: id, set: true, schedule: [], current: [], meeting: null, attention: a });
  const r = pickNow([gg('g1', 2), gg('g2', 5)], {}, Date.now());
  assert.deepEqual(r.groups.map((x) => [x.title, x.n, x.href]), [['g2', 5, '/teacher/groups/g2?tab=care'], ['g1', 2, '/teacher/groups/g1?tab=care']]);
});

// 22.11 скорость (Кирилл: «начинает лагать, надо чтобы всё летало»): каждый переход раньше спрашивал у сервера дела, уведомления и тесты
// (+3 запроса за океан), «Сегодня» — группы, потом ссылки по каждому уроку, потом дела (страницы «Ученики» с 08.12 нет)
test('скорость: переходы по меню не спрашивают заново дела и уведомления; «Сегодня» — одним запросом', { skip: !CHROME && 'нет Chrome' }, async () => {
  await open('/teacher/');
  assert.ok(await waitFor('document.querySelector("#now")'));
  const api = () => evaluate('performance.getEntriesByType("resource").map((x) => new URL(x.name).pathname).filter((p) => p.startsWith("/api/"))');
  const first = await api();
  assert.equal(first.filter((p) => p === '/api/teacher/groups-board').length, 1, '«Сегодня»: группы одним запросом');
  assert.equal(first.filter((p) => p.startsWith('/api/teacher/groups-overview') || p.startsWith('/api/live/rooms')).length, 0, 'без отдельных запросов обзора и ссылок');
  await evaluate('performance.clearResourceTimings()');
  for (const h of ['#/groups', '#/program', '#/groups']) {
    await evaluate(`location.hash = "${h}"`);
    assert.ok(await waitFor('!document.body.classList.contains("routing") && document.querySelector("#app main")'), h);
  }
  const after = await api();
  for (const p of ['/api/teacher/notices', '/api/teacher/todo', '/api/teacher/sessions']) assert.equal(after.filter((x) => x === p).length, 0, 'переходы без ' + p);
});

// 22.11 (docs/TZ.md 3.2 п. 4): урок не уложился — «Не закончили, продолжим на следующем» на вкладке «После урока»
test('«После урока»: «Продолжим на следующем» у только что прошедшего урока; нажали — кнопка ушла', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI продолжим', students: 'Токтогулов Эрлан', position: 'js/14' });
  const { getDb } = await import('../../server/db.js');
  const db = await getDb();
  await db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [Date.now() - 10 * 864e5, g.id]);
  const st = Date.now() - 3 * 3600_000;
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['ui-cont', 'UICONT', g.id, 'js/14', st, st + 80 * 60_000, st + 80 * 60_000]);
  await open(`/teacher/l/js/14?g=${g.id}&tab=after`);
  assert.ok(await waitFor('document.querySelector("#contNext")'), 'кнопка есть');
  await tap('#contNext');
  assert.ok(await waitFor('!document.querySelector("#contNext")'), 'после нажатия — нет');
  assert.deepEqual(errors(), []);
});

// 22.11 (docs/TZ.md 3.5): после урока — одна ссылка, запись YouTube; части, «записи нет»
test('«После урока»: запись — неверная ссылка с текстом, часть 1, «+ Продолжение» — часть 2; «Записи нет»', { skip: !CHROME && 'нет Chrome' }, async () => {
  const { getDb } = await import('../../server/db.js');
  const db = await getDb();
  const held = async (title, mid) => {
    const g = await call('POST', '/api/teacher/groups', { title, students: 'Токтогулов Эрлан', position: 'js/14' });
    await db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [Date.now() - 10 * 864e5, g.id]);
    const st = Date.now() - 3 * 3600_000;
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [mid, mid.toUpperCase(), g.id, 'js/14', st, st + 80 * 60_000, st + 80 * 60_000]);
    return g;
  };
  const g = await held('UI запись', 'ui-rec1');
  await open(`/teacher/l/js/14?g=${g.id}&tab=after`);
  assert.ok(await waitFor('document.querySelector("#lpRec #recUrl")'), 'поле для записи');
  const save = async (url) => { await evaluate(`(() => { const i = document.querySelector('#recUrl'); i.value = ${JSON.stringify(url)}; })()`); await tap('#recSave'); };
  await save('https://vimeo.com/123');
  assert.ok(await waitFor('/YouTube/.test(document.querySelector("#recErr")?.textContent || "") && !document.querySelector("#recErr").hidden'), 'текст ошибки под полем');
  await save('https://youtu.be/AAAAAAAAAAA');
  assert.ok(await waitFor('/Часть 1/.test(document.querySelector("#lpRec").innerText) && document.querySelector("#recMore")'), 'часть 1 и «+ Продолжение»');
  await tap('#recMore');
  assert.ok(await waitFor('document.querySelector("#recUrl")'));
  await save('https://youtu.be/BBBBBBBBBBB');
  assert.ok(await waitFor('/Часть 2/.test(document.querySelector("#lpRec").innerText)'), 'часть 2');
  // в «Уроках» группы у урока видно, что запись есть
  await open(`/teacher/groups/${g.id}`);
  assert.ok(await waitFor(`[...document.querySelectorAll('.gl-row, .ss-row')].some((r) => /#14/.test(r.textContent) && /запись ✓/.test(r.textContent))`), 'группа: у урока «запись ✓»');
  const g2 = await held('UI без записи', 'ui-rec2');
  await open(`/teacher/l/js/14?g=${g2.id}&tab=after`);
  assert.ok(await waitFor('document.querySelector("#recNone")'));
  assert.ok(await waitFor('document.querySelector("[data-rec-from]")'), 'предлагается запись другой группы');
  await tap('#recNone');
  assert.ok(await waitFor('/Записи нет/.test(document.querySelector("#lpRec").innerText) && !document.querySelector("#recNone")'), 'отмечено «записи нет»');
  assert.deepEqual(errors(), []);
});

// 22.11 (docs/TZ.md 3.5): запись у ученика — по ссылке прошедшего урока и на личной странице; преподавателю при начале трансляции —
// «Запись включена?» (не мешает листать, один раз за урок в этот день)
test('запись урока у ученика: по ссылке урока и на личной странице; «Запись включена?» при начале трансляции', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI запись ученику', students: 'Асанова Алина', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  // преподаватель начинает трансляцию — вопрос «Запись включена?»
  await open(`/js/14/?live=${room.code}`);
  assert.ok(await waitFor('document.querySelector("#liveReadyGo")', 8000));
  await tap('#liveReadyGo');
  assert.ok(await waitFor('document.querySelector("#recAsk") && !document.querySelector("#recAsk").hidden && /Запись включена\\?/.test(document.querySelector("#recAsk").textContent)'), 'вопрос появился');
  assert.ok(await evaluate('document.getElementById("liveOverlay").hidden'), 'панель не закрывает слайд');
  // 26.12: пока на вопрос не ответили, кнопки шагов на ноутбуке 1366×768 не закрыты (раньше плашка лежала на «Следующий шаг →»)
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }); await sleep(300);
  assert.deepEqual(await evaluate(`(() => { nobodyShow(['Fullstack-14']); const bad = []; let n = 0;
    for (let i = 0; i < slides.length; i++) { go(i); const b = document.querySelector('[data-action="next-step"]'); if (!b) continue; n++; const x = b.getBoundingClientRect();
      for (const id of ['recAsk', 'nobodyHint']) { const y = document.getElementById(id).getBoundingClientRect(); if (y.width && y.left < x.right && x.left < y.right && y.top < x.bottom && x.top < y.bottom) bad.push(id + ' на слайде ' + (i + 1)); } }
    nobodyShow([]); go(0); return [n > 0, bad]; })()`), [true, []], 'плашки не лежат на «Следующий шаг»');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  await tap('#recAskYes');
  assert.ok(await waitFor('!document.querySelector("#recAsk") || document.querySelector("#recAsk").hidden'), '«Да» — вопрос ушёл');
  await call('POST', `/api/live/${room.code}/stop`, {});
  await open(`/js/14/?live=${room.code}`);
  if (await waitFor('document.querySelector("#liveReadyGo")', 4000)) await tap('#liveReadyGo');
  await sleep(800);
  assert.ok(await evaluate('!document.querySelector("#recAsk") || document.querySelector("#recAsk").hidden'), 'второй раз за урок не спрашивает');
  await call('POST', `/api/live/${room.code}/stop`, {});
  // запись добавлена — ученик видит её по ссылке прошедшего урока
  await call('POST', `/api/teacher/groups/${g.id}/lessons/js/14/recording`, { part: 1, url: 'https://youtu.be/AAAAAAAAAAA' });
  await call('POST', `/api/teacher/groups/${g.id}/lessons/js/14/recording`, { part: 2, url: 'https://youtu.be/BBBBBBBBBBB' });
  await open(`/js/14/?live=${room.code}`, { teacher: false });
  assert.ok(await waitFor('document.querySelector(".att-rec") && /Запись урока/.test(document.querySelector(".att-rec").textContent) && document.querySelectorAll(".att-rec a").length === 2'), 'ссылки на 2 части');
  assert.equal(await evaluate('document.querySelector(".att-rec a").href'), 'https://www.youtube.com/watch?v=AAAAAAAAAAA');
  // 02.01: плашка записи закрывала «← Назад»
  assert.ok(await evaluate('["#selfPrev", "#selfNext"].every((s) => { const b = document.querySelector(s), r = b.getBoundingClientRect(); return document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2) === b; })'), 'кнопки слайдов не закрыты');
  // личная страница ученика (урок проведён: занятие 80 минут)
  const { getDb } = await import('../../server/db.js');
  const st = Date.now() - 5 * 3600_000;
  await (await getDb()).run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['ui-me-rec', room.code, g.id, 'js/14', st, st + 80 * 60_000, st + 80 * 60_000]);
  const sid = g.students[0].id;
  const link = await call('POST', `/api/teacher/students/${sid}/report-link`, {});
  await open(link.path + '#/path', { teacher: false });
  assert.ok(await waitFor('[...document.querySelectorAll(".me-l")].some((x) => /Запись урока/.test(x.textContent) && x.querySelector("a[href*=\'youtube.com/watch?v=AAAAAAAAAAA\']"))'), 'личная страница: запись у урока');
  assert.deepEqual(errors(), []);
});

// 22.11 (docs/TZ.md 3.2): страница группы — «Ближайшие занятия» на 2 недели; «Отменить» — занятие серое с «Вернуть», уроки
// сдвинулись; «Перенести» — день и время
test('группа: «Ближайшие занятия» — отменить (уроки сдвинулись), вернуть, перенести', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI занятия', students: 'Токтогулов Эрлан', position: 'js/14' });
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '23:50' })) });
  await open(`/teacher/groups/${g.id}?tab=settings`);
  const rows = 'document.querySelectorAll("#gSess .ss-row")';
  assert.ok(await waitFor(`${rows}.length >= 13`), 'занятия на 2 недели');
  const lessonOf = (i) => evaluate(`document.querySelectorAll("#gSess .ss-row")[${i}].querySelector(".ss-l").textContent`);
  assert.match(await lessonOf(0), /#14/); assert.match(await lessonOf(1), /#15/);
  await tap('#gSess .ss-row [data-ss-cancel]');
  assert.ok(await waitFor('document.querySelector("#gSess .ss-row.off [data-ss-restore]")'), 'отменённое — серое, «Вернуть»');
  assert.match(await evaluate('document.querySelector("#gSess .ss-row:not(.off) .ss-l").textContent'), /#14/, 'урок перешёл на следующее занятие');
  await tap('#gSess [data-ss-restore]');
  assert.ok(await waitFor('!document.querySelector("#gSess .ss-row.off")'), 'вернули');
  // перенести первое занятие на послезавтра 10:00
  await tap('#gSess .ss-row [data-ss-move]');
  assert.ok(await waitFor('document.querySelector("#ssDate") && document.querySelector("#ssTime")'));
  await evaluate(`(() => { const d = new Date(Date.now() + 2 * 864e5); document.querySelector('#ssDate').value = d.toISOString().slice(0, 10); document.querySelector('#ssTime').value = '10:00'; })()`);
  await tap('#ssSave');
  assert.ok(await waitFor('[...document.querySelectorAll("#gSess .ss-row")].some((r) => /перенесено/.test(r.textContent) && /10:00/.test(r.textContent))'), 'перенесённое — в новое время');
  assert.deepEqual(errors(), []);
});

// 27.12: окно WhatsApp открывалось после ответа сервера — Safari такое окно не открывает, а ссылка уже выпущена; без телефона при отказе
// в копировании писали «Ссылка скопирована»
test('менеджер: «Ссылка для нового пароля» — окно WhatsApp по самому нажатию; телефона нет — ссылка не теряется', { skip: !CHROME && 'нет Chrome' }, async () => {
  const saved = cookie, staff = await import('../../server/services/staff.js'), crm = await import('../../server/services/crm-events.js'), acc = await import('../../server/services/accounts.js');
  const m = await staff.create({ name: 'Мээрим Паролева', login: 'ui-reset-m', role: 'manager' });
  const g = await call('POST', '/api/teacher/groups', { title: 'UI новый пароль', students: 'Исакова Нурай\nИсаков Тилек', position: 'js/14' });
  for (const [i, code, login, phone] of [[0, 'Ui4Rp1', 'nuray.ui', '+996 555 303 101'], [1, 'Ui4Rp2', 'tilek.ui', null]]) {
    await crm.apply('students', 'student.sale', { id: 900401 + i, type: 'student.sale', at: '2026-12-27T01:00:00Z', code, name: g.students[i].fullName, phone, status: 'paid', reason: null });
    const { a } = await acc.register({ name: g.students[i].fullName, login, password: 'ui-reset-1' });
    assert.equal((await acc.activate(a, { code, oldCode: g.students[i].pin }, '10.0.0.14')).step, 'ready');
  }
  try {
    await call('POST', '/api/teacher/login', { login: 'ui-reset-m', password: m.password });
    const press = async (id) => {
      await open('/manager/students/' + id);
      assert.ok(await waitFor('document.querySelector("#mgReset")'), 'кнопка в карточке');
      return evaluate(`(async () => {
        const log = [], real = window.fetch; const w = { opener: window, closed: 0, close() { this.closed++; }, location: { set href(v) { log.push('адрес ' + v.slice(0, 14)); } } };
        window.open = () => { log.push('окно'); return w; }; window.prompt = (t, v) => { log.push('показали ' + /reset|parol|password|\\/me\\//.test(v)); };
        Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText: () => Promise.reject(new Error('нельзя')) } });
        window.fetch = async (...a) => { const r = await real(...a); if (/reset/.test(a[0])) log.push('ответ ' + r.status); return r; };
        document.querySelector('#mgReset').click();
        for (let i = 0; i < 40 && log.length < 2 + (log[0] === 'окно'); i++) await new Promise((ok) => setTimeout(ok, 100));
        window.fetch = real; return log;
      })()`);
    };
    assert.deepEqual(await press(g.students[0].id), ['окно', 'ответ 200', 'адрес https://wa.me/'], 'сначала окно, потом сервер');
    assert.deepEqual(await press(g.students[1].id), ['ответ 200', 'показали true'], 'без телефона и без копирования ссылку показали');
    assert.deepEqual(errors(), []);
  } finally { cookie = saved; }
});

// 27.12: отменить и перенести занятие может и менеджер (раньше только учитель); блок свёрнут, у пары групп действует на обе
test('менеджер: «Перенести или отменить занятие» на странице группы — отменить, вернуть, перенести; телефон без прокрутки вбок', { skip: !CHROME && 'нет Chrome' }, async () => {
  const saved = cookie, staff = await import('../../server/services/staff.js'), groups = await import('../../server/services/groups.js');
  const m = await staff.create({ name: 'Мээрим Переносова', login: 'ui-sess-m', role: 'manager' });
  const mk = (title) => call('POST', '/api/teacher/groups', { title, students: 'Токтогулов Эрлан', position: 'js/14' });
  const a = await mk('UI перенос А'), b = await mk('UI перенос Б');
  for (const g of [a, b]) await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '21:30' })) });
  await groups.setJoint(a.id, b.id);
  try {
    await call('POST', '/api/teacher/login', { login: 'ui-sess-m', password: m.password });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
    await open('/manager/groups/' + a.id);
    assert.ok(await waitFor('document.querySelector("#mgSess")'), 'блок есть');
    assert.equal(await evaluate('document.querySelector("#mgSess").open'), false, 'свёрнут: редкое дело');
    await tap('#mgSess > summary');
    assert.ok(await waitFor('document.querySelectorAll("#gSess .ss-row").length >= 13'), 'занятия на две недели');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'без прокрутки вбок');
    assert.ok(await evaluate('[...document.querySelectorAll("#gSess .ss-a button")].every((x) => x.getBoundingClientRect().height >= 44)'), 'кнопки под палец');
    await tap('#gSess .ss-row [data-ss-cancel]');
    assert.ok(await waitFor('document.querySelector("#mgSess")?.open && document.querySelector("#gSess .ss-row.off [data-ss-restore]")'), 'отменено, блок остался открытым');
    assert.equal((await call('GET', `/api/manager/groups/${b.id}/sessions`)).changes.length, 1, 'у второй группы пары тоже');
    await tap('#gSess [data-ss-restore]');
    assert.ok(await waitFor('document.querySelectorAll("#gSess .ss-row").length && !document.querySelector("#gSess .ss-row.off")'), 'вернули');
    await sleep(400);
    await tap('#gSess .ss-row [data-ss-move]');
    assert.ok(await waitFor('document.querySelector("#ssDate")'), 'форма переноса');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'форма без прокрутки вбок');
    await evaluate(`(() => { const d = new Date(Date.now() + 2 * 864e5); document.querySelector('#ssDate').value = d.toISOString().slice(0, 10); document.querySelector('#ssTime').value = '08:00'; })()`);
    await tap('#ssSave');
    assert.ok(await waitFor('[...document.querySelectorAll("#gSess .ss-row")].some((r) => /перенесено/.test(r.textContent) && /08:00/.test(r.textContent))'), 'перенесено');
    assert.deepEqual(errors(), []);
  } finally {
    cookie = saved;
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await groups.setJoint(a.id, null);
  }
});

// 22.11 (Кирилл: «ничерта же неясно» → «по исследованиям»; docs/UX.md §5с): страница группы — одна лента без вкладок:
// «Сейчас» (одна главная кнопка), «Занятия» (прошедшие и ближайшие), «Ученики» (Все / Нужно внимание), «Настройки» свёрнуты
test('страница группы одной лентой без повторов: Сейчас, Уроки, Ученики (Все / Нужно внимание / Посещаемость / Тесты), Настройки; старые ?tab= ведут к разделу', { skip: !CHROME && 'нет Chrome' }, async () => {
  await open(`/teacher/groups/${seed.g.id}`);
  assert.ok(await waitFor('document.querySelector("#gNow") && document.querySelector("#gLessons") && document.querySelector("#gStudents") && document.querySelector("#gSettings")'), 'четыре раздела');
  assert.equal(await evaluate('document.querySelectorAll("[data-gtab], .gh-kpis").length'), 0, 'без вкладок и плиток');
  assert.deepEqual(await evaluate('["#gNow", "#gLessons", "#gStudents", "#gSettings"].map((s) => document.querySelector(s).getBoundingClientRect().top).every((t, i, a) => i === 0 || t > a[i - 1])'), true, 'порядок сверху вниз');
  assert.ok(await waitFor('document.querySelectorAll("#gNow .btn.main").length <= 1'), 'не больше одной главной кнопки');
  assert.equal(await evaluate('document.querySelector("#gSettings").open'), false, 'настройки свёрнуты');
  // с одного взгляда (22.11, docs/UX.md §5у): пять строк — сейчас, по программе, ходят, учатся, внимание; у каждой цвет и слово; в первом экране
  assert.ok(await waitFor('document.querySelectorAll("#gNow .gb-row").length === 5'), 'пять строк состояния');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#gNow .gb-row")].map((r) => r.dataset.k)'), ['now', 'program', 'presence', 'tests', 'care']);
  // 03.12: «Укажите расписание группы «18 группа»» на её же странице превращалось в «…группы «»» (название вырезалось из текста)
  assert.equal(await evaluate('/«»/.test(document.querySelector("#gNow").textContent)'), false, 'в «Сейчас» нет пустых кавычек');
  assert.ok(await evaluate('[...document.querySelectorAll("#gNow .gb-row")].every((r) => ["ok", "warn", "bad", "none"].includes(r.dataset.state) && r.querySelector(".gb-s").textContent.trim())'), 'цвет и слово');
  assert.ok(await evaluate('document.querySelector("#gNow").getBoundingClientRect().bottom <= innerHeight'), 'вся панель — в первом экране');
  await tap('#gNow .gb-row[data-k=presence]');
  assert.ok(await waitFor('!document.querySelector("[data-gpane=att]").hidden'), '«Ходят» → посещаемость');
  await tap('#gNow .gb-row[data-k=care]');
  assert.ok(await waitFor('!document.querySelector("[data-gpane=care]").hidden'), '«Внимание» → список');
  await tap('#gStudents [data-seg=students]');
  await evaluate('scrollTo(0, 0)');
  // без повторов (22.11, docs/UX.md §5т): название группы — один раз; «следующий» — у одного урока
  assert.ok(await waitFor('!/Загружаю/.test(document.querySelector("#gNow").innerText)'));
  assert.equal(await evaluate(`document.querySelector('main').innerText.split(${JSON.stringify(seed.g.title)}).length - 1`), 1, 'название группы на странице — один раз');
  assert.equal(await evaluate('document.querySelectorAll("#gLessons a.gl-row.next").length'), 1, 'выделен один урок');
  assert.ok(await evaluate('[...document.querySelectorAll("#gLessons .gl-row .s")].filter((x) => /следующий/.test(x.textContent)).length <= 1'), '«следующий» — не у каждого направления');
  // экран 1000 пикселей: лента не шире окна (таблица учеников раздвигала раздел — 22.11)
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1000, height: 800, deviceScaleFactor: 1, mobile: false });
  try {
    await sleep(300);
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'без горизонтальной прокрутки на 1000');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  // ученики: «Нужно внимание» — переключатель
  assert.ok(await waitFor('document.querySelector("#gStudents [data-seg=care]")'));
  await tap('#gStudents [data-seg=care]');
  assert.ok(await waitFor('!document.querySelector("[data-gpane=care]").hidden && document.querySelector("[data-gpane=students]").hidden'), '«Нужно внимание» вместо списка');
  await tap('#gStudents [data-seg=students]');
  assert.ok(await waitFor('document.querySelector("[data-gpane=care]").hidden && !document.querySelector("[data-gpane=students]").hidden'), 'снова все');
  // старые ссылки на вкладки
  await open(`/teacher/groups/${seed.g.id}?tab=settings`);
  assert.ok(await waitFor('document.querySelector("#gSettings")?.open'), '?tab=settings — настройки открыты');
  await open(`/teacher/groups/${seed.g.id}?tab=care`);
  assert.ok(await waitFor('document.querySelector("[data-gpane=care]") && !document.querySelector("[data-gpane=care]").hidden'), '?tab=care — «Нужно внимание»');
  assert.deepEqual(errors(), []);
});

// 25.12 (проверка интерфейса): любое действие на странице группы перерисовывало её и стирало вписанный список учеников, закрывало
// «Настройки», возвращало вкладку «Все»
test('страница группы: действие рядом не стирает набранное, «Настройки» и вкладка остаются открыты', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI не терять', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' });
  await open(`/teacher/groups/${g.id}?tab=settings`);
  assert.ok(await waitFor('document.querySelector("#gSettings")?.open && document.querySelector("#addForm")'));
  await evaluate(`(() => { window.__old = document.querySelector('#gStudents'); document.querySelector('#addForm').students.value = 'Новиков Иван'; document.querySelector('[data-seg=att]').click(); document.querySelector('[data-mode=online]').click(); })()`);
  assert.ok(await waitFor('document.querySelector("#gStudents") && document.querySelector("#gStudents") !== window.__old'), 'формат сменён, страница обновилась');
  assert.deepEqual(await evaluate('[document.querySelector("#addForm").students.value, document.querySelector("#gSettings").open, document.querySelector("[data-gpane=att]").hidden]'), ['Новиков Иван', true, false], 'список, настройки и вкладка на месте');
  await evaluate('document.querySelector("#addForm").requestSubmit()');
  assert.ok(await waitFor('/Новиков Иван/.test(document.querySelector(".gp-students")?.textContent || "") && document.querySelector("#addForm").students.value === ""'), 'добавлен, поле пустое');
  assert.deepEqual(errors(), []);
});

// 25.12 (проверка интерфейса): между телефоном и широким окном меню кабинета забирает 240 точек, и колонки не помещались: «Действия» ученика
// и «Завершить у всех» уходили за край, в «Группах» кнопка ложилась на урок; на узком телефоне пропадало название идущего урока
test('планшет и узкий телефон: группа, «Группы», тест и «Сотрудники» не шире окна, название урока видно', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI планшет', students: 'Константинопольская Александра', position: 'js/14' });
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [{ d: 2, t: '19:00' }] });
  const ex = await call('POST', '/api/teacher/sessions', { block: 'html', groupId: g.id });
  const st = await (await import('../../server/services/staff.js')).create({ name: 'Нурлан Константинопольский', login: 'ui-wide', role: 'teacher' });
  assert.ok(st);
  try {
    for (const width of [768, 1000, 320]) {
      await cdp('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
      for (const [page, ready] of [[`groups/${g.id}?tab=settings`, '.gp-act'], ['groups', '.groups .grow'], [`exams/s/${ex.id}`, '#finishAll'], ['staff', '.staff-act']]) {
        await open('/teacher/' + page);
        assert.ok(await waitFor(`document.querySelector(${JSON.stringify(ready)})`), page);
        await sleep(250);
        assert.deepEqual(await evaluate(`[...document.querySelectorAll('main, .gp-act, .groups .acts > *, #finishAll, .staff-act button, .ss-a button, .gb-s')].filter((e) => e.offsetParent && e.getBoundingClientRect().right > ${width} - 8 && e.tagName !== 'MAIN').map((e) => e.className + ' ' + e.textContent.trim().slice(0, 20))`), [], `${width}: ${page} — кнопки в окне`);
        assert.ok(await evaluate(`document.documentElement.scrollWidth <= ${width}`), `${width}: ${page} — без прокрутки вбок`);
        if (page === 'groups') assert.ok(await evaluate(`[...document.querySelectorAll('.groups .grow')].every((r) => { const a = r.querySelector('.acts')?.getBoundingClientRect(), t = r.querySelector('.gl-t')?.getBoundingClientRect(); return !a || !t || a.left >= t.right - 1 || a.top >= t.bottom - 1; })`), `${width}: кнопки не поверх урока`);
        if (page.includes('tab=')) assert.ok(await evaluate('document.querySelector(".gl-row.next .t").getBoundingClientRect().width > 80'), `${width}: название следующего урока видно`);
      }
    }
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  assert.deepEqual(errors(), []);
});

// 23.11 (docs/TZ.md §1): «Сотрудники» — руководитель или владелец добавляет учителя (пароль показывается один раз), назначает группу, отключает
test('«Сотрудники»: добавить учителя — пароль один раз; назначить группу; отключить', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI для учителя', students: 'Асанова Алина', position: 'js/14' });
  await open('/teacher/staff');
  assert.ok(await waitFor('document.querySelector("[data-nav=staff][aria-current=page]") && document.querySelector("#staffForm")'), '«Сотрудники» — в меню профиля, ссылка отмечена');
  await evaluate(`(() => { const f = document.querySelector('#staffForm'); f.name.value = 'Нурлан Учитель'; f.login.value = 'nurlan'; })()`);
  await tap('#staffForm button[type=submit]');
  assert.ok(await waitFor('/^\\S{10}$/.test(document.querySelector("#staffPass")?.textContent || "")'), 'пароль показан');
  assert.ok(await waitFor('[...document.querySelectorAll(".staff-row")].some((r) => /Нурлан Учитель/.test(r.textContent) && /nurlan/.test(r.textContent))'), 'в списке');
  const id = (await call('GET', '/api/teacher/staff')).find((x) => x.login === 'nurlan').id;
  // 23.12, Кирилл: «неправильно добавил и ничего не могу исправить» — «Изменить»: имя и роль на месте строки; роли «Саппорт» в выборе нет
  await tap(`[data-staff-edit="${id}"]`);
  assert.ok(await waitFor(`document.querySelector('[data-staff-save="${id}"]')`), 'поля имени и роли на месте строки');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#staffForm select[name=role] option")].map((o) => o.value)'), ['teacher', 'head', 'manager', 'client']); // 24.12 «Менеджер по работе с клиентами» — своя роль
  await evaluate(`(() => { const f = document.querySelector('[data-staff-save="${id}"]'); f.name.value = 'Нурлан Исправленный'; })()`);
  await tap(`[data-staff-save="${id}"] button[type=submit]`);
  assert.ok(await waitFor('[...document.querySelectorAll(".staff-row")].some((r) => /Нурлан Исправленный/.test(r.textContent) && /Преподаватель/.test(r.textContent))'), 'имя исправлено');
  // 25.12: двойное нажатие «Новый пароль» сбрасывало пароль дважды (на экране мог остаться уже недействительный); соседняя кнопка
  // стирала вписанное в «Добавить» и показанный один раз пароль
  await evaluate(`(() => { const f = window.fetch; window.__pass = 0; window.fetch = async (u, o) => { if (/\\/password$/.test(u)) { window.__pass++; await new Promise((r) => setTimeout(r, 200)); } return f(u, o); };
    document.querySelector('#staffForm').name.value = 'Начатое Имя'; const b = document.querySelector('[data-staff-pass="${id}"]'); b.click(); b.click(); })()`);
  assert.ok(await waitFor('document.querySelector("#staffPass")'), 'новый пароль показан');
  await sleep(400);
  await evaluate(`document.querySelector('[data-staff-edit="${id}"]').click()`);
  assert.deepEqual(await evaluate('[window.__pass, document.querySelector("#staffForm").name.value, !!document.querySelector("#staffPass")]'), [1, 'Начатое Имя', true], 'один сброс; начатое имя и пароль на экране');
  // назначить группу — в настройках группы
  await open(`/teacher/groups/${g.id}?tab=settings`);
  assert.ok(await waitFor('document.querySelector("#gTeacher")'), '«Преподаватель группы» в настройках');
  await evaluate(`(() => { const s = document.querySelector('#gTeacher'); s.value = ${JSON.stringify(id)}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  assert.ok(await waitFor(`(async () => false)() || true`));
  await sleep(600);
  assert.equal((await call('GET', '/api/teacher/groups')).find((x) => x.id === g.id).teacherId, id, 'группа назначена');
  // отключить
  await open('/teacher/staff');
  assert.ok(await waitFor(`document.querySelector('[data-staff-off="${id}"]')`));
  await tap(`[data-staff-off="${id}"]`);
  assert.ok(await waitFor(`[...document.querySelectorAll(".staff-row")].some((r) => /nurlan/.test(r.textContent) && /отключён/.test(r.textContent))`), 'отключён');
  assert.deepEqual(errors(), []);
});

// 23.11 (docs/TZ.md §3.0, Кирилл: «пришёл, открыл и готово»; «связь с учениками лежит на учителе»): учитель входит своим логином —
// меню из 3 пунктов; группа: «Сейчас», «Кому написать», уроки, ученики; без панели контроля, переключателей и настроек; чужая — «не найдена»
test('кабинет учителя: свой логин, в меню «Сегодня», «Пробный», «Группы», «Ученики», «Программа», «Тесты»; у группы «Кому написать» сверху, без контроля и настроек', { skip: !CHROME && 'нет Chrome' }, async () => {
  const staff = await import('../../server/services/staff.js');
  const t = await staff.create({ name: 'Учитель Тестов', login: 'ui-teacher', role: 'teacher' });
  const mine = await call('POST', '/api/teacher/groups', { title: 'UI моя группа', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' });
  const other = await call('POST', '/api/teacher/groups', { title: 'UI чужая группа', students: 'Омуров Бакыт', position: 'js/14' });
  await call('PUT', `/api/teacher/groups/${mine.id}/teacher`, { teacherId: t.id });
  const saved = cookie;
  try {
    // вход через форму: логин и пароль
    await cdp('Network.clearBrowserCookies');
    await cdp('Page.navigate', { url: base + '/teacher/' });
    assert.ok(await waitFor('document.querySelector("#loginForm #login")'), 'в форме входа есть логин');
    await evaluate(`(() => { document.querySelector('#login').value = 'ui-teacher'; document.querySelector('#pw').value = ${JSON.stringify(t.password)}; document.querySelector('#loginForm').requestSubmit(); })()`);
    // 26.11 днём (Кирилл: «В „работа“ только сегодня, в „люди“ группы и ученики, в „курс“ программа и тесты. Больше учителю ничего не нужно»)
    assert.ok(await waitFor('document.querySelectorAll(".shell nav a").length === 6'), 'меню учителя: шесть пунктов (28.11 — ещё «Пробный», 08.12 — без «Учеников», 22.12 — «Работы»: проверка ДЗ)');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell nav a span")].map((a) => a.innerText.trim())'), ['Сегодня', 'Пробный', 'Вопросы', 'Группы', 'Программа', 'Тесты']);
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell nav > *")].map((e) => (e.tagName === "SMALL" ? "[" + e.innerText.trim() + "]" : e.dataset.nav)).join(" ")'), '[Работа] home trials work [Люди] groups [Курс] program exams', 'разделы: Работа, Люди, Курс');
    // «Программа курса»: блоки с уроками; служебных ссылок владельца у учителя нет; урок: обязательные навыки, выбор дополнительных, презентация, запись
    await evaluate(`location.hash = '#/program'`);
    assert.ok(await waitFor('document.querySelectorAll("#tabs .tab").length === 8 && document.querySelectorAll(".pr-row").length > 10'), 'программа блоками');
    assert.equal(await evaluate('document.querySelectorAll(".prog-links").length'), 0, 'у учителя в программе только блоки и уроки');
    // профиль учителя (24.11): «Базы» нет — копии всей базы сервер отдаёт только руководителю и владельцу; поиск ученика работает
    assert.equal(await evaluate('document.querySelectorAll(".shell-top a[href=\\"/teacher/admin\\"]").length'), 0, 'учителю пункт «База» не показывается');
    await evaluate(`(() => { const i = document.querySelector('.shell-find-in'); i.value = 'Асанова'; i.dispatchEvent(new Event('input')); })()`);
    assert.ok(await waitFor("document.querySelector('.shell-find-list:not([hidden])')?.innerText.includes('UI моя группа')"), 'поиск ученика у учителя ищет');
    // 27.11 (Кирилл по снимку кнопки «Новая группа»: «Учитель не должен иметь возможность создавать группу»): группы заводит руководитель
    await evaluate(`location.hash = '#/groups'`);
    assert.ok(await waitFor('document.querySelector(".groups .grow")'), 'группы учителя');
    assert.equal(await evaluate('document.querySelectorAll("#newGroupBox, #newGroup").length'), 0, 'у учителя нет «Новой группы»');
    await evaluate(`location.hash = '#/groups/${mine.id}'`);
    assert.ok(await waitFor('document.querySelector("#gNow") && document.querySelector("#gCare") && document.querySelector("#gLessons")'), 'Сейчас, Кому написать, Уроки');
    assert.equal(await evaluate('document.querySelectorAll("#gNow .gb-row").length'), 1, 'из панели — только «Сейчас»');
    assert.equal(await evaluate('document.querySelectorAll("#addForm").length'), 0, 'учитель не добавляет учеников: люди живут в CRM (28.11)');
    assert.equal(await evaluate('document.querySelectorAll("#gSettings, #gStudents [data-seg], [data-gpane=att], [data-gpane=tests]").length'), 0, 'без настроек, переключателей, посещаемости и тестов');
    assert.ok(await evaluate('document.querySelector("#gCare").getBoundingClientRect().top < document.querySelector("#gLessons").getBoundingClientRect().top'), '«Кому написать» — выше уроков');
    await evaluate(`location.hash = '#/groups/${other.id}'`);
    assert.ok(await waitFor('/не найдена/.test(document.querySelector("#app").innerText)'), 'чужая группа — «не найдена»');
    // учитель без групп — понятный текст, а не «создайте группу»
    const t2 = await staff.create({ name: 'Новый Учитель', login: 'ui-teacher-2', role: 'teacher' });
    await call('POST', '/api/teacher/login', { login: 'ui-teacher-2', password: t2.password });
    await open('/teacher/');
    assert.ok(await waitFor('/назначит руководитель/.test(document.querySelector("#app").innerText)'), 'без групп — «назначит руководитель»');
    await open('/teacher/?t2#/groups');
    assert.ok(await waitFor('window.MLU?.name === "Новый Учитель" && document.querySelector("#noGroups")?.innerText === "Групп пока нет. Их назначит руководитель обучения."'), '«Группы» без групп: кто их назначит, без формы');
    assert.equal(await evaluate('document.querySelectorAll("#newGroupBox, #newGroup").length'), 0);
    assert.deepEqual(errors(), []);
  } finally { cookie = saved; }
  await open('/teacher/?owner#/groups'); // другой адрес: смена одного «#…» страницу не перезагружает, а роль читается при загрузке
  assert.ok(await waitFor('window.MLU?.role === "owner" && document.querySelector("#newGroupBox #newGroup")'), 'владелец заводит группы: «Новая группа» на месте');
});

// 02.01 (находки «учеников»): на телефоне верх слайдов был срезан, форма промпта сжата в полоску 22 px, карточки уходили за край
// 02.01: у слайдов без подзаголовка на телефоне крупно стояло «undefined» («Старт», почти все слайды). Каждый слайд каждого урока, телефон и ноутбук
test('все слайды всех уроков: на экране нет undefined, null, NaN и [object Object], буквы не цвета фона', { skip: !CHROME && 'нет Chrome (CHROME_PATH)', timeout: 1_800_000 }, async () => {
  const dist = path.join(ROOT, 'dist');
  const ids = ['start', 'html', 'htmlx', 'git', 'js', 'ts', 'react', 'node', 'nest', 'plus'].flatMap((t) => fs.readdirSync(path.join(dist, t)).filter((n) => /^\d\d$/.test(n)).map((n) => t + '/' + n)).filter((id) => !process.env.REHEARSE || process.env.REHEARSE.split(',').includes(id));
  // слово из текста самого урока не ошибка: ищем его там вместе с соседними буквами, одинокое слово как отдельную строку. Код не смотрим
  const scan = (src) => `(() => { const bad = [], re = /\\b(undefined|null|NaN)\\b|\\[object Object\\]/, flat = (t) => t.replace(/<\\/?[a-z][^>]*>|^→ |[\\\\\`"*]/gi, '').replace(/\\s+/g, ' ');
    const raw = JSON.stringify(LESSON) + ${JSON.stringify(src)}, text = flat(raw);
    const fine = (t) => { const m = re.exec(t); return t === m[0] ? ['"', "'", '\`', '>'].some((q) => raw.includes(q + t + (q === '>' ? '<' : q))) : t.includes(' · ') ? t.split(' · ').every((x) => !re.test(x) || fine(x)) : text.includes(t.slice(Math.max(0, m.index - 8), m.index + m[0].length + 8).trim()); };
    slides.forEach((s, i) => { go(i); for (const k of MOBILE ? [0, maxStep(s)] : [0]) { if (k) stepBy(k);
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT); let n;
      const same = (el) => { const c = getComputedStyle(el).color; for (let e = el; e; e = e.parentElement) { const g = getComputedStyle(e); if (g.backgroundImage !== 'none') return false; if (g.backgroundColor !== 'rgba(0, 0, 0, 0)') return g.backgroundColor === c; } };
      while ((n = w.nextNode())) if (n.data.trim() && n.parentElement.closest('#stage') && n.parentElement.checkVisibility() && same(n.parentElement)) bad.push('слайд ' + (i + 1) + ' шаг ' + k + ': буквы цвета фона: ' + n.data.trim().slice(0, 40)); else if (re.test(n.data) && !n.parentElement.closest('pre, code, script, style, .code-window, .token') && !fine(flat(n.data).trim())) bad.push('слайд ' + (i + 1) + ' шаг ' + k + ': ' + n.data.trim().slice(0, 60)); } });
    return [...new Set(bad)]; })()`;
  const all = [];
  try {
    for (const id of ids) {
      await phone(390); await open('/' + id + '/?self');
      const file = path.join(ROOT, 'course', id, 'lesson.js'), src = scan(fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '');
      assert.ok(await waitFor('window.__deckReady && typeof slides !== "undefined" && MOBILE', 20_000), id + ' открыт');
      for (const at of ['телефон', 'ноутбук']) {
        if (at === 'ноутбук') { await wide(); assert.ok(await waitFor('!MOBILE', 10_000)); }
        all.push(...(await evaluate(src) || ['обход не прошёл']).map((x) => id + ' ' + at + ' ' + x));
      }
    }
  } finally { await wide(); }
  assert.deepEqual(all, []);
});

ui('пробный урок с телефона: слайды видны целиком, промпт заполняется; другой файл заменяет сайт; ссылка с ошибкой названа', async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 1, mobile: true });
  try {
    await open('/free/01/', { teacher: false });
    for (const n of [2, 8, 9, 10, 14, 15, 16, 17, 18, 19]) {
      await evaluate(`location.hash = '#slide-${n}'`);
      assert.ok(await waitFor(`document.querySelector('.slide.is-active')?.dataset.slide === '${n}'`), 'слайд ' + n);
      await sleep(500);
      const r = JSON.parse(await evaluate(`(() => { const s = document.querySelector('.slide.is-active'), seen = (e) => { const b = e.getBoundingClientRect(); return b.width > 1 && b.height > 1; };
        const text = [...s.querySelectorAll('h2, h3, p, b, strong, input, button')].filter(seen).filter((e) => !e.closest('.live-site, .lab-macbook')).map((e) => e.getBoundingClientRect());
        return JSON.stringify({ top: Math.min(...text.map((b) => b.top)), right: Math.max(...text.map((b) => b.right)), end: Math.max(...text.map((b) => b.bottom)) <= innerHeight || getComputedStyle(s).overflowY === 'auto' }); })()`));
      assert.ok(r.top >= 0 && r.right <= 391 && r.end, `слайд ${n}: ${JSON.stringify(r)}`);
    }
    // 02.01: главная практика была набрана 7-10 пикселями, а дом на слайдах HTML, CSS и JavaScript стоял с ноготь
    assert.deepEqual(await evaluate("[...document.querySelectorAll('.slide.is-active .brief-layout--five :is(label, input, textarea, button, a, em, pre, span, b)')].filter((e) => parseFloat(getComputedStyle(e).fontSize) < 12).map((e) => e.outerHTML.slice(0, 80))"), [], 'промпт читается');
    await evaluate("location.hash = '#slide-13'");
    assert.ok(await waitFor("document.querySelector('.slide.is-active .house-media img')?.getBoundingClientRect().width > 250"), 'дом во всю ширину');
    await evaluate("location.hash = '#slide-19'");
    await waitFor("document.querySelector('.slide.is-active')?.dataset.slide === '19'"); await sleep(500);
    assert.ok(await evaluate(`(() => { const i = document.querySelector('#briefForm [name=theme]'); i.scrollIntoView({ block: 'center' }); const b = i.getBoundingClientRect(); return document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2) === i; })()`), 'в поле «Тема сайта» можно попасть пальцем');
    await evaluate(`location.hash = '#slide-20'`);
    const put = (title) => evaluate(`(() => { const d = new DataTransfer(); d.items.add(new File(['<!doctype html><html><body><h1>${title}</h1></body></html>'], 'index.html', { type: 'text/html' })); const i = document.querySelector('.slide-publish-container input[type=file]'); i.files = d.files; i.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    const link = () => evaluate('document.querySelector("#publishResultLink").href');
    await put('Первый');
    assert.ok(await waitFor('!document.querySelector("#publishSuccessLayer").hidden && document.querySelector("#publishResultLink").href'), 'опубликован');
    const first = await link();
    await evaluate('Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => {} } }); document.querySelector("#publishResultCopyBtn").click()');
    assert.ok(await waitFor('document.querySelector("#publishResultCopyBtn").textContent === "Скопировано"'), 'кнопка отвечает сама');
    await evaluate('document.querySelector("#publishResultResetBtn").click()');
    assert.equal((await fetch(first)).status, 200, 'пока нового нет, прежний открыт');
    await put('Второй');
    assert.ok(await waitFor('/Прежний сайт закрыт/.test(document.querySelector("#publishResultMessage").textContent)'), 'сказано, что с прежним');
    assert.equal((await fetch(first)).status, 404);
    assert.equal((await fetch(await link())).status, 200);
    // 02.01: одна вписанная тема и есть выбранная; «Заполните 4 пункта» ведёт к пропущенному; промпт просит файл, как обещают слайды
    await evaluate(`localStorage.clear()`); await evaluate(`location.hash = '#slide-18'`); await open('/free/01/?r=1#slide-18', { teacher: false });
    await evaluate(`(() => { document.querySelector('#ideaInput').value = 'Барбершоп'; document.querySelector('#addIdea').click(); })()`);
    assert.ok(await waitFor(`document.querySelector('#winnerIdea').textContent === 'Барбершоп' && document.querySelector('#briefForm [name=theme]').value === 'Барбершоп'`), 'единственная тема перешла в промпт');
    await evaluate(`document.querySelectorAll('[data-brief-step]')[4].click(); document.querySelector('#briefNext').click()`);
    assert.ok(await waitFor(`document.querySelectorAll('[data-brief-step]')[1].classList.contains('is-active') || document.querySelectorAll('[data-brief-step]')[1].getAttribute('aria-selected') === 'true'`), 'открыт первый пропущенный пункт');
    assert.match(await evaluate(`document.querySelector('#livePrompt').textContent`), /Приложи готовый файл index\.html/);
    // 02.01: счётчик шага виден, надпись внутри кнопки; «Промпт готов» подводит к «Скопировать промпт»; своя тема остаётся после обновления страницы
    await evaluate(`location.hash = '#slide-19'; document.querySelectorAll('[data-brief-step]')[4].click()`); await sleep(600);
    assert.ok(await evaluate(`(() => { const r = (e) => e.getBoundingClientRect(), [s, p, n] = ['#briefProgress', '#briefPrev', '#briefNext'].map((q) => document.querySelector(q)); return n.textContent === 'К пропущенному пункту' && n.scrollWidth <= n.clientWidth && r(n).right <= innerWidth && r(s).bottom <= r(n).top + 1 && s.scrollWidth <= s.clientWidth && r(p).right <= r(n).left; })()`), 'строка кнопок читается');
    await evaluate(`for (const [n, v] of [['theme', 'Детский барбершоп'], ['audience', 'родители'], ['content', 'цены'], ['look', 'ярко']]) { const i = document.querySelector('#briefForm [name=' + n + ']'); i.value = v; i.dispatchEvent(new Event('input', { bubbles: true })); }`);
    await evaluate(`document.querySelector('#briefNext').click()`);
    assert.ok(await waitFor(`(() => { const b = document.querySelector('#copyPrompt').getBoundingClientRect(); return b.top >= 0 && b.bottom <= innerHeight; })()`), '«Скопировать промпт» на экране');
    await open('/free/01/?r=2#slide-19', { teacher: false });
    assert.equal(await evaluate(`document.querySelector('#briefForm [name=theme]').value`), 'Детский барбершоп', 'тема гостя после обновления страницы');
    // другой показ на том же компьютере: темы, промпта и сайта прежнего гостя нет
    const { code } = await call('POST', '/api/teacher/trial', {});
    await open(`/P/${code.toUpperCase()}`, { teacher: false });
    assert.ok(await waitFor(`document.querySelector('#gName') && document.querySelector('#briefForm [name=theme]').value === '' && !/Барбершоп/.test(document.querySelector('#ideaList').textContent)`, 12000), 'форма нового гостя пустая, код заглавными открыл урок');
    await evaluate('localStorage.clear()');
    assert.deepEqual(errors(), []);
    await open('/p/zzzzzzzz', { teacher: false });
    assert.ok(await waitFor('/Такого урока нет/.test(document.querySelector(".ml-free-wrong")?.textContent || "")'), 'ссылка с ошибкой названа');
  } finally { await wide(); }
});

// 02.01 (платформа глазами ученика): класс с общими компьютерами. «не вы?» одним случайным касанием отвязывало ученика, а кабинет и практика
// оставались за ним; имя и «Перерыв» прежнего ученика висели поверх урока следующего; с «Я онлайн» нельзя было передумать
ui('общий компьютер на уроке: «не вы?» вторым касанием забывает всё; имя и перерыв не чужие; «онлайн» можно поправить кодом с экрана', async () => {
  const att = await import('../../server/services/attendance.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'UI общий компьютер', students: 'Асанова Жылдыз\nБеков Санжар', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  const [a, b] = [/Асанова/, /Беков/].map((re) => g.students.find((s) => re.test(s.fullName)));
  const chip = 'document.querySelector(".att-chip")?.innerText || ""', url = `/js/14/?live=${room.code}`;
  const bind = (pin, device) => evaluate(`fetch('/api/live/${room.code}/beat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: '${pin}', device: '${device}', visible: true }) }).then((r) => r.status)`);
  try {
    await open(url, { teacher: false });
    await evaluate("localStorage.clear(); localStorage.setItem('mlp_device', 'ui-pc-a'); localStorage.setItem('mlp_me', 'chuzhoy'); localStorage.setItem('mlp_acc', 'chuzhoy')");
    assert.equal(await bind(a.pin, 'ui-pc-a'), 200);
    await open(url, { teacher: false });
    assert.ok(await waitFor(`/Асанова/.test(${chip})`), 'узнан первый ученик');
    await tap('[data-a=away]');
    assert.ok(await waitFor('document.querySelector(".att-away")'), 'первый ушёл на перерыв');
    await evaluate("POLL.mine['1:1'] = 2; TYPE.res[0] = { cpm: 90 }; sessionStorage.setItem('ml_type', '{}')"); // голос и «Печатаем код» первого
    // в соседней вкладке вышли и вошёл другой: следующий сигнал уже его
    await bind(b.pin, 'ui-pc-b');
    await evaluate("localStorage.setItem('mlp_device', 'ui-pc-b'); document.dispatchEvent(new Event('visibilitychange'))");
    assert.ok(await waitFor(`/Беков/.test(${chip}) && !/Асанова/.test(${chip}) && !document.querySelector('.att-away')`), 'имя нового, чужого перерыва нет: ' + await evaluate(chip));
    assert.equal(await evaluate("JSON.stringify([POLL.mine, TYPE.res, sessionStorage.getItem('ml_type')])"), '[{},{},null]', 'голос и набор прежнего ученика забыты');
    // двойное касание не отвязывает, раскладка та же
    const box = 'JSON.stringify((({ x, y, width, height }) => [x, y, width, height].map(Math.round))(document.querySelector(".att-chip").getBoundingClientRect()))', was = await evaluate(box);
    await tap('[data-a=me]'); await tap('[data-a=me]');
    assert.match(await evaluate(chip), /Беков[\s\S]*выйти\?/, 'спрашиваем ещё раз');
    assert.equal(await evaluate(box), was, 'плашка не сдвинулась');
    await evaluate("POLL.mine['1:1'] = 2");
    await sleep(700); await tap('[data-a=me]');
    assert.ok(await waitFor('document.querySelector("#attMail")'), 'вход заново');
    assert.equal(await evaluate('JSON.stringify(POLL.mine)'), '{}', 'голос ушедшего не остался');
    assert.deepEqual(await evaluate("['mlp_me', 'mlp_acc', 'mlp_who'].map((k) => localStorage.getItem(k))"), [null, null, null], 'кабинет и практика тоже забыли');
    // «онлайн» в плашке: снова «Где вы на уроке?», и код с экрана для ноутбука
    await evaluate("localStorage.setItem('mlp_device', 'ui-pc-b')");
    await cdp('Network.setExtraHTTPHeaders', { headers: { 'x-real-ip': '95.31.7.7' } }); // телефонный интернет, а не сеть класса
    await bind(b.pin, 'ui-pc-b');
    await open(url, { teacher: false });
    await tap('[data-a=cc]'); await tap('#attCode');
    await evaluate(`document.querySelector('#attCc').value = '${att.classCode(room.code, Math.floor(Date.now() / att.QR_STEP_MS))}'; document.querySelector('#attCcOk').click()`);
    assert.ok(await waitFor(`/в классе/.test(${chip})`), 'отмечен в классе: ' + await evaluate(chip));
    // второе касание двойного нажатия по «Вопрос» попадает в фон окна: оно не закрывается; отдельное касание мимо закрывает
    const beside = async () => { for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x: 4, y: 4, button: 'left', clickCount: 1 }); };
    await tap('[data-a=q]'); await beside();
    assert.ok(await evaluate('!!document.querySelector("#attQText")'), 'окно вопроса осталось');
    await sleep(700); await beside();
    assert.ok(await waitFor('!document.querySelector("#attQText")'), 'касание мимо окна закрывает');
    assert.deepEqual(errors(), []);
  } finally { await cdp('Network.setExtraHTTPHeaders', { headers: {} }); await evaluate('localStorage.clear()'); }
});

// 02.01: презентация дома. Движок не дошёл (обрыв) — на белой странице не было ни слова; пояснение рядом с вопросом называло ответ до нажатия;
// телефон боком: панель закрывала низ слайда, прокрутить было нельзя
ui('презентация дома: обрыв назван, пояснение вопроса после ответа, телефон боком прокручивается', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI дома', students: 'Домашов Тилек', position: 'js/14' });
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${room.code}/go`, { state: { slide: 0 } });
  await call('POST', `/api/live/${room.code}/mode`, { mode: 'free' });
  const url = `/js/14/?live=${room.code}`, text = '(document.querySelector("#selfText")?.innerText || "")';
  try {
    await open(url, { teacher: false });
    await evaluate(`localStorage.clear(); localStorage.setItem('mlp_device', 'ui-doma'); fetch('/api/live/${room.code}/beat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: '${g.students[0].pin}', device: 'ui-doma', visible: true }) })`);
    await cdp('Network.setBlockedURLs', { urls: ['*engine/engine.js*'] });
    await open(url, { teacher: false });
    assert.ok(await waitFor('/Урок не загрузился/.test(document.body.innerText) && !!document.querySelector("#boot button")'), 'сказано, что делать');
    await cdp('Network.setBlockedURLs', { urls: [] });
    await open(url + '&r=1#2', { teacher: false }); // другой адрес: смена одного «#» страницу не открывает заново
    assert.ok(await waitFor(`document.body.classList.contains('self-mode') && ${text}.length > 10`), 'ученик листает сам');
    const why = 'slides[current].self.split(/[.\\n]/)[0].replace(/`/g, "")';
    assert.equal(await evaluate(`${text}.includes(${why})`), false, 'до ответа пояснения нет');
    await tap('.answer-option');
    assert.ok(await waitFor(`${text}.includes(${why})`), 'после ответа есть');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 740, height: 360, deviceScaleFactor: 2, mobile: true });
    assert.ok(await waitFor('document.body.classList.contains("m-flow")'), 'боком тот же столбик');
  } finally { await cdp('Network.setBlockedURLs', { urls: [] }); await cdp('Emulation.clearDeviceMetricsOverride'); await evaluate('localStorage.clear()'); }
});

// 22.12 (SPEC.md §7.35; Кирилл: «у саппорта что бы отображалось что вот какие студенты были на урооке и он проерял и поддтверждал
// правильно ли работает система»): кабинет саппорта — «Проверить посещаемость»; «Исправить» с причиной из окна, «Всё верно».
// Заодно окно подтверждения: до 22.12 оно убиралось раньше, чем прочитана причина, и ручная отметка уходила пустой
ui('саппорт проверяет посещаемость: ученики урока, «Исправить» с причиной, «Всё верно»; с телефона без прокрутки вбок', async () => {
  const staff = await import('../../server/services/staff.js');
  const groups = await import('../../server/services/groups.js');
  const { getDb } = await import('../../server/db.js');
  const db = await getDb();
  const sup = await staff.create({ name: 'Саппорт Проверкин', login: 'ui-support', role: 'support' });
  const g = await call('POST', '/api/teacher/groups', { title: 'UI посещаемость', students: 'Пропускова Айсулуу\nХодоков Бакыт', position: 'js/14' });
  await groups.setSupport(g.id, sup.id);
  const t0 = Date.now() - 2 * 864e5, miss = g.students.find((x) => /Пропускова/.test(x.fullName));
  await db.run('UPDATE students SET created_at = ? WHERE group_id = ?', [t0 - 30 * 864e5, g.id]);
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['ui-chk', 'r-ui-chk', g.id, 'js/14', t0, t0 + 80 * 60_000, t0 + 80 * 60_000]);
  const saved = cookie;
  try {
    await call('POST', '/api/teacher/login', { login: 'ui-support', password: sup.password });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
    await open('/teacher/?sup');
    assert.ok(await waitFor('/Проверить посещаемость · 1/.test(document.querySelector(".ac-card h3")?.textContent || "") && document.querySelector(".ac-lesson[open]")'), 'урок на проверке, раскрыт');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".ac-lesson[open] .ac-row")].map((r) => [r.querySelector(".ac-name").textContent, r.querySelector(".ac-seen .pill").textContent])'),
      [['Пропускова Айсулуу', 'не был'], ['Ходоков Бакыт', 'не был']], 'каждый ученик — как решила система');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'с телефона без прокрутки вбок');
    await evaluate('[...document.querySelectorAll("[data-fix]")].find((b) => /Пропускова/.test(b.dataset.name)).click()');
    assert.ok(await waitFor('document.getElementById("acWhy")'), 'окно «Исправить»');
    await evaluate('document.querySelector("input[name=acFix][value=class]").click(); document.getElementById("acWhy").value = "была в классе, сел телефон"; [...document.querySelectorAll(".overlay button")].find((b) => b.textContent === "Исправить").click()');
    assert.ok(await waitFor('/не был → в классе/.test(document.querySelector(".ac-lesson[open]")?.textContent || "")'), 'исправлено: было → стало');
    assert.equal((await db.get("SELECT reason FROM attendance_marks WHERE meeting_id = 'ui-chk' AND student_id = ?", [miss.id]))?.reason, 'была в классе, сел телефон', 'причина из окна дошла до сервера');
    await evaluate('document.querySelector(".ac-lesson[open] [data-confirm]").click()');
    assert.ok(await waitFor('/Все уроки за две недели проверены/.test(document.querySelector(".ac-card")?.textContent || "") && /Проверено: 1/.test(document.querySelector(".ac-card").textContent)'), '«Всё верно» — урок в «Проверено»');
    assert.deepEqual(errors(), []);
  } finally {
    cookie = saved;
    await cdp('Emulation.clearDeviceMetricsOverride');
  }
});

// 23.11 (docs/TZ.md часть 2): кабинет ученика по личной ссылке — следующий шаг, мои уроки с действиями, сдать ДЗ, «Не смогу быть»;
// устройство запоминает ссылку — дальше просто /me/; с телефона без прокрутки вбок.
// 24.11 (docs/UX.md §5щ): первый экран телефона (390×664, как в Safari с панелями) — цель, дом и одна яркая кнопка следующего шага;
// остальные шаги — «Что ещё сделать»; урок — строка, по нажатию шаги и материалы; «Не смогу быть» — у следующего урока; урок идёт — «Войти на урок»
test('кабинет ученика: меню разделов, главная с целью и путём к заработку, «Путь» по программе, уроки (повторить, запись, тест, ДЗ), сдать ДЗ, «Не смогу быть», «Задания», «Профиль», урок идёт, запоминает ссылку', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI кабинет ученика', students: 'Асанова Алина', position: 'js/14' });
  const { hhmm } = await import('../../server/services/attendance.js');
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hhmm(Date.now() + 3 * 3600_000) })) });
  const { getDb } = await import('../../server/db.js');
  const db = await getDb();
  await db.run('UPDATE group_lessons SET at = ? WHERE group_id = ?', [Date.now() - 10 * 864e5, g.id]);
  const room = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  const t0 = Date.now() - 26 * 3600_000;
  await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', ['ui-cab', room.code, g.id, 'js/14', t0, t0 + 80 * 60_000, t0 + 80 * 60_000]);
  await call('POST', `/api/teacher/groups/${g.id}/lessons/js/14/recording`, { part: 1, url: 'https://youtu.be/AAAAAAAAAAA' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 664, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path, { teacher: false });
    assert.ok(await waitFor('document.querySelector(".me-home .me-do") && document.querySelector(".me-prog")'), 'главная: урок и уроки курса');
    // главная без карточек (docs/UX.md §5д2): четыре вещи — дело, уроки, картинка цели, следующий урок; расписания и списка заданий на ней нет
    // 02.01 (docs/UX.md §5з79): в сцене одно дело. После урока #14 «Сегодня» зовёт на его тест, ниже шаги этого урока
    assert.deepEqual(await evaluate('[document.querySelectorAll(".me-page .me-card, .me-sched, .me-todo").length, document.querySelector(".me-do .me-label").textContent.slice(0, 14), document.querySelector(".me-do h2").textContent, [...document.querySelectorAll(".me-track b")].map((x) => x.textContent)]'), [0, 'JavaScript #14', 'Пройдите тест', ['Урок', 'Тест', 'Домашнее', 'Дополнительное', 'Следующий урок']], 'на главной нет карточек, расписания и списка заданий: одно дело и дорожка');
    // полоса меню (docs/UX.md §5д2): по центру три раздела, текущий отмечен, у «Заданий» — сколько их; справа в одном стиле — дни подряд, уведомления, смена темы, профиль
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".me-nav a")].map((a) => a.querySelector("span").textContent)'), ['Сегодня', 'Путь', 'Задания', 'Рейтинг', 'Тренажёр', 'Батлы', 'Печать кода'], 'меню: семь разделов (docs/UX.md §5з46)');
    // на телефоне меню панелью у нижнего края: «Батлов» в ней нет, «Тренажёр» подписан «Практика»
    assert.deepEqual(await evaluate('(() => { const v = [...document.querySelectorAll(".me-nav a")].filter((a) => getComputedStyle(a).display !== "none"), n = document.querySelector(".me-nav").getBoundingClientRect(); return [v.map((a) => [...a.querySelectorAll("span:not(.me-badge)")].find((x) => getComputedStyle(x).display !== "none").textContent), getComputedStyle(document.querySelector(".me-nav")).position, Math.round(innerHeight - n.bottom)]; })()'), [['Сегодня', 'Путь', 'Задания', 'Рейтинг', 'Практика'], 'fixed', 0], 'телефон: панель снизу из пяти пунктов');
    assert.match(await evaluate('getComputedStyle(document.getElementById("app")).backgroundImage'), /gradient/, 'на «Сегодня» небо');
    assert.ok(await evaluate('(() => { const t = [...document.querySelectorAll(".me-side > *")]; return !!document.querySelector(".me-side .me-streak") && !!document.querySelector("#bellBtn") && !!document.querySelector("#themeBtn") && /Асанова/.test(document.querySelector(".me-side a.me-ava").getAttribute("aria-label")) && t.every((e) => Math.round(e.getBoundingClientRect().height) === 44) && t.at(-1).getBoundingClientRect().right <= innerWidth; })()'), 'справа в полосе: дни подряд, уведомления, смена темы, профиль — одной высоты 44 и помещаются в строку');
    // уведомления — из того, что кабинет уже знает: следующий урок и несданное
    await tap('#bellBtn');
    assert.ok(await waitFor('document.querySelector("#notes").matches(":popover-open") && /Следующий урок/.test(document.querySelector("#notes").textContent) && /Тест: JavaScript #14/.test(document.querySelector("#notes").textContent)'), 'колокольчик: следующий урок и несданный тест');
    await evaluate('document.querySelector("#notes").hidePopover()');
    // смена темы: переключается сразу и запоминается на устройстве
    const was = await evaluate('document.documentElement.classList.contains("dark") ? "dark" : "light"');
    await tap('#themeBtn');
    assert.ok(await waitFor(`document.documentElement.classList.contains("${was === 'dark' ? 'light' : 'dark'}") && !document.documentElement.classList.contains("${was}") && localStorage.getItem("ml_theme") === "${was === 'dark' ? 'light' : 'dark'}"`), 'тема сменилась и запомнена');
    // 02.12 (Кирилл: «чтобы нельзя было безостановочно менять тему… баловаться начинают»; docs/UX.md §5з44): пауза между сменами.
    // Второе нажатие сразу не срабатывает, кнопка на это время бледная; после паузы тема меняется снова
    await tap('#themeBtn');
    assert.deepEqual(await evaluate(`[document.documentElement.classList.contains("${was}"), document.documentElement.classList.contains("theme-wait"), Number(getComputedStyle(document.querySelector("#themeBtn")).opacity) < 1]`), [false, true, true], 'второе нажатие сразу: тема та же, кнопка бледная');
    assert.ok(await waitFor('!document.documentElement.classList.contains("theme-wait")', 6000), 'пауза кончилась');
    await tap('#themeBtn');
    assert.ok(await waitFor(`document.documentElement.classList.contains("${was}")`), 'после паузы тема меняется снова');
    await evaluate('localStorage.removeItem("ml_theme"); scrollTo(0, 0)');
    assert.ok(await evaluate('document.querySelector(".me-nav a[aria-current] span").textContent === "Сегодня" && Number(document.querySelector(".me-nav .me-badge").textContent) >= 2'), 'текущий раздел отмечен; у «Заданий» число несделанных');
    assert.ok(await evaluate('[...document.querySelectorAll(".me-nav a")].filter((a) => getComputedStyle(a).display !== "none").every((a) => a.getBoundingClientRect().height >= 44)'), 'пункты меню — не ниже 44');
    // слева в сцене дело и его кнопка; до начала урока «Подключиться к уроку» не нажимается (тест «„Сегодня“ ведёт по шагам»)
    const join = 'document.querySelector(".me-do .action")';
    assert.ok(await evaluate(`${join}.getBoundingClientRect().bottom <= innerHeight`), 'кнопка дела — на первом экране');
    const bright = '[...document.querySelectorAll(".me .action:not(.secondary)")].filter((e) => e.offsetParent).length';
    assert.equal(await evaluate(bright), 1, 'яркая кнопка одна');
    assert.deepEqual(await evaluate(`[${join}.textContent, ${join}.getAttribute("href"), document.querySelector(".me-track .me-link").textContent]`), ['Пройти тест', `/quiz/?lesson=js/14&g=${room.code}&me=1`, 'Не смогу быть'], 'тест урока; у следующего урока «Не смогу быть»');
    // живая главная (docs/UX.md §5д2): плывущие облака, картинки глав над дорожкой; движение останавливается кнопкой, выбор запоминается
    assert.ok(await evaluate('(() => { const pics = [...document.querySelectorAll(".me-segs .me-seg-pic svg.house")].map((e) => Number(/этап (\\d+) из 200/.exec(e.getAttribute("aria-label"))[1])); return !document.querySelector("#cd, .me-cd") && document.querySelectorAll(".me-fx .cl").length === 3 && pics.length === 4 && pics.every((v, i) => !i || v > pics[i - 1]) && pics[3] === 200 && !!document.querySelector(".me-do-head svg.me-isl"); })()'), 'отсчёта времени на главной нет; в небе облака; у урока участок с флажком; над дорожкой у каждого блока — картинка цели на конец блока, как у глав «Пути»');
    assert.ok(await evaluate('document.getAnimations().some((a) => a.animationName === "me-bob" && a.playState === "running")'), 'картинка цели в движении');
    await tap('#motionBtn');
    assert.ok(await waitFor('document.getElementById("app").classList.contains("me-still") && localStorage.getItem("mlp_motion") === "off" && document.querySelector("#motionBtn").getAttribute("aria-label") === "Включить движение" && !document.getAnimations().some((a) => /^me-/.test(a.animationName) && a.playState === "running")'), '«Остановить движение»: всё стоит, выбор запомнен');
    await tap('#motionBtn');
    assert.ok(await waitFor('!document.getElementById("app").classList.contains("me-still") && document.querySelector("#motionBtn").getAttribute("aria-label") === "Остановить движение"'), 'движение снова включено');
    await evaluate('scrollTo(0, 0)'); // нажатие прокрутило страницу к кнопке: дальше проверяется первый экран
    assert.deepEqual(await evaluate('(() => { const y = (q) => document.querySelector(q).getBoundingClientRect().top, t = [".me-do", "#scene", ".me-prog"].map(y); return t.every((v, i) => !i || v > t[i - 1]); })()'), true, 'телефон, порядок сверху вниз: урок, картинка цели, уроки курса');
    // 24.11 дом (docs/UX.md §5ч): первое, что видит ученик, — цель и дом на своём этапе; в первый раз стройка проигрывается
    assert.ok(await evaluate('(() => { const y = (q) => document.querySelector(q).getBoundingClientRect(), hi = y(".me-hi"), st = y(".me-do"), b = y("#scene svg.house"); return /,\\s*Алина\\./.test(document.querySelector(".me-hi").innerText) && hi.top >= 0 && hi.bottom <= st.top && /^\\d+\\s+из 88 уроков пройдено/.test(document.querySelector(".me-count").innerText) && document.querySelectorAll(".me-segs i").length === 4 && document.querySelector(".me-sky").contains(document.querySelector("#scene")) && document.querySelector(".me-sky").contains(document.querySelector(".me-do")) && b.top < innerHeight && b.width > 280; })()'), 'первый экран: приветствие по имени и урок; в той же сцене начинается картинка цели; под сценой — сколько уроков пройдено и дорожка из четырёх блоков');
    // главная говорит, где ученик на пути к работе, с которой на цель можно заработать: что уже умеет и какая ступень следующая
    assert.ok(await evaluate('/^Через \\d+ урок\\S*: \\S/.test(document.querySelector(".me-rise").textContent) && !document.querySelector(".me-earn, .me-lead")'), 'под уроками — одна строка: через сколько уроков следующая ступень работы');
    assert.ok(await evaluate('/Блок\\s2 из 4/.test(document.querySelector(".me-prog").textContent) && document.querySelector(".me-prog a").getAttribute("href") === "/me/path" && !document.querySelector(".me-ring")'), 'где ученик в курсе: идущий блок и ссылка на «Путь»');
    assert.ok(await evaluate('!!document.querySelector("#scene .h-new")'), 'первый вход: стройка проигрывается');
    const mine = await evaluate('Number(/этап (\\d+) из 200/.exec(document.querySelector("#scene svg.house").getAttribute("aria-label"))[1])');
    assert.ok(mine > 60 && mine < 200, 'этап по пройденному группой: ' + mine);
    assert.ok(await evaluate('!document.querySelector(".me-sky .me-stage, .me-sky #peekBtn, .me-sky .me-goal") && document.querySelector(".me-pic").tagName === "BUTTON"'), 'у картинки цели нет подписей (цель, этап, «Заглянуть вперёд»): она сама кнопка, по нажатию окно цели');
    // цель (docs/UX.md §5д2): в сцене вопрос и «Выбрать цель»; выбирают в отдельном окне: три картинки, слова подставляются сами; сцена при выборе не меняется
    assert.equal(await evaluate('document.querySelector("h1").textContent'), 'Ради чего вы учитесь?');
    assert.ok(await evaluate('!document.querySelector("#goalDlg").open && !document.querySelector(".me-sky #goal, .me-sky input[name=kind]") && !document.querySelector("#exForm") && document.querySelector(".me-pill").textContent === "Выбрать цель"'), 'в сцене нет ни поля цели, ни кнопок картинок; у нового ученика под картинкой «Выбрать цель»; поля причины в сцене с делом нет');
    const bandTop = 'Math.round(document.querySelector(".me-band").getBoundingClientRect().top + scrollY)';
    const top0 = await evaluate(bandTop);
    await tap('[data-goal-edit]');
    assert.ok(await waitFor('document.querySelector("#goalDlg").open && document.querySelectorAll("#goalForm input[name=kind]").length === 3 && document.querySelector("#goalForm input[name=kind]:checked").value === "house" && document.querySelector("#goal").placeholder === "Купить дом"'), 'окно цели: три картинки, выбран дом, слова подставлены подсказкой');
    assert.ok(await evaluate('[...document.querySelectorAll(".me-kind")].every((e) => e.getBoundingClientRect().height >= 44 && e.querySelector("svg"))'), 'плитки картинок — с рисунком и не ниже 44');
    assert.equal(await evaluate(bandTop), top0, 'окно цели страницу не сдвигает');
    // машина без своих слов: цель — слова картинки
    await tap('.me-kinds-row .me-kind:nth-child(2)');
    assert.ok(await waitFor('document.querySelector("#goal").placeholder === "Купить машину"'), 'выбрал машину — в поле её слова');
    await evaluate('document.querySelector("#goalForm").requestSubmit()');
    assert.ok(await waitFor(`document.querySelector("h1").textContent === "Купить машину" && !document.querySelector("#goalDlg").open && /^Машина: этап ${mine} из 200/.test(document.querySelector("#scene svg.house").getAttribute("aria-label"))`), 'сохранил: цель «Купить машину», машина на том же этапе, окно закрыто');
    // «Другая цель» своих слов не имеет: без них не сохраняется
    await tap('[data-goal-edit]');
    await waitFor('document.querySelector("#goalDlg").open');
    await tap('.me-kinds-row .me-kind:nth-child(3)');
    await evaluate('(() => { const f = document.querySelector("#goalForm"); f.goal.value = ""; f.requestSubmit(); })()');
    assert.ok(await waitFor('/Напишите цель своими словами/.test(document.querySelector("#goalMsg").textContent) && document.querySelector("#goalDlg").open'), '«Другая цель» без слов — просит написать');
    // свои слова и дом
    await tap('.me-kinds-row .me-kind:nth-child(1)');
    await evaluate('(() => { const f = document.querySelector("#goalForm"); f.goal.value = "Купить дом родителям"; f.requestSubmit(); })()');
    assert.ok(await waitFor(`document.querySelector("h1").textContent === "Купить дом родителям" && /^Дом: этап ${mine} из 200/.test(document.querySelector("#scene svg.house").getAttribute("aria-label")) && !document.querySelector(".me-pill")`), 'свои слова и дом: этап тот же; «Выбрать цель» больше не предлагается');
    assert.equal(await evaluate(bright), 1, 'с целью: яркая кнопка по-прежнему одна');
    // раздел «Путь» (docs/UX.md §5б2): вся программа по порядку, от первого блока к последнему; открывается на «вы здесь»
    await tap('.me-nav a[href="/me/path"]');
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "path" && document.querySelector(".me-nav a[aria-current] span").textContent === "Путь" && /Мои уроки/.test(document.body.innerText)'), 'меню ведёт на «Путь»');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".me-blk h3")].map((e) => e.textContent)'), ['Вёрстка и Git', 'JavaScript и TypeScript', 'React', 'Node.js и NestJS'], 'блоки курса по порядку программы');
    assert.ok(await evaluate('[...document.querySelectorAll(".me-bsec")].every((e) => e.querySelector(":scope > .me-blk") && e.querySelector(":scope > .me-rung").textContent.length > 8) && !document.querySelector(".me-course") && !!document.querySelector(".me-way .me-fx")'), 'у каждого блока — заголовок и ступень заработка; блока «Путь курса» слева нет; небо то же, что на главной (docs/UX.md §5е2)');
    assert.ok(await evaluate('(() => { const rows = [...document.querySelectorAll(".me-way .me-st:not(.me-now) svg.me-isl")], art = rows.map((e) => e.innerHTML.replace(/<g opacity="[.\\d]+">|<\\/g>/g, "")); return rows.length === 87 && rows.every((e) => e.classList.contains("art")) && new Set(art.map((x) => x.replace(/^.*?<\\/polygon>.*?<\\/polygon>.*?<\\/polygon>.*?<\\/polygon>.*?<\\/polygon>.*?<\\/polygon>/, ""))).size === 87; })()'), 'у каждого урока курса — свой значок по теме (кроме следующего урока: у него флажок), все разные');
    assert.ok(await evaluate('(() => { const n = [...document.querySelectorAll(".me-blk-pic svg.house")].map((e) => Number(/этап (\\d+) из 200/.exec(e.getAttribute("aria-label"))[1])); return n.length === 4 && n.every((v, i) => !i || v > n[i - 1]) && n[3] === 200; })()'), 'у каждой главы — картинка цели на конец блока: этап растёт, у последней главы картинка готова');
    assert.ok(await evaluate('![...document.querySelectorAll(".me-more")].some((e) => /пройденные/.test(e.textContent)) && [...document.querySelectorAll(".me-bsec")[0].querySelectorAll(".me-st")].every((e) => e.checkVisibility())'), 'пройденные уроки не свёрнуты: видны все');
    assert.ok(await evaluate('!document.querySelector(".me-step") && !/Следующий шаг/.test(document.querySelector(".me-way").textContent)'), 'карточки «Следующий шаг» на «Пути» нет');
    assert.ok(await evaluate('/это вы уже умеете/.test(document.querySelector(".me-bsec.done > .me-rung").textContent) && /пройдено \\d+ из 30 уроков/.test(document.querySelector(".me-bsec.cur > .me-blk").textContent) && /После блока: .*от 35\\s000\\sсом/.test(document.querySelectorAll(".me-bsec")[2].textContent)'), 'пройденный блок — «это вы уже умеете»; у идущего — сколько пройдено; у следующего — заработок после блока');
    assert.ok(await evaluate('/не обещание/.test(document.querySelector(".me-foot").textContent) && /от 100\\s000\\sсом/.test(document.querySelector(".me-foot").textContent) && /dev\\.kg/.test(document.querySelector(".me-foot").textContent)'), 'под путём — источник, оговорка и ступени после курса');
    assert.ok(await evaluate('(() => { const now = document.querySelector(".me-st.me-now").getBoundingClientRect(); return now.top >= 0 && now.bottom <= innerHeight; })()'), '«Путь» открывается на «вы здесь»: следующий урок на экране');
    assert.deepEqual(await evaluate('(() => { const y = (e) => e.getBoundingClientRect().top, now = y(document.querySelector(".me-st.me-now")), soon = [...document.querySelectorAll(".me-pl.ahead")].filter((e) => e.checkVisibility()); return [y(document.querySelector(".me-l")) < now, soon.length, soon.every((e) => y(e) > now), soon[0]?.querySelector(".me-cap").textContent]; })()'), [true, 3, true, 'JavaScript #16'], 'порядок: прошедшие уроки, «вы здесь», три ближайших урока впереди с названиями');
    assert.ok(await evaluate('(() => { const mid = (e) => { const b = e.getBoundingClientRect(); return b.left + b.width / 2; }, isl = [...document.querySelectorAll(".me-way .me-st:not(.me-now) svg.me-isl")].filter((e) => e.checkVisibility()); return isl.length >= 8 && isl.every((e, i) => !i || Math.abs(mid(e) - mid(isl[i - 1])) > 8); })()'), 'остановки стоят волной, как тропа на карте: соседние не на одной вертикали (§5г2)');
    // 02.01 (Кирилл: «текущий урок в ленте нельзя открыть, как остальные»): сцена текущего урока с кнопкой (§5з86)
    assert.ok(await evaluate('(() => { const e = document.querySelector(".me-now"), b = e.querySelector("a.action"), p = e.getBoundingClientRect(), i = e.querySelector("svg.me-isl").getBoundingClientRect(); return b.textContent === "Открыть урок" && /^\\/me\\/lesson\\//.test(b.getAttribute("href")) && /Следующий урок · /.test(e.textContent) && i.width > 150 && Math.abs(i.left + i.width / 2 - p.left - p.width / 2) < 2; })()'), 'текущий урок: сцена по центру и «Открыть урок»');
    assert.ok(await evaluate('(() => { const gaps = [...document.querySelectorAll(".me-way .me-st:not(.me-now)")].filter((e) => e.checkVisibility()).map((e) => e.querySelector(".me-cap").getBoundingClientRect().left - e.querySelector("svg.me-isl").getBoundingClientRect().right); return gaps.length >= 8 && gaps[0] > 8 && gaps.every((g) => Math.abs(g - gaps[0]) < 1.5) && document.documentElement.scrollWidth <= document.documentElement.clientWidth; })()'), 'подпись идёт сразу за своей остановкой на одном расстоянии; страница не шире экрана');
    // урок — остановка пути: на ней кирпичи несделанных шагов, рядом словами, что осталось; по нажатию — шаги с действиями и материалы
    const card = '[...document.querySelectorAll(".me-l")].find((x) => /JavaScript #14/.test(x.textContent))';
    assert.ok(await waitFor(`${card} && /Повторить урок/.test(${card}.textContent) && ${card}.querySelector("a[href*='youtube.com/watch?v=AAAAAAAAAAA']") && /Тест/.test(${card}.textContent) && ${card}.querySelector("[data-hw]")`), 'у урока: повторить, запись, тест, ДЗ');
    assert.ok(await evaluate(`${card}.dataset.left === "2" && !!${card}.querySelector("summary > svg.me-isl.lesson")`), 'у урока остановка с кирпичами: не сделано два шага (тест и домашнее задание)');
    assert.match(await evaluate('document.querySelector(".me-bar .me-streak")?.innerText || ""'), /1\s*день подряд/, 'первый вход — «1 день подряд» в шапке');
    assert.ok(await evaluate(`!${card}.open && /Осталось: тест, домашнее задание/.test(${card}.querySelector("summary").textContent)`), 'урок свёрнут в строку; что осталось — словами');
    await evaluate(`${card}.querySelector("summary").click()`);
    assert.deepEqual(await evaluate(`[...${card}.querySelectorAll("dt")].map((e) => e.textContent).slice(0, 4)`), ['Урок', 'Тест', 'Домашнее задание', 'Материалы'], 'шаги урока и материалы — всегда в одном порядке');
    assert.ok(await evaluate(`${card}.querySelector("a[href*='p=homework']") && /Открыть задание/.test(${card}.textContent)`), 'задание можно открыть, не начиная сдавать');
    await evaluate(`${card}.open = false`);
    // страница урока (docs/UX.md §5ж2): из раскрытого урока — «Открыть страницу урока»; на ней запись в своём плеере, презентация и практика на автопроверку
    assert.ok(await evaluate(`${card}.querySelector('summary a.me-open[href="/me/lesson/js/14"]')?.textContent === "Открыть урок"`), 'у урока в строке — кнопка «Открыть урок»');
    await evaluate('location.hash = "#/lesson/js/14"');
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "lesson" && /DOM: поиск элементов/.test(document.querySelector(".me-lp h1").textContent) && document.querySelector(".me-nav a[aria-current] span").textContent === "Путь"'), 'страница урока открыта; в меню отмечен «Путь»');
    assert.ok(await evaluate('/vi\\/AAAAAAAAAAA\\//.test(document.querySelector(".me-yt-poster").style.backgroundImage) && !document.querySelector(".me-yt iframe") && document.querySelector(".me-yt-bar").hidden'), 'запись: до нажатия — заставка, YouTube не подключён');
    assert.ok(await evaluate('/^\\/js\\/14\\/\\?live=/.test(document.querySelector(".me-lp-acts .action").getAttribute("href")) && document.querySelector(".me-lp-acts .action").textContent === "Открыть презентацию"'), 'презентация в шаге «Урок»');
    // 02.12 (Кирилл: «чтобы ученик мог спокойно сдать дз… текст плохо читается»; docs/UX.md §5з49): каждая практика одной карточкой:
    // что сделать, что сдано, как сдать (в браузере или архивом с компьютера)
    // 22.12 (SPEC.md §7.35; Кирилл: «пусть тестирование будет обязательным и будет открывать доступ к дз»): до теста на все верные
    // домашнее задание закрыто, вместо него — ссылка на тест из кабинета; самостоятельное с урока сдаётся сразу
    assert.ok(await waitFor('/Откроется, когда ответите верно на все вопросы теста/.test(document.getElementById("lpHw")?.textContent || "") && !document.querySelector("#lpHw .me-job-steps") && document.querySelector("#lpParts [data-part=joint] input[data-send=joint]") && document.querySelectorAll("#lpParts .me-part").length === 2'), 'до теста: ДЗ закрыто, задания с урока на месте');
    assert.match(await evaluate('document.querySelector("#lpTest a.action").getAttribute("href")'), /^\/quiz\/\?lesson=js\/14&g=[a-z0-9]+&me=1$/, 'шаг «Тест»: ссылка на тест урока, ученик уже известен');
    assert.equal((await fetch(base + '/api/me/' + link.token + '/homework/js/14/homework.zip')).status, 403, 'архив ДЗ до теста не отдаётся');
    { // тест урока на все верные — через сервер, как со страницы теста из кабинета
      const { loadBank, correctSet } = await import('../../engine/lessons.js');
      const bank = loadBank().byId['js/14'];
      const s0 = await call('POST', '/api/lesson/start', { lessonId: 'js/14', me: link.token, device: 'ui-cab-dev' });
      const tk = { 'x-attempt-token': s0.token };
      for (const q of (await call('GET', '/api/lesson/state', undefined, tk)).questions) {
        const orig = bank.questions.find((x) => x.id === q.id);
        await call('PUT', '/api/lesson/answer', { id: q.id, choice: correctSet(orig).map((i) => q.options.indexOf(orig.options[i])) }, tk);
      }
      await call('POST', '/api/lesson/finish', {}, tk);
      assert.equal((await call('GET', '/api/me/' + link.token + '/work/js/14')).test.ok, true, 'тест урока сдан на все верные');
    }
    await sleep(1100); // два события возвращения подряд страница считает одним
    await evaluate('dispatchEvent(new Event("focus"))'); // тест прошёл в соседней вкладке и вернулся: без перезагрузки
    assert.ok(await waitFor('document.querySelector(".me-track [aria-current]")?.innerText.includes("Самостоятельное")'), 'дорожка уже показывает следующий шаг');
    assert.ok(await waitFor('document.querySelector("#lpHw .me-job-steps li") && document.querySelectorAll("#lpParts .me-part").length === 2'), 'после теста: домашнее задание открылось');
    // на странице урока сами стоят: окно видео, задания для скачивания и описание домашнего задания (тема и шаги)
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#lpHw .me-job-steps li")].length'), 9, 'шаги домашнего задания');
    // 22.12: файлы ДЗ — с сервера, только после теста (в выдаче сайта их нет); самостоятельное: скачать, в браузере, сдать архивом или файлами
    assert.deepEqual(await evaluate('[...document.querySelectorAll("#lpProject a, #lpParts a, #lpHw a")].map((a) => a.getAttribute("href"))'), ['/project/?l=js/14', '/practice/?l=js/14&p=joint&me=1', '/js/14/materials/joint.zip', '/practice/?l=js/14&p=solo&me=1', '/js/14/materials/solo.zip', '/practice/?l=js/14&p=homework&me=1', `/api/me/${link.token}/homework/js/14/homework.zip`], 'у каждой практики два пути: в браузере и файлы для своего редактора');
    assert.ok(await evaluate('["joint", "homework", "solo"].every((p) => document.querySelector(`input[data-send=${p}][multiple]`) && document.querySelector(`input[data-send=${p}][webkitdirectory]`))'), 'все задания сдаются файлами, архивом или папкой');
    // 02.01 (docs/UX.md §5з80; Кирилл: «что бы на каждом этапе не было пересечения с другими этапами»): открыт ровно один шаг, текущий;
    // нажали другую остановку: виден только он, а яркая кнопка одна и ведёт к текущему
    const steps = () => evaluate('({ open: [...document.querySelectorAll("[data-for]")].filter((x) => x.getClientRects().length).map((x) => x.dataset.for), on: document.querySelector("[data-step][aria-pressed=true]").dataset.step, bright: [...document.querySelectorAll(".me-lp .action:not(.secondary)")].filter((x) => x.getClientRects().length).map((x) => x.textContent) })');
    assert.deepEqual(await steps(), { open: ['test'], on: 'test', bright: ['Перейти'] }, 'страница не прыгает: сделанный шаг на месте, дальше зовёт кнопка');
    await tap('#lpNext .action');
    assert.deepEqual(await steps(), { open: ['joint solo', 'joint'], on: 'joint', bright: ['Делать в браузере'] }, 'сейчас самостоятельное: видно только оно');
    for (const [k, open] of [['lesson', ['lesson']], ['test', ['test']], ['homework', ['homework']], ['solo', ['joint solo', 'solo']]]) {
      await tap(`.me-track [data-step=${k}]`);
      assert.deepEqual(await steps(), { open, on: k, bright: ['Перейти'] }, 'шаг ' + k);
    }
    await tap('#lpNext .action');
    assert.equal((await steps()).on, 'joint', '«Перейти» открывает текущий шаг');
    await tap('.me-track [data-step=homework]');
    assert.ok(await evaluate('/меню кафе/i.test(document.querySelector(".me-job-title").textContent) && document.querySelector(".me-job-steps li").textContent === "Название кафе"'), 'домашнее задание: тема, что сделать, шаги');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты страницы урока');
    await tap('.me-track [data-step=lesson]');
    await tap('.me-yt-poster');
    assert.ok(await waitFor('/youtube-nocookie\\.com\\/embed\\/AAAAAAAAAAA\\?autoplay=1&controls=[01]/.test(document.querySelector(".me-yt iframe")?.src || "")'), 'по нажатию — ролик YouTube в рамке без cookie');
    assert.equal(await evaluate('document.querySelector(".me-yt iframe").referrerPolicy'), 'strict-origin-when-cross-origin', 'рамка плеера сообщает YouTube только сайт (без пути и ключа): иначе ролик не показывается, ошибка 153');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'страница урока — без прокрутки вбок');
    // 02.01: «назад» со страницы урока — туда же, где был: урок раскрыт, прокрутка на месте
    await evaluate('history.back()');
    assert.ok(await waitFor(`document.getElementById("app").dataset.view === "path" && ${card}`), '«назад» со страницы урока — на «Путь»');
    await evaluate(`scrollTo(0, 900); ${card}.open = true; ${card}.querySelector("summary a.me-open").click()`);
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "lesson"'));
    await evaluate('history.back()');
    assert.ok(await waitFor(`document.getElementById("app").dataset.view === "path" && ${card}.open && Math.abs(scrollY - 900) < 60`), 'то же место «Пути»');
    await evaluate(`${card}.open = false`);
    // открыть можно любой урок: строка урока без своих данных (пройден до платформы или ещё впереди) — ссылка на его страницу с презентацией и шпаргалкой
    assert.ok(await evaluate('(() => { const rows = [...document.querySelectorAll(".me-pl")]; return rows.length > 10 && rows.every((e) => { const b = e.querySelector("a.me-open"); return b && b.textContent === "Открыть урок" && /^\\/me\\/lesson\\/[a-z]+\\/\\d+$/.test(b.getAttribute("href")) && (!b.checkVisibility() || b.getBoundingClientRect().height >= 44); }); })()'), 'у каждого урока без данных — кнопка «Открыть урок» на его страницу, не ниже 44');
    await evaluate('location.hash = "#/lesson/html/03"');
    // 02.12 (Кирилл по снимку «Урок открывается по ссылке от преподавателя»): урок без занятия на платформе открывается с кодом группы
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "lesson" && /Контент/.test(document.querySelector(".me-lp h1").textContent) && /^\\/html\\/03\\/\\?live=[a-z0-9]+$/.test(document.querySelector(".me-lp-acts .action").getAttribute("href")) && /записи нет/.test(document.querySelector(".me-lp-novid").textContent)'), 'урок без занятия на платформе: презентация с кодом группы; записи нет одной строкой');
    assert.ok(await waitFor('/Откроется, когда ответите верно на все вопросы теста/.test(document.getElementById("lpHw")?.textContent || "") && /lesson=html\\/03/.test(document.querySelector("#lpTest a.action")?.getAttribute("href") || "")'), 'и у такого урока ДЗ откроется после его теста (22.12)');
    await evaluate('history.back()');
    assert.ok(await waitFor(`document.getElementById("app").dataset.view === "path" && ${card}`), 'снова «Путь»');
    // домашнее задание сдают из раздела «Задания»: оттуда → «Путь», урок раскрыт, выбор архива
    await tap('.me-nav a[href="/me/"]');
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "home" && document.querySelector(".me-do") && document.querySelectorAll("#scene .h-new").length < 5'), 'вернулись на главную: стройка заново не проигрывается, самое большее новая деталь за сданный выше тест');
    await tap('.me-nav a[href="/me/tasks"]');
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "tasks" && [...document.querySelectorAll(".me-task")].some((x) => /Домашнее задание: JavaScript #14/.test(x.textContent))'), 'раздел «Задания»: домашнее задание урока на месте');
    await evaluate('[...document.querySelectorAll(".me-task")].find((x) => /Домашнее задание: JavaScript #14/.test(x.textContent)).querySelector("[data-hw]").click()');
    assert.ok(await waitFor(`document.getElementById("app").dataset.view === "lesson" && location.pathname === "/me/lesson/js/14" && document.querySelector("#lpHw input[type=file]") && !document.querySelector("#lpHw").hidden`), 'сдать ДЗ: страница урока, открыт шаг «Домашнее»');
    await evaluate('location.hash = "#/path"');
    assert.ok(await waitFor(`document.getElementById("app").dataset.view === "path" && ${card}`), 'снова «Путь»');
    // «Не смогу быть» — у следующего урока: поле причины открывается на месте
    // страница плавно едет к раскрытому уроку: нажимать можно, когда прокрутка остановилась (иначе нажатие попадает мимо)
    await evaluate('new Promise((r) => { let y = scrollY, n = 0; const t = setInterval(() => { if (scrollY === y) { if (++n > 4) { clearInterval(t); r(1); } } else { y = scrollY; n = 0; } }, 60); })');
    assert.ok(await evaluate('document.querySelector("#exForm").hidden'), 'поле причины скрыто, пока не нажали');
    await tap('[data-excuse]');
    assert.ok(await waitFor('!document.querySelector("#exForm").hidden && document.activeElement === document.querySelector("#exForm").reason'), 'поле причины открыто, курсор в нём');
    await evaluate('(() => { const f = document.querySelector("#exForm"); f.reason.value = "Заболел"; f.requestSubmit(); })()');
    assert.ok(await waitFor('/Отправлено/.test(document.querySelector("#exMsg").textContent) && !document.querySelector("#exForm input") && document.querySelector("[data-excuse]").hidden'), '«Не смогу быть» — отправлено, поле убрано');
    // раздел «Задания»: все несделанные шаги, яркая кнопка одна — у первого
    await tap('.me-nav a[href="/me/tasks"]');
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "tasks" && document.querySelectorAll(".me-task").length === Number(document.querySelector(".me-nav .me-badge").textContent)'), '«Задания»: столько строк, сколько в числе у пункта меню');
    assert.ok(await evaluate('document.querySelectorAll(".me-task .action:not(.secondary)").length === 1 && /JavaScript #14/.test(document.querySelector(".me-task").textContent)'), 'первое задание — следующий шаг, яркая кнопка одна');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты «Заданий»');
    // раздел «Профиль»: кто, группа, прогресс
    await tap('.me-side a[href="/me/profile"]');
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "profile" && /Асанова Алина/.test(document.querySelector(".me-head").textContent) && /UI кабинет ученика/.test(document.querySelector(".me-head").textContent) && document.querySelectorAll(".me-kpi").length === 2'), '«Профиль»: ученик, группа, посещаемость и тесты');
    assert.ok(await evaluate('/Моя цель\\s*Купить дом родителям/.test(document.querySelector(".me-prof").textContent) && !!document.querySelector(".me-prof [data-goal-edit]") && !!document.querySelector("#goalDlg")'), '«Профиль»: цель и «Изменить» (то же окно цели)');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты «Профиля»');
    await evaluate('history.back(); history.back()'); // кнопка «назад» ходит по разделам
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "path"'), '«назад» из «Профиля» через «Задания» — на «Путь»');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты «Пути» (урок раскрыт)');
    await tap('.me-nav a[href="/me/"]');
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "home" && document.querySelector("[data-goal-edit]")'), 'снова главная');
    assert.equal(await evaluate('document.querySelector(".me-track .me-link").textContent'), 'Вы предупредили, что вас не будет', 'отправленная причина не забыта (02.01)');
    // цель и картинку можно сменить позже: «Изменить» → то же окно
    await tap('[data-goal-edit]');
    assert.ok(await waitFor('document.querySelector("#goalDlg").open && document.querySelectorAll("#goalForm input[name=kind]").length === 3 && document.querySelector("#goalForm input[name=kind]:checked").value === "house" && document.querySelector("#goal").value === "Купить дом родителям"'), 'окно цели — три картинки, выбран дом, слова на месте');
    await tap('.me-kinds-row .me-kind:nth-child(2)');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".me .action, .me-link, .me-pill, .me summary, .me-rep a")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.textContent.trim().slice(0, 30) + " · " + Math.round(e.getBoundingClientRect().height))'), [], 'кнопки, ссылки и строки — не ниже 44');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты кабинета ученика: одно семейство, размеры из шкалы');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'с телефона — без прокрутки вбок');
    await evaluate('document.querySelector("#goalForm").requestSubmit()');
    assert.ok(await waitFor('document.querySelector("h1").textContent === "Купить дом родителям" && !document.querySelector("#goalDlg").open && /^Машина: /.test(document.querySelector("#scene svg.house").getAttribute("aria-label"))'), 'цель словами та же, картинка — машина, окно закрыто');
    // устройство запомнило ссылку. 22.12: тест урока выше сдан на все верные, этап стройки вырос — новый кирпич один раз покажется
    // при первом входе; при следующем стройка уже не проигрывается
    await cdp('Page.navigate', { url: base + '/me/' });
    assert.ok(await waitFor('document.querySelector("#scene svg.house")'));
    await cdp('Page.navigate', { url: base + '/me/' });
    assert.ok(await waitFor('document.querySelector(".me-do") && /Асанова/.test(document.title) && !document.querySelector(".me-user")'), '/me/ без ссылки — тот же кабинет');
    assert.equal(await evaluate('document.querySelector("h1").textContent'), 'Купить дом родителям', 'цель на месте при следующем входе');
    assert.ok(await evaluate('document.querySelector("#scene svg.house") && !document.querySelector("#scene .h-new")'), 'этап тот же — стройка заново не проигрывается');
    assert.ok(await evaluate('/^Машина: /.test(document.querySelector("#scene svg.house").getAttribute("aria-label")) && !document.querySelector("#goalBox input[name=kind]")'), 'выбранная картинка на месте при следующем входе; выбор не навязывается');
    // урок идёт: в сцене статус «Урок идёт» и включённая «Подключиться к уроку»
    const next = await evaluate('fetch("/api/me/" + localStorage.getItem("mlp_me") + "/cabinet").then((r) => r.json()).then((c) => c.next.path)');
    const code = new URL(base + next).searchParams.get('live');
    await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
    await cdp('Page.navigate', { url: base + '/me/' });
    assert.ok(await waitFor(`${join} && ${join}.textContent === "Подключиться к уроку" && !${join}.disabled`), 'урок идёт — «Подключиться к уроку» включена');
    assert.ok(await evaluate(`${join}.getAttribute("href") === ${JSON.stringify(next)} && /Урок идёт/.test(document.querySelector(".me-do").textContent) && /JavaScript #15/.test(document.querySelector(".me-do h2").textContent) && !document.querySelector(".me-do [data-excuse]")`), 'кнопка ведёт на урок; статус «Урок идёт»; «Не смогу быть» уже не предлагается');
    assert.ok(await evaluate(`${join}.getBoundingClientRect().bottom <= innerHeight`) && await evaluate(bright) === 1, 'урок идёт: кнопка на первом экране, яркая одна');
    // компьютер (docs/UX.md §5з46, 02.12): меню колонкой слева, как у преподавателя, остаётся на месте; урок слева, картинка цели справа от него
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    const wide = await evaluate(`new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => { const y = (q) => document.querySelector(q).getBoundingClientRect(), a = [...document.querySelectorAll(".me-nav a")].map((e) => e.getBoundingClientRect()), st = ${join}.getBoundingClientRect(), pic = y("#scene"), above = y(".me-bar").right <= y(".me-home").left + 1 && y(".me-side").left > y(".me-bar").right && !document.querySelector(".me-user");
      scrollTo(0, 300); requestAnimationFrame(() => requestAnimationFrame(() => r([above, a.length === 7 && a[0].bottom <= a[1].top + 1 && Math.abs(a[0].left - a[6].left) < 1, getComputedStyle(document.querySelector(".me-do")).position, pic.left >= st.right && st.bottom <= 800, Math.round(y(".me-bar").top), document.documentElement.scrollWidth <= document.documentElement.clientWidth]))); })))`);
    assert.deepEqual(wide, [true, true, 'static', true, 12, true], 'компьютер: меню колонкой слева от страницы (семь разделов друг под другом, уведомления и профиль справа вверху, без плашки ученика), на месте при прокрутке с отступом 12; урок на первом экране, картинка цели справа от него; без прокрутки вбок');
    await evaluate('scrollTo(0, 0)');
    await call('POST', `/api/live/${code}/stop`, {});
    assert.deepEqual(errors(), []);
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 23.11 кабинет менеджера; 28.11 записи на пробный нет — записывает CRM (docs/SCENARIOS.md «Пробный урок»): свой логин → «Пробный урок»
// (кто пришёл на показы) и «Ученики»; найти ученика → карточка; с телефона без прокрутки вбок.
// Гость урока группы по QR «Для гостей» — сразу имя и телефон (без вопроса про код); у преподавателя в презентации — кнопка «QR для гостей»
test('менеджер: «Пробный урок» — кто пришёл, найти ученика и карточка; гость по QR — имя и телефон; «QR для гостей» в презентации', { skip: !CHROME && 'нет Chrome' }, async () => {
  const staff = await import('../../server/services/staff.js');
  const m = await staff.create({ name: 'Айгерим Менеджер', login: 'ui-manager', role: 'manager' });
  if (!(await staff.list()).some((x) => x.login === 'ui-trial-teacher')) await staff.create({ name: 'Даулет Пробный', login: 'ui-trial-teacher', role: 'teacher' }); // кому назначить пробный
  const g = await call('POST', '/api/teacher/groups', { title: 'UI пробная', students: 'Сапарова Айым\nТокторов Нурс', position: 'js/14' });
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: '19:00' })) });
  // у преподавателя в презентации — «QR для гостей»: экран с QR
  await open(`/js/14/?live=${seed.code}`);
  assert.ok(await waitFor("getComputedStyle(document.getElementById('guestQrBtn')).display !== 'none'"), 'кнопка «QR для гостей» у преподавателя');
  await evaluate("document.getElementById('guestQrBtn').click()");
  assert.ok(await waitFor("document.querySelector('.mlqr .box svg') && /Подключились гости/.test(document.querySelector('.mlqr').innerText)"), 'экран QR для гостей');
  // 24.11: со второго экрана преподавателя — «QR для гостей на проекторе» (сообщение презентации): убрать и показать снова
  await evaluate(`new BroadcastChannel('ml-presenter').postMessage({ type: 'guestqr', code: ${JSON.stringify(seed.code)} })`);
  assert.ok(await waitFor("!document.querySelector('.mlqr')"), 'второй экран убрал QR гостей');
  await evaluate(`new BroadcastChannel('ml-presenter').postMessage({ type: 'guestqr', code: ${JSON.stringify(seed.code)} })`);
  assert.ok(await waitFor("document.querySelector('.mlqr .box svg')"), 'второй экран показал QR гостей на проекторе');
  // гость по этому QR: сразу имя и телефон; без телефона — нельзя
  await evaluate("localStorage.removeItem('mlp_device')");
  await open(`/js/14/?live=${seed.code}&guest=1`, { teacher: false });
  assert.equal(await evaluate("getComputedStyle(document.getElementById('guestQrBtn')).display"), 'none', 'ученику кнопки нет');
  assert.ok(await waitFor("document.querySelector('#gName') && document.querySelector('#gContact[type=tel]')"), 'сразу имя и телефон');
  assert.equal(await evaluate("!!document.querySelector('#attMail')"), false, 'без вопроса про вход ученика');
  await evaluate("document.querySelector('#gName').value = 'Орлова Мира'; document.querySelector('#gOk').click()");
  assert.ok(await waitFor("/номер/i.test(document.querySelector('#attErr')?.innerText || '')"), 'без телефона — просьба ввести номер');
  await evaluate("document.querySelector('#gContact').value = '0555 987 654'; document.querySelector('#gOk').click()");
  assert.ok(await waitFor("/гость урока/.test(document.querySelector('.att-chip')?.innerText || '')"), 'гость смотрит урок');

  const saved = cookie;
  try {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await cdp('Network.clearBrowserCookies');
    await cdp('Page.navigate', { url: base + '/teacher/' });
    assert.ok(await waitFor('document.querySelector("#loginForm #login")'));
    await evaluate(`(() => { document.querySelector('#login').value = 'ui-manager'; document.querySelector('#pw').value = ${JSON.stringify(m.password)}; document.querySelector('#loginForm').requestSubmit(); })()`);
    // 26.12 (Кирилл: «Надо Сегодня, что бы у всех ролей было»): главная менеджера — «Сегодня», его дела
    assert.ok(await waitFor('document.querySelector("#mgToday #todo .mg-lesson-h")'), 'главная менеджера — «Сегодня» с делами');
    // 26.12, второй проход (Кирилл: «понятно и красиво и что бы не было ничего лишнего»): строка — что сделать, подробность, одна кнопка; строки одной высоты
    assert.equal(await evaluate(`(() => { const r = [...document.querySelectorAll('#todo .td-row')]; return r.length > 0 && r.every((x) => x.querySelectorAll('a.btn').length === 1 && x.querySelector('.mg-who b').textContent.trim() && getComputedStyle(x).borderTopStyle === 'solid') && new Set(r.map((x) => Math.round(x.getBoundingClientRect().height))).size <= 2 && document.documentElement.scrollWidth <= document.documentElement.clientWidth; })()`), true, 'дела: заголовок и одна кнопка, без прокрутки вбок');
    // 24.11, Кирилл: «какого у меня менеджер сидит по адресу /teacher/?» — у менеджера свой адрес; старая ссылка ведёт туда
    assert.equal(await evaluate('location.pathname'), '/manager/', 'менеджер — на /manager/, а не в кабинете преподавателя');
    assert.ok(await evaluate('[...document.querySelectorAll(".shell nav a")].every((a) => new URL(a.href).pathname.startsWith("/manager/"))'), 'меню — по адресу менеджера');
    assert.equal(await evaluate('new URL(document.querySelector(".shell-brand").href).pathname'), '/manager/');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell nav a span")].map((a) => a.innerText.trim())'), ['Сегодня', 'Группы', 'Ученики', 'Пробный', 'Подмены', 'Удержание', 'Отзывы']); // 22.12: группы заводит менеджер; 26.12 «Отзывы» в «Обучении»
    // разделы с подписями, как у владельца (26.12, Кирилл: «структуру надо, как у Владелец»); на телефоне подписи скрыты — читаем текст
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell-group")].map((g) => g.textContent.trim())'), ['Работа', 'Люди', 'Обучение']); // 26.12: «Обучение» — пробные, подмены, удержание
    assert.ok(await evaluate('!!document.querySelector("[data-nav=home][aria-current=page]")'), 'на главной выбрано «Сегодня»');
    // 26.12 (Кирилл: «Создают его в CRM и приходит он из CRM. В LMS просто надо выбрать, кто его проведёт»): пробный из CRM → выбрать, кто проводит
    const trialAt = Date.now() + 86_400_000;
    await (await import('../../server/services/trials.js')).saveSignups([{ id: 'ui-tr-1', name: 'Гость Пробный', phone: '+996700555111', at: trialAt }, { id: 'ui-tr-2', name: 'Гость Второй', phone: '+996700555222', at: trialAt }]);
    await tap('[data-nav=trials]');
    assert.ok(await waitFor('document.querySelector("#trialShows") && !document.querySelector("#trialGo")'), '«Пробный урок» менеджера: пробные; провести урок — не его');
    assert.ok(await waitFor(`/Впереди[\\s\\S]*записались 2/.test(document.querySelector('#trialShows').innerText) && document.querySelector('select[data-at="${trialAt}"]')`), 'пробный из CRM: записались 2 и выбор, кто проводит');
    await evaluate(`(() => { const s = document.querySelector('select[data-at="${trialAt}"]'); s.value = s.options[1].value; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    assert.ok(await waitFor(`!document.querySelector('select[data-at="${trialAt}"]').disabled && /уведомление/.test(document.body.innerText)`), 'сохранено, сказано про уведомление');
    assert.equal(await evaluate(`fetch('/api/manager/trials').then((r) => r.json()).then((d) => !!d.trials.find((x) => x.at === ${trialAt}).teacherId)`), true, 'кто проводит — сохранён');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, '«Пробные уроки» с телефона без прокрутки вбок');
    // 08.12: у менеджера свой колокольчик (ответы учителей о подмене, /api/manager/notices), а не уведомления преподавателя
    assert.equal(await evaluate('!!document.querySelector(".shell-bell")'), true, 'колокольчик менеджера');
    // найти ученика → карточка
    await evaluate("location.hash = '#/students'");
    assert.ok(await waitFor('document.querySelector("#mgPeople")'));
    // 26.12, Кирилл: «у менеджера… как у учителя был поисковик по ученикам а не отдельные» — одно поле, в верхней панели; список один
    assert.equal(await evaluate('document.querySelectorAll("input[type=search]").length'), 1, 'поле поиска одно');
    assert.ok(await waitFor("/Сапарова Айым[\\s\\S]*UI пробная/.test(document.querySelector('#mgFound').textContent) && document.querySelectorAll('#mgFound .mg-lesson-h').length === 1"), 'без запроса — один общий список, у ученика его группа');
    // метки групп и расширенные настройки: «ученики 15 группы и только те, что ходят оффлайн»; порядок по возрасту
    const db = await (await import('../../server/db.js')).getDb();
    await db.run("UPDATE students SET study_mode = 'online', mode_set = 1, birth_date = '2010-03-01' WHERE id = ?", [g.students.find((x) => x.fullName === 'Сапарова Айым').id]);
    await db.run("UPDATE students SET birth_date = '2005-03-01' WHERE id = ?", [g.students.find((x) => x.fullName === 'Токторов Нурс').id]);
    await evaluate('window.__old = 1, location.reload()');
    const names = "[...document.querySelectorAll('#mgFound .mg-name')].map((a) => a.textContent).join()";
    const chip = `#mgGroupsBar [data-group="${g.id}"]`;
    assert.ok(await waitFor(`!window.__old && document.querySelector('${chip}')?.textContent.includes('UI пробная 2')`), 'метка группы с числом учеников');
    assert.equal(await evaluate("document.querySelector('#mgGroupsBar [aria-pressed=true]').textContent.startsWith('Все ученики')"), true, 'сначала выбраны все');
    assert.equal(await evaluate("document.querySelector('#mgMore').open"), false, 'расширенные настройки свёрнуты');
    const place = "(() => { const r = (q) => { const b = document.querySelector(q).getBoundingClientRect(); return [b.left, b.top, b.width].map(Math.round); }; return JSON.stringify([r('#mgFound'), r('#mgMore'), [...document.querySelectorAll('.fchip')].map((x) => Math.round(x.getBoundingClientRect().width))]); })()";
    await evaluate('document.querySelector("main")?.classList.remove("page-in")'); // замер места: без проявления страницы
    const before = await evaluate(place);
    await evaluate(`document.querySelector('${chip}').click()`);
    assert.equal(await evaluate(names), 'Сапарова Айым,Токторов Нурс', 'только эта группа, по алфавиту');
    await evaluate("document.querySelector('#mgMore summary').click()");
    assert.equal(await evaluate(place), before, 'метка и настройки ничего не сдвигают');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'настройки с телефона — без прокрутки вбок');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты: метки и настройки');
    const set = (name, v) => evaluate(`(() => { const s = document.querySelector('#mgMore [name=${name}]'); s.value = '${v}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    await set('sort', 'old');
    assert.equal(await evaluate(names), 'Токторов Нурс,Сапарова Айым', 'сначала старшие');
    await set('mode', 'class');
    assert.equal(await evaluate(names), 'Токторов Нурс', 'группа и только очно');
    assert.equal(await evaluate(place), before, 'выбор настроек ничего не сдвигает');
    await evaluate('document.body.click()');
    assert.equal(await evaluate("document.querySelector('#mgMore').open"), false, 'нажали мимо — настройки закрылись');
    assert.equal(await evaluate('location.pathname + (new URLSearchParams(location.search).get("mode")) + location.hash'), '/manager/studentsclass', 'фильтры в адресе, без «#»');
    // в карточку и обратно: фильтры на месте
    await evaluate("document.querySelector('#mgFound a.mg-name').click()");
    assert.ok(await waitFor("document.querySelector('.mg-back')"), 'карточка');
    await evaluate("document.querySelector('.mg-back').click()");
    assert.ok(await waitFor(`document.querySelector('#mgPeople') && ${names} === 'Токторов Нурс'`), '«← Ученики» — к тем же фильтрам');
    // ищут внутри выбранного; никого нет — «Искать среди всех»
    await evaluate("(() => { const i = document.querySelector('.shell-find-in'); i.value = 'сапар'; i.dispatchEvent(new Event('input')); })()");
    assert.ok(await waitFor("document.querySelector('#mgFound [data-all]')"), 'среди очных её нет');
    await evaluate("document.querySelector('#mgFound [data-all]').click()");
    assert.equal(await evaluate(names), 'Сапарова Айым', 'среди всех нашлась');
    assert.equal(await evaluate("document.querySelector('.shell-find-list').hidden"), true, 'на «Учениках» второго списка под полем нет');
    // на другой странице то же поле — как у учителя: список под полем, Enter — карточка
    await evaluate("location.hash = '#/groups'");
    assert.ok(await waitFor("document.querySelector('#mgGroups') && document.querySelector('.shell-find-in').value === ''"), 'на новой странице поле пустое');
    await evaluate("(() => { const i = document.querySelector('.shell-find-in'); i.value = 'сапар'; i.dispatchEvent(new Event('input')); })()");
    assert.ok(await waitFor("/Сапарова Айым[\\s\\S]*UI пробная[\\s\\S]*из CRM/.test(document.querySelector('.shell-find-list:not([hidden])')?.innerText || '')"), 'найденное под полем');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'список под полем — без прокрутки вбок');
    await evaluate("document.querySelector('.shell-find-in').dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))");
    assert.ok(await waitFor("document.querySelector('.mg-head h1')?.innerText === 'Сапарова Айым'"), 'Enter — карточка');
    await evaluate("location.hash = '#/students'");
    assert.ok(await waitFor('document.querySelector("#mgPeople")'));
    // 24.12, Кирилл (снимок с пустыми полосами): «Что это за полосы сделай что бы красиво было» — скрытый блок не виден
    assert.equal(await evaluate('[...document.querySelectorAll("#mgPeople .pairs-card[hidden]")].filter((s) => s.offsetHeight > 0).length'), 0, 'пустые блоки «Гости», «Ждут группу» скрыты, а не полосы');
    // 24.12, Кирилл: «Надо что бы поиск был и по студентам которые есть в crm» — ученик CRM без аккаунта находится по имени
    await (await import('../../server/services/crm-events.js')).apply('students', 'student.sale', { id: 900301, type: 'student.sale', at: '2026-12-24T01:00:00Z', code: 'Ui3Sr7', name: 'Жылдыз Поискова', phone: null, status: 'paid', reason: null });
    await evaluate("location.reload()");
    assert.ok(await waitFor('document.querySelector("#mgPeople")'));
    await evaluate("(() => { const i = document.querySelector('.shell-find-in'); i.value = 'поиско'; i.dispatchEvent(new Event('input')); })()");
    assert.ok(await waitFor("/Жылдыз Поискова[\\s\\S]*ещё не входил[\\s\\S]*без группы[\\s\\S]*оплачено[\\s\\S]*В группу/.test(document.querySelector('#mgFound').innerText)"), 'поиск находит ученика из CRM');
    // 24.12, Кирилл: «что бы не было никакой активации» — кода для пересылки нет: вход по телефону и 0000
    assert.equal(await evaluate("document.querySelector('#mgFound').innerText.includes('Ui3Sr7')"), false, 'кода в строке нет (26.12)');
    // 26.12, Кирилл: причина закрытого доступа — «при нажатии на иконку»
    await (await import('../../server/services/crm-events.js')).apply('students', 'student.sale.blocked', { id: 900302, type: 'student.sale.blocked', at: '2026-12-24T02:00:00Z', code: 'Ui3Sr7', name: 'Жылдыз Поискова', phone: null, status: 'paid', reason: 'payment_overdue' });
    await evaluate('location.reload()');
    assert.ok(await waitFor("document.querySelector('#mgFound .mg-why')"), 'значок у «доступ закрыт»');
    // 26.12, Кирилл: «Пусть слева будет значок» — значок перед словами
    assert.ok(await evaluate("(() => { const m = document.querySelector('#mgFound .mg-why > summary'), r = document.createRange(); r.selectNodeContents(m.lastChild); return m.querySelector('svg').getBoundingClientRect().right <= r.getBoundingClientRect().left; })()"), 'значок слева от слов');
    const why = "document.querySelector('#mgFound .mg-why > span')", rowH = "Math.round(document.querySelector('#mgFound [data-code]').getBoundingClientRect().height)";
    assert.equal(await evaluate(`${why}.checkVisibility()`), false, 'причина спрятана');
    const iconY = "Math.round(document.querySelector('#mgFound .mg-why svg').getBoundingClientRect().top - document.querySelector('#mgFound [data-code]').getBoundingClientRect().top)";
    const h0 = await evaluate(rowH), y0 = await evaluate(iconY);
    await tap('#mgFound .mg-why > summary');
    assert.ok(await waitFor(`${why}.checkVisibility() && ${why}.textContent === 'Просрочена оплата'`), 'нажали — причина');
    assert.deepEqual([await evaluate(rowH), await evaluate(iconY)], [h0, y0], 'строка не выросла, значок на месте');
    assert.equal(await evaluate(`(() => { const r = ${why}.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; })()`), true, 'причина видна целиком');
    await tap('#mgFound .mg-lesson-h');
    assert.equal(await evaluate(`${why}.checkVisibility()`), false, 'нажали мимо — закрылась');
    await (await import('../../server/services/crm-events.js')).apply('students', 'student.unblocked', { id: 900303, type: 'student.unblocked', at: '2026-12-24T03:00:00Z', code: 'Ui3Sr7', name: 'Жылдыз Поискова', phone: null, status: 'paid', reason: null });
    await evaluate('location.reload()');
    assert.ok(await waitFor("document.querySelector('#mgPeople') && document.querySelector('#mgFound .mg-row')"));
    await evaluate("(() => { const i = document.querySelector('.shell-find-in'); i.value = 'ui проб'; i.dispatchEvent(new Event('input')); })()");
    assert.ok(await waitFor("/Сапарова Айым[\\s\\S]*Токторов Нурс/.test(document.querySelector('#mgFound').innerText)"), 'по названию группы — вся группа');
    await evaluate("(() => { const i = document.querySelector('.shell-find-in'); i.value = 'сапар'; i.dispatchEvent(new Event('input')); })()");
    assert.ok(await waitFor("/Сапарова Айым/.test(document.querySelector('#mgFound').innerText)"), 'нашёл по началу фамилии');
    await evaluate("(() => { const i = document.querySelector('.shell-find-in'); i.value = 'сапар'; i.dispatchEvent(new Event('input')); })()");
    await waitFor("document.querySelector('#mgFound a[href^=\"/manager/students/\"]')");
    await tap('#mgFound a[href^="/manager/students/"]');
    assert.ok(await waitFor("document.querySelector('.mg-head h1')?.innerText === 'Сапарова Айым'"), 'карточка ученика');
    assert.match(await evaluate("document.querySelector('#app').innerText"), /UI пробная[\s\S]*Посещаемость[\s\S]*Учёба[\s\S]*Следующее занятие[\s\S]*Контакты[\s\S]*Данные на/);
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'карточка с телефона — без прокрутки вбок');
    // 24.12, Кирилл: «назначение доп. занятий через менеджера ученику и его подтверждение так же через менеджера»
    await staff.create({ name: 'Доп Преподаватель', login: 'ui-extra-teacher', role: 'teacher' }); // при запуске одного этого теста других преподавателей нет
    await evaluate('location.reload()');
    assert.ok(await waitFor("document.querySelector('#mgExtraAdd')"));
    await tap('#mgExtraAdd');
    assert.ok(await waitFor("document.querySelector('.overlay #exT') && document.querySelector('.overlay select[name=teacherId] option[value]:not([value=\"\"])')"), 'окно доп. занятия с преподавателями');
    await evaluate(`(() => { const f = document.querySelector('.overlay form'); f.date.value = new Date(Date.now() + 2 * 864e5 + 6 * 36e5).toISOString().slice(0, 10); f.time.value = '07:00';
      f.teacherId.selectedIndex = 1; f.place.value = 'online'; f.topic.value = 'Циклы'; })()`);
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor("!document.querySelector('.overlay') && /Циклы[\\s\\S]*назначено/.test(document.querySelector('#mgExtra')?.innerText || '')"), 'доп. занятие в карточке: назначено');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'доп. занятие с телефона — без прокрутки вбок');
    await tap('#mgExtra [data-ex^="cancelled|"]');
    assert.ok(await waitFor("/отменено/.test(document.querySelector('#mgExtra')?.innerText || '')"), 'отменено менеджером');
    // 29.11: перевести в другую группу (окно со списком групп) и отчислить — только с причиной
    await tap('#mgMove');
    assert.ok(await waitFor("document.querySelector('.overlay #mvT') && document.querySelector('.overlay select[name=to] option')"), 'окно перевода со списком групп');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor('/Выберите группу/.test(document.querySelector("#mvErr")?.textContent || "")'), '27.12: группа не выбрана заранее');
    await evaluate("document.querySelector('.overlay select[name=to]').selectedIndex = 1");
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor('/Выберите причину/.test(document.querySelector("#mvErr")?.textContent || "")'), '26.12: без причины не перевести');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'окно перевода с причинами — без прокрутки вбок');
    await tap('.overlay [data-r="0"]');
    await tap('#mgOut');
    assert.ok(await waitFor("document.querySelector('.overlay #lvT')"), 'отчислить — окно «Почему уходит?»');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor('/Выберите причину/.test(document.querySelector("#lvErr")?.textContent || "")'), 'без причины не отчислить');
    assert.equal(await evaluate("!!document.querySelector('.overlay [name=reason][value=freeze]')"), false, '24.12: у заморозки своя кнопка со сроком');
    await tap('.overlay [name=reason][value=money]');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor("/Почему ушёл:[\\s\\S]*Дорого/.test(document.querySelector('.why-card')?.innerText || '') && document.querySelector('#mgBack')"), 'причина в карточке, «Вернуть в группу»');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты: карточка отчисленного');
    await tap('#mgBack');
    assert.ok(await waitFor("document.querySelector('.overlay #bkT')"), '26.12: «Вернуть в группу» — окно с причиной');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor('/Выберите причину/.test(document.querySelector("#bkErr")?.textContent || "")'), 'без причины не вернуть');
    await tap('.overlay [name=reason][value=changed]');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor("document.querySelector('#mgOut') && /Передумал/.test(document.querySelector('.mg-history')?.innerText || '')"), 'вернули, причина в истории');
    // 24.12: заморозка — причина и срок обязательны; в «Истории обучения» строки отчисления, возврата и заморозки; «Разморозить»
    await tap('#mgFreeze');
    assert.ok(await waitFor("document.querySelector('.overlay #fzT')"), 'окно «Заморозить обучение»');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor('/причину/.test(document.querySelector("#fzErr")?.textContent || "")'), 'без причины не заморозить');
    await tap('.overlay [name=why][value=health]');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor('/до какого числа/.test(document.querySelector("#fzErr")?.textContent || "")'), 'без срока не заморозить');
    await evaluate("document.querySelector('.overlay [name=until]').value = document.querySelector('.overlay [name=until]').min");
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor("/Разморозить/.test(document.querySelector('#mgBack')?.textContent || '') && /История обучения[\\s\\S]*Заморозка[\\s\\S]*Возвращён[\\s\\S]*Отчислен/.test(document.querySelector('.mg-history')?.innerText || '')"), 'заморожен, история по датам');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'история обучения с телефона — без прокрутки вбок');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты: история обучения');
    await tap('#mgBack');
    assert.ok(await waitFor("document.querySelector('.overlay [name=reason][value=freeze]:checked')"), 'разморозить: «Заморозка закончилась» уже выбрана');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor("document.querySelector('#mgOut')"), 'разморозили');
    // шрифты кабинета — и на страницах менеджера (docs/UX.md §5з, §5ш): размеры из шкалы, 700 — только заголовки; одна яркая кнопка на экране
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты: карточка ученика у менеджера');
    for (const [page, id] of [['#/', 'todo'], ['#/trials', 'trialPage'], ['#/pay', 'mgRetention'], ['#/groups', 'mgGroups'], ['#/students', 'mgPeople']]) {
      await evaluate(`location.hash = '${page}'`);
      assert.ok(await waitFor(`document.getElementById('${id}') && !document.body.classList.contains('routing')`, 12000), page);
      await evaluate('document.querySelector("main")?.classList.remove("page-in")');
      assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты менеджера на ' + page);
      if (id === 'mgRetention') { // 25.12: у менеджера статистика без денег учителя
        // 26.12: три вопроса сверху вниз; раскрыл группу — внутри старт и ученики
        assert.deepEqual(await evaluate("[...document.querySelectorAll('#mgRetention h2')].map((x) => x.innerText)"), ['Могут уйти', 'Почему уходят', 'Почему переводят', 'Сколько остаётся у учителей']);
        assert.doesNotMatch(await evaluate("document.querySelector('#mgRetention').textContent"), /\d\s*сом|зарплат|undefined|NaN/i, 'в «Удержании» менеджера денег нет');
        await evaluate("document.querySelector('#rtGroups .rt-sum').click()");
        assert.ok(await waitFor("document.querySelector('#rtGroups .rt-d[open] .rt-in [data-start]')?.checkVisibility()"), 'группа раскрылась');
        assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты: группа в «Удержании» раскрыта');
      }
      assert.ok(await evaluate("[...document.querySelectorAll('#app .btn.main')].filter((b) => b.checkVisibility()).length <= 1"), 'одна яркая кнопка на ' + page);
      assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'без прокрутки вбок на ' + page);
    }
    // 22.12, Кирилл: «менеджер имел возможность создания групп и полный контроль»: «Группы» → «Создать группу» с телефона
    await evaluate("location.hash = '#/groups'");
    assert.ok(await waitFor("document.querySelector('#mgNew')"), '«Создать группу»');
    await tap('#mgNew');
    assert.ok(await waitFor("document.querySelector('.overlay #mgNewForm')"), 'окно «Создать группу»');
    await tap('#mgNewForm .action:not(.secondary)');
    assert.ok(await waitFor("/Впишите название/.test(document.querySelector('#ngErr').textContent)"), 'без названия не создать');
    await evaluate(`(() => { const f = document.querySelector('#mgNewForm'); f.title.value = 'UI группа менеджера'; f.slot.value = window.__slot = [...f.slot.options].find((o) => o.value.startsWith('246-17:00@') && !o.disabled).value; })()`); // 26.12: смена и аудитория одним выбором
    // 24.12, Кирилл: «Только ученики из crm могут состоять в группах» — имён списком нет ни при создании, ни на странице группы
    assert.equal(await evaluate("!!document.querySelector('#mgNewForm [name=students]')"), false, 'при создании группы имён не вписывают');
    await tap('#mgNewForm .action:not(.secondary)');
    assert.ok(await waitFor("document.querySelector('#mgGroup') && document.querySelector('#mgTitle').title.value === 'UI группа менеджера' && /Учеников пока нет/.test(document.querySelector('#mgGroup').innerText)"), 'группа создана, её страница');
    assert.equal(await evaluate("!!document.querySelector('#mgGroup textarea')"), false, 'на странице группы имён не вписывают');
    // 25.12: подписи под «Старт группы» и «Учится вместе с» вылезали за край телефона; служебных дат в подсказках нет
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'страница группы с телефона без прокрутки вбок');
    assert.doesNotMatch(await evaluate("document.querySelector('#mgGroup').innerText"), /\(\d\d\.\d\d:/, 'в подсказках нет служебных дат');
    assert.equal(await evaluate("document.querySelector('#mgSched [name=slot]').value === window.__slot"), true, 'расписание и аудитория сохранились');
    assert.ok(await evaluate("[...document.querySelectorAll('#mgSched option')].every((o) => !/занята/.test(o.textContent) || o.disabled)"), 'занятая аудитория не выбирается');
    assert.match(await evaluate("document.querySelector('#mgGroup .mg-head p').textContent"), /окончание \d+ [а-я]+/, 'окончание под названием (старта у новой группы ещё нет)');
    assert.match(await evaluate("document.querySelector('#mgGroup [data-f=lesson] small').textContent"), /^[А-Я][а-я], \d+ [а-я]+, \d\d:\d\d · сдвигается сам$/, 'у следующего урока дата');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'группа без прокрутки вбок на телефоне');
    // 26.12: название группы заголовком, текущий урок виден; преподаватель, расписание и урок сохраняются выбором, ничего не сдвигая
    assert.equal(await evaluate("document.querySelector('#mgGroup h1').textContent"), 'UI группа менеджера', 'название группы');
    assert.match(await evaluate("document.querySelector('#mgPos').selectedOptions[0].text"), /^HTML&CSS #1\. /, 'на каком уроке группа');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты: страница группы');
    assert.equal(await evaluate("document.querySelector('#mgRare').open"), false, 'редкое свёрнуто');
    const redrawn = async (what) => assert.ok(await waitFor("document.querySelector('#mgGroup') && document.querySelector('#mgGroup') !== window.__grp"), what);
    const choose = (sel, value) => evaluate(`(() => { window.__grp = document.querySelector('#mgGroup'); const s = document.querySelector('${sel}'); s.value = '${value}'; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
    // анимация появления страницы (.page-in, 4px) не в счёт
    const rareY = "(document.querySelector('main').classList.remove('page-in'), Math.round(document.querySelector('#mgRare').getBoundingClientRect().top + scrollY))", y1 = await evaluate(rareY);
    await choose('#mgSched [name=slot]', '');
    await redrawn('расписание убрано');
    assert.match(await evaluate("document.querySelector('#mgSched .mg-miss').textContent"), /Не указано/, 'чего не хватает, сказано под полем');
    assert.equal(await evaluate(rareY), y1, 'после выбора ничего не сдвинулось');
    await evaluate("(() => { window.__grp = document.querySelector('#mgGroup'); const s = document.querySelector('#mgSched [name=slot]'); s.value = window.__slot; s.dispatchEvent(new Event('change', { bubbles: true })); })()");
    await redrawn('расписание вернулось');
    // смена урока переписывает пройденное: с вопросом; «Отмена» — прежний урок
    await choose('#mgPos', 'js/14');
    assert.ok(await waitFor("/Сменить следующий урок/.test(document.querySelector('.overlay')?.innerText || '')"), 'смена урока спрашивает');
    await tap('.overlay [data-r="0"]');
    assert.ok(await waitFor("/^HTML&CSS #1\\. /.test(document.querySelector('#mgPos').selectedOptions[0].text)"), 'отмена: урок прежний');
    await choose('#mgPos', 'js/14');
    assert.ok(await waitFor("document.querySelector('.overlay [data-r=\"1\"]')"));
    await tap('.overlay [data-r="1"]');
    await redrawn('урок сохранён');
    assert.match(await evaluate("document.querySelector('#mgPos').selectedOptions[0].text"), /^JavaScript #14\. /, 'новый урок виден');
    await tap('#mgRare > summary');
    assert.ok(await waitFor("!document.querySelector('#mgJoint button.action').disabled"), 'редкие настройки открыты, список групп пришёл');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'редкие настройки с телефона без прокрутки вбок');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты: редкие настройки');
    // 25.12: сохранили одно (преподаватель, «Второй месяц») — вписанное в других формах страницы группы не пропадает; отказ сервера — прежний выбор
    await evaluate("(() => { window.__grp = document.querySelector('#mgGroup'); const t = document.querySelector('#mgTitle').title; t.value = 'UI не сохранено'; t.dispatchEvent(new Event('input', { bubbles: true })); document.querySelector('#mgStretch').click(); })()");
    assert.ok(await waitFor("document.querySelector('#mgGroup') && document.querySelector('#mgGroup') !== window.__grp"), 'страница группы перерисована');
    assert.equal(await evaluate("document.querySelector('#mgTitle').title.value"), 'UI не сохранено', 'вписанное название осталось');
    assert.equal(await evaluate("document.querySelector('#mgRare').open"), true, 'раскрытое осталось раскрытым');
    await evaluate("(() => { const f = window.fetch; window.fetch = (u, o) => (o?.method === 'PATCH' ? Promise.resolve(new Response('{\"error\":\"Сбой\"}', { status: 500 })) : f(u, o)); window.__back = () => { window.fetch = f; }; document.querySelector('#mgStretch').click(); })()");
    assert.ok(await waitFor("/Сбой/.test(document.querySelector('.toast')?.innerText || '') || [...document.querySelectorAll('.toast')].some((t) => /Сбой/.test(t.innerText))"), 'отказ сервера виден');
    assert.equal(await evaluate("document.querySelector('#mgStretch').checked"), true, 'сервер отказал: галочка как была');
    // «Учится вместе с»: пока список групп не пришёл, «Сохранить» выключена (раньше «Загрузка…» разъединяла пару)
    await evaluate("(() => { window.__back(); const f = window.fetch; window.fetch = async (u, o) => { if (String(u) === '/api/manager/groups') await new Promise((k) => setTimeout(k, 1000)); return f(u, o); }; window.__back = () => { window.fetch = f; }; window.__grp = document.querySelector('#mgGroup'); document.querySelector('#mgStretch').click(); })()");
    assert.ok(await waitFor("document.querySelector('#mgGroup') && document.querySelector('#mgGroup') !== window.__grp"), 'снова перерисована');
    assert.equal(await evaluate("document.querySelector('#mgJoint button.action').disabled"), true, 'до ответа сервера пару не сохранить');
    assert.ok(await waitFor("!document.querySelector('#mgJoint button.action').disabled"), 'список пришёл — можно сохранять');
    // 26.12: список — таблица; чего не хватает, стоит в своей колонке; архив раскрывается внизу
    await evaluate('window.__back()');
    await call('POST', '/api/teacher/groups', { title: 'UI без настроек', students: 'Безурокова Анна' });
    const old = await call('POST', '/api/teacher/groups', { title: 'UI в архиве', students: 'Прошлая Анна', position: 'js/14' });
    await (await import('../../server/services/groups.js')).update(old.id, { archived: true });
    await evaluate("location.hash = '#/groups'");
    const rowOf = (t) => `[...document.querySelectorAll('#mgGroups .mg-row')].find((r) => r.querySelector('.mg-name')?.textContent === '${t}')`; // у строк «Каникул» названия группы нет
    assert.ok(await waitFor(rowOf('UI без настроек')), 'группа в списке');
    assert.match(await evaluate(rowOf('UI без настроек') + '.innerText'), /назначьте преподавателя[\s\S]*укажите расписание[\s\S]*укажите урок[\s\S]*1 ученик/, 'чего не хватает, сказано в строке');
    assert.match(await evaluate(rowOf('UI группа менеджера') + '.innerText'), /вт, чт, сб · 17:00–18:30[\s\S]*аудитория \d[\s\S]*JavaScript #14/, 'расписание, аудитория и урок в строке');
    for (const w of [1280, 390]) { // 27.12: в колонке обрезало номер аудитории («аудитори…»)
      await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: 844, deviceScaleFactor: 1, mobile: w < 700 });
      assert.equal(await evaluate(`[...document.querySelectorAll('#mgGroups .mg-g-when')].some((x) => { const s = x.parentElement.querySelector('small'); return s.scrollWidth > s.clientWidth || x.scrollWidth > x.parentElement.clientWidth + 1; })`), false, 'время и аудитория видны целиком: ' + w);
    }
    // 26.12: «Старт» и «Окончание» прямо в таблице; каникулы — блоком на этой же странице
    assert.deepEqual(await evaluate("[...document.querySelector('#mgGroups .mg-cols').children].map((x) => x.textContent)"), ['Группа', 'Преподаватель', 'Расписание', 'Старт', 'Окончание', 'Следующий урок', 'Ученики']);
    assert.equal(await evaluate(rowOf('UI группа менеджера') + ".querySelectorAll('.mg-g-d').length"), 2, 'старт и окончание в строке');
    assert.match(await evaluate("document.querySelector('#mgHol').innerText"), /Каникулы[\s\S]*Добавить/, 'блок каникул');
    // 02.01 (Кирилл: «надо, что бы такие каникулы менеджер мог добавлять в lms»): «Каникулы» наверху ведёт к форме; добавил — окончание группы
    // сдвинулось, убрал — вернулось
    const endOf = () => evaluate(rowOf('UI группа менеджера') + ".querySelectorAll('.mg-g-d')[1].textContent"), ends = await endOf(), iso = (k) => new Date(Date.now() + k * 864e5 + 6 * 36e5).toISOString().slice(0, 10);
    await tap('#mgHolGo');
    assert.equal(await evaluate("document.activeElement === document.querySelector('#mgHolF').from && document.querySelector('#mgHolF').getBoundingClientRect().bottom <= innerHeight"), true, 'форма каникул на экране');
    await evaluate(`(() => { const f = document.querySelector('#mgHolF'); f.from.value = '${iso(7)}'; f.to.value = '${iso(20)}'; f.title.value = 'Нооруз'; f.requestSubmit(); })()`);
    assert.ok(await waitFor("/Нооруз/.test(document.querySelector('#mgHol .mg-row')?.innerText || '')"), 'каникулы в списке');
    assert.notEqual(await endOf(), ends, 'окончание группы сдвинулось: ' + ends);
    await tap('#mgHol [data-hol]');
    assert.ok(await waitFor("document.querySelector('#mgHol') && !document.querySelector('#mgHol .mg-row')"), 'каникулы убраны');
    assert.equal(await endOf(), ends, 'окончание вернулось');
    assert.equal(await evaluate(`!!(${rowOf('UI в архиве')})`), false, 'архивной группы в списке нет');
    await tap('#mgArch > summary');
    assert.ok(await waitFor(rowOf('UI в архиве')), 'архив раскрылся');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'список групп без прокрутки вбок');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты: список групп');
    // ответ прошлой страницы пришёл позже новой — не поверх неё
    await evaluate("(() => { const f = window.fetch; window.fetch = async (u, o) => { const r = await f(u, o); if (/manager\\/subs$/.test(String(u))) { await new Promise((k) => setTimeout(k, 900)); setTimeout(() => { window.__late = 1; }, 100); } return r; }; window.__back = () => { window.fetch = f; }; location.hash = '#/subs'; setTimeout(() => { location.hash = '#/pay'; }, 200); })()");
    assert.ok(await waitFor("window.__late && document.querySelector('main')"), 'опоздавший ответ пришёл');
    assert.ok(await waitFor("document.querySelector('#mgRetention')", 2000) && !await evaluate("!!document.querySelector('#mgSubs')"), 'на экране «Удержание», а не опоздавшие «Подмены»');
    await evaluate('window.__back()');
    // «учеников из crm распределить по группам»: ученик CRM без аккаунта — в группу прямо из строки CRM
    // 26.12: один список на всех — ученик CRM без группы за меткой «Без группы», «В группу» открывает окно
    await evaluate("location.hash = '#/students?group=none&q=' + encodeURIComponent('поиско')");
    assert.ok(await waitFor("document.querySelector('#mgFound [data-code=\"Ui3Sr7\"] [data-to-group]')"), 'у ученика CRM без группы — «В группу»');
    assert.equal(await evaluate("document.querySelector('#mgGroupsBar [aria-pressed=true]').textContent.startsWith('Без группы')"), true, 'метка «Без группы»');
    await evaluate("document.querySelector('#mgMore [name=pay]').value = 'blocked'; document.querySelector('#mgMore [name=pay]').dispatchEvent(new Event('change', { bubbles: true }))");
    assert.equal(await evaluate("document.querySelectorAll('#mgFound [data-code]').length"), 0, 'оплативший не попадает в «доступ закрыт»');
    await evaluate("document.querySelector('#mgMore [name=pay]').value = 'paid'; document.querySelector('#mgMore [name=pay]').dispatchEvent(new Event('change', { bubbles: true }))");
    await tap('#mgFound [data-code="Ui3Sr7"] [data-to-group]');
    assert.ok(await waitFor("document.querySelector('.overlay #plT')"), 'окно «В группу»');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor("/Выберите группу/.test(document.querySelector('#plErr').textContent)"), 'без группы не поставить');
    await evaluate("(() => { const s = document.querySelector('.overlay [name=to]'); s.value = [...s.options].find((o) => o.text === 'UI группа менеджера').value; })()");
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor("!document.querySelector('.overlay') && !document.querySelector('#mgFound [data-code=\"Ui3Sr7\"]')"), 'поставлен: среди «Без группы» его больше нет');
    await waitFor("document.querySelector('#mgFound [data-all]')");
    await evaluate("document.querySelector('#mgFound [data-all]').click()");
    assert.ok(await waitFor("document.querySelectorAll('#mgFound .mg-row').length === 1 && /Поискова[\\s\\S]*UI группа менеджера[\\s\\S]*оплачено[\\s\\S]*/.test(document.querySelector('#mgFound').innerText)"), 'одна строка: группа и оплата из CRM: ' + await evaluate("document.querySelector('#mgFound').innerText"));
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'строки CRM без прокрутки вбок на телефоне');
    // 25.12: поставили одного — обновились списки, а не вся страница: поиск на месте
    assert.equal(await evaluate("document.querySelector('.shell-find-in').value"), 'поиско', 'поиск остался');
    // 26.12 (Кирилл: «объединенные группы в Удержание… по умолчанию… вместе слитыми, но при нажатии… что бы разделялись»)
    const two = (await db.all('SELECT id, title, teacher_id, joint_with, archived, is_test FROM study_groups ORDER BY title')).filter((g) => !Number(g.archived) && !Number(g.is_test)).slice(0, 2);
    assert.equal(two.length, 2, 'две группы для пары');
    await db.run('UPDATE study_groups SET joint_with = ?, teacher_id = ? WHERE id = ?', [two[1].id, two[0].teacher_id, two[0].id]);
    await db.run('UPDATE study_groups SET joint_with = ?, teacher_id = ? WHERE id = ?', [two[0].id, two[0].teacher_id, two[1].id]);
    await evaluate("location.hash = '#/pay'");
    assert.ok(await waitFor("document.querySelector('#rtGroups .rt-pair')"), 'пара групп одной строкой');
    assert.equal(await evaluate("document.querySelector('.rt-pair > summary .mg-who b').textContent.includes(' + ')"), true, 'в строке обе группы');
    assert.equal(await evaluate(`[...document.querySelectorAll('#rtGroups .rt-t > .rt-d:not(.rt-pair) > .rt-sum')].filter((x) => ${JSON.stringify(two.map((g) => g.title))}.includes(x.querySelector('.mg-who b').textContent)).length`), 0, 'отдельных строк не видно');
    await tap('.rt-pair > summary');
    assert.equal(await evaluate("document.querySelector('.rt-pair[open]') && document.querySelectorAll('.rt-pair[open] > .rt-split > .rt-d').length"), 2, 'раскрыл — две группы отдельно');
    await db.run('UPDATE study_groups SET joint_with = ?, teacher_id = ? WHERE id = ?', [two[0].joint_with, two[0].teacher_id, two[0].id]);
    await db.run('UPDATE study_groups SET joint_with = ?, teacher_id = ? WHERE id = ?', [two[1].joint_with, two[1].teacher_id, two[1].id]);
    // 320: длинное имя и список учителей не распирают «Удержание» и окно подмены шире экрана
    await cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 700, deviceScaleFactor: 2, mobile: true });
    await evaluate("location.hash = '#/pay'");
    assert.ok(await waitFor("document.querySelector('#rtGroups .rt-g[class*=rt-sum]')"), '«Удержание»');
    assert.equal(await evaluate("(async () => { document.querySelector('.rt-th h3').textContent = document.querySelector('.rt-sum .mg-who b').textContent = 'Константинопольская Александра Абдыкадыровна'; document.querySelectorAll('.rt-d').forEach((x) => { x.open = true; }); await new Promise((k) => setTimeout(k, 100)); return document.documentElement.scrollWidth <= 320 && [...document.querySelectorAll('#mgRetention *')].every((x) => x.getBoundingClientRect().right <= 321 || x.closest('.table-wrap')); })()"), true, '«Удержание» на 320 не шире экрана');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    // кабинет преподавателя менеджеру закрыт: чужой раздел ведёт на его главную
    await evaluate("location.hash = '#/exams'");
    assert.ok(await waitFor("location.pathname === '/manager/' && document.querySelector('#todo')"), 'чужой раздел — на главную менеджера');
    assert.deepEqual(errors(), []);
  } finally {
    cookie = saved;
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 28.11 пробный урок по презентации ml-free (docs/SCENARIOS.md «Пробный урок», docs/UX.md §5з22): учитель пишет «О себе» → «Провести
// пробный урок» → презентация ml-free с его слайдом знакомства и кнопкой «Ссылка для гостей» (24.12: вместо QR короткая ссылка /p/код,
// крупно и «Скопировать») → гость открыл ссылку: фамилия, имя, телефон → слайды
// идут за учителем → в кабинете «пришли 1». С телефона (окно 370) — без прокрутки вбок; страница записи /trial/ больше не открывается
// 02.12 (Кирилл по снимку «Пробного»): показ начинается не от открытия презентации, а когда учитель сам нажал в ней «▶ Начать урок»;
// «Кто пришёл» и «О себе» стоят рядом, страница помещается в один экран
test('пробный урок: «О себе» → «Провести» → в презентации «▶ Начать урок» → гость по короткой ссылке → «пришли 1» в кабинете', { skip: !CHROME && 'нет Chrome' }, async () => {
  const staff = await import('../../server/services/staff.js');
  const t = await staff.create({ name: 'Айдай Учитель', login: 'ui-trial-t', role: 'teacher' });
  const saved = cookie;
  try {
    await cdp('Network.clearBrowserCookies');
    await cdp('Page.navigate', { url: base + '/teacher/' });
    assert.ok(await waitFor('document.querySelector("#loginForm #login")'));
    await evaluate(`(() => { document.querySelector('#login').value = 'ui-trial-t'; document.querySelector('#pw').value = ${JSON.stringify(t.password)}; document.querySelector('#loginForm').requestSubmit(); })()`);
    assert.ok(await waitFor('document.querySelector("[data-nav=trials]")'), 'у учителя в меню — «Пробный урок»');
    await evaluate("location.hash = '#/trials'");
    assert.ok(await waitFor('document.querySelector("#aboutForm") && document.querySelector("#trialGo [data-go]")'));
    assert.equal(await evaluate('document.querySelector("#aboutForm").name.value'), 'Айдай Учитель', 'имя на слайде — из входа, пока не заполнено');
    assert.ok(await evaluate("[...document.querySelectorAll('#app .btn.main')].filter((b) => b.checkVisibility()).length === 1"), 'одна яркая кнопка — «Провести пробный урок»');
    // «О себе»: неверный сайт — ошибка у поля; верные данные — «Сохранено», @имя стало ссылкой
    await evaluate(`(() => { const f = document.querySelector('#aboutForm'); f.name.value = 'Айдай'; f.bio.value = 'Окончила Atractor School. Делала сайты на фрилансе.'; f.instagram.value = '@aidai.dev'; f.site.value = 'не ссылка'; f.requestSubmit(); })()`);
    assert.ok(await waitFor("!document.querySelector('#aboutErr').hidden && document.querySelector('#aboutForm [name=site]').classList.contains('invalid')"), 'кривая ссылка — ошибка у поля «Сайт»');
    await evaluate("(() => { const f = document.querySelector('#aboutForm'); f.site.value = ''; f.requestSubmit(); })()");
    assert.ok(await waitFor("/Сохранено/.test(document.querySelector('.toast')?.innerText || '') && document.querySelector('#aboutForm').instagram.value === 'https://www.instagram.com/aidai.dev/'"), 'сохранено, @имя — ссылкой');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты на «Пробный урок»');
    // «Кто пришёл» слева, «О себе» справа, на одной высоте; страница помещается в окно без прокрутки
    assert.deepEqual(JSON.parse(await evaluate(`(() => { const a = document.querySelector('#trialShows').getBoundingClientRect(), b = document.querySelector('#aboutForm').getBoundingClientRect();
      return JSON.stringify([Math.round(a.top) === Math.round(b.top), a.right <= b.left, Math.abs(a.width - b.width) <= 1, document.documentElement.scrollHeight <= innerHeight]); })()`)), [true, true, true, true], 'два блока рядом, страница в один экран');
    assert.match(await evaluate("document.querySelector('#trialShows').innerText"), /Пробных пока нет/, 'пока урок не начинали, в «Пробных уроках» пусто');
    // «Провести пробный урок» → презентация ml-free по ссылке показа, слайд знакомства — о ней
    await tap('#trialGo [data-go]');
    assert.ok(await waitFor("location.pathname === '/free/01/' && /^\\?live=[a-z0-9]{8}$/.test(location.search) && document.querySelector('.ml-free-link') && !document.querySelector('.ml-free-qr')", 15000), 'презентация пробного с кнопкой «Ссылка для гостей», без QR');
    const code = await evaluate("new URLSearchParams(location.search).get('live')");
    // урок ещё не идёт: открытие презентации показ не начинает
    assert.ok(await waitFor("getComputedStyle(document.querySelector('.ml-free-go')).display !== 'none' && document.querySelector('.ml-free-go').textContent === '▶ Начать урок'"), 'в панели листания — «▶ Начать урок»');
    assert.deepEqual(JSON.parse(await evaluate(`Promise.all([fetch('/api/live/${code}').then((r) => r.json()), fetch('/api/teacher/trials').then((r) => r.json())]).then(([d, t]) => JSON.stringify([d.mode, t.shows.length]))`)), ['ready', 0], 'презентация открыта, урок не начат, показа в кабинете нет');
    assert.ok(await waitFor("document.querySelector('.speaker-title h3').innerText === 'Айдай' && /Atractor/.test(document.querySelector('.speaker-bio__text').innerText) && !/MicroStudio/.test(document.querySelector('.speaker-bio-card').innerText)"), 'слайд знакомства — о том, кто ведёт');
    assert.ok(await evaluate("!document.querySelector('.social-pill--insta').hidden && document.querySelector('.social-pill--insta').href === 'https://www.instagram.com/aidai.dev/' && document.querySelector('.social-pill--site').hidden"), 'ссылки — только заполненные');
    await tap('.ml-free-link');
    assert.ok(await waitFor(`(() => { const o = document.querySelector('.ml-free-linkov'); return o && o.querySelector('.u').innerText === location.host + '/p/${code}' && /Пришли: 0/.test(o.innerText) && o.querySelector('.c').innerText === 'Скопировать' && !o.querySelector('svg, img'); })()`), 'экран «Ссылка для гостей»: короткий адрес крупно, «Скопировать», без QR');
    assert.ok(await evaluate("parseFloat(getComputedStyle(document.querySelector('.ml-free-linkov .u')).fontSize) >= 30"), 'адрес крупно: читается с задних рядов');
    await evaluate("document.querySelector('.ml-free-linkov .x').click()");
    assert.equal(await evaluate("!!document.querySelector('.ml-free-linkov')"), false, 'закрылся');
    // учитель начинает урок сам: кнопка сменилась на «Урок идёт», показ появился в кабинете
    await tap('.ml-free-go');
    assert.ok(await waitFor("getComputedStyle(document.querySelector('.ml-free-go')).display === 'none' && getComputedStyle(document.querySelector('.ml-free-on')).display !== 'none'"), 'нажал — «Урок идёт»');
    assert.deepEqual(JSON.parse(await evaluate(`Promise.all([fetch('/api/live/${code}').then((r) => r.json()), fetch('/api/teacher/trials').then((r) => r.json())]).then(([d, t]) => JSON.stringify([d.mode, t.shows.length]))`)), ['live', 1], 'урок идёт, показ появился');
    await evaluate("location.hash = '#slide-4'");
    assert.ok(await waitFor(`fetch('/api/live/${code}').then((r) => r.json()).then((d) => d.state.slide === 3)`), 'слайд учителя ушёл на сервер');
    // 27.12: открыл показ заново (другой ноутбук, закрыл вкладку) — продолжает со слайда гостей; раньше обложка уходила всем
    await cdp('Page.navigate', { url: 'about:blank' });
    await cdp('Page.navigate', { url: `${base}/free/01/?live=${code}` });
    assert.ok(await waitFor("location.hash === '#slide-4' && document.querySelector('.ml-free-on') && getComputedStyle(document.querySelector('.ml-free-on')).display !== 'none'"), 'показ продолжился со своего слайда');
    await sleep(500);
    assert.equal(await evaluate(`fetch('/api/live/${code}').then((r) => r.json()).then((d) => d.state.slide)`), 3, 'гостей не отбросило на обложку');
    assert.deepEqual(errors(), []);

    // гость открыл короткую ссылку /p/код: сразу фамилия, имя и телефон, без кода ученика и проверки Wi-Fi → слайды идут за учителем
    await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 800, deviceScaleFactor: 2, mobile: true });
    await evaluate("localStorage.clear()");
    await open(`/p/${code}`, { teacher: false });
    assert.ok(await waitFor(`location.pathname === '/free/01/' && location.search === '?live=${code}'`), 'короткая ссылка открыла презентацию показа');
    assert.ok(await waitFor("document.querySelector('#gName') && document.querySelector('#gContact[type=tel]') && /пробный урок/.test(document.querySelector('.att-card h2').innerText)"), 'сразу имя и телефон');
    assert.equal(await evaluate("!!document.querySelector('#gBack') || !!document.querySelector('.ml-free-link')"), false, 'без «У меня есть код ученика» и без кнопок учителя');
    await evaluate("document.querySelector('#gName').value = 'Орлова Мира'; document.querySelector('#gContact').value = '0555 987 654'; document.querySelector('#gOk').click()");
    assert.ok(await waitFor("/гость урока/.test(document.querySelector('.att-chip')?.innerText || '') && location.hash === '#slide-4'"), 'гость на показе, слайд — как у учителя');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'презентация с телефона — без прокрутки вбок');
    assert.deepEqual(errors(), []);

    // в кабинете учителя — «пришли 1» и имя (без телефона: связывается CRM)
    await cdp('Network.clearBrowserCookies');
    await cdp('Page.navigate', { url: base + '/teacher/' });
    assert.ok(await waitFor('document.querySelector("#loginForm #login")'));
    await evaluate(`(() => { document.querySelector('#login').value = 'ui-trial-t'; document.querySelector('#pw').value = ${JSON.stringify(t.password)}; document.querySelector('#loginForm').requestSubmit(); })()`);
    await waitFor('document.querySelector("[data-nav=trials]")');
    await evaluate("location.hash = '#/trials'");
    // 26.12 (Кирилл: «Кто пришёл не надо указывать… посмотреть, сколько пришло»): строка пробного — время и «пришли 1», без имён и телефонов
    assert.ok(await waitFor("/без записи в CRM[\\s\\S]*пришли 1/.test(document.querySelector('#trialShows')?.innerText || '') && !/Орлова/.test(document.querySelector('#trialShows').innerText) && !document.querySelector('#trialShows .mg-tel')"), '«Пробные уроки»: сколько пришло, без имён');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, '«Пробный урок» в окне 370 — без прокрутки вбок');
    // записи на пробный больше нет: страницы /trial/ нет
    await open('/trial/', { teacher: false });
    assert.match(await evaluate('document.body.innerText'), /страницы нет/);
    assert.deepEqual(errors(), []);
  } finally {
    cookie = saved;
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 24.11, Кирилл: «сделай, чтобы я мог показать кабинет ученика». «Кабинет ученика» в карточке → та же личная ссылка с look=1:
// плашка «Просмотр», телефон преподавателя ученика не запоминает, нажатия не сохраняются, «Выйти» нет
// 08.12 (Кирилл: «Это же не отдельное приложение… что бы он связано было с lms»; SPEC.md §7.29): приложение показывает этот кабинет
// и узнаёт от него, кто вошёл и кто вышел (window.ReactNativeWebView, mobile/src/app/index.tsx). Заглушка приложения пишет сообщения
// в sessionStorage: «Выйти» перезагружает страницу.
ui('кабинет внутри приложения: сообщает приложению ключ ученика; «Выйти» сообщает выход', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI кабинет в приложении', students: 'Асанова Алина', position: 'js/14' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "window.ReactNativeWebView = { postMessage: (m) => sessionStorage.setItem('app', (sessionStorage.getItem('app') || '') + JSON.parse(m).type + ':' + (JSON.parse(m).k || '') + ' ') };" });
  try {
    await open(link.path, { teacher: false });
    assert.ok(await waitFor(`(sessionStorage.getItem('app') || '').includes('me:${link.token} ')`), 'кабинет открылся — приложение получило ключ ученика');
    await evaluate("location.hash = '#/profile'");
    assert.ok(await waitFor("document.querySelector('#meOutSlot #meOut') && !document.querySelector('#meOut').hidden"));
    await tap('#meOut button');
    await sleep(700);
    await tap('#meOut button');
    assert.ok(await waitFor("document.querySelector('#enForm') && (sessionStorage.getItem('app') || '').includes('signout:')"), '«Выйти» — приложение тоже выходит');
  } finally {
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await evaluate("sessionStorage.removeItem('app')");
  }
});

test('кабинет ученика глазами ученика: кнопка в карточке, просмотр без запоминания и без сохранения', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI показ', students: 'Жумабаева Аида\nКасымов Эрлан', position: 'js/14' });
  const st = g.students[0];
  await open(`/teacher/students/${st.id}`);
  assert.ok(await waitFor("document.querySelector('#lookMe')"), 'в карточке ученика — «Кабинет ученика»');
  const link = await call('POST', `/api/teacher/students/${st.id}/report-link`, { renew: false });
  await open('/me/', { teacher: false });
  await evaluate("localStorage.clear()");
  await open(link.path + '&look=1', { teacher: false });
  assert.ok(await waitFor("/Просмотр кабинета ученика/.test(document.querySelector('.me-look')?.innerText || '')"), 'плашка «Просмотр»');
  assert.match(await evaluate("document.querySelector('.me-look').innerText"), /Жумабаева Аида/);
  assert.equal(await evaluate("localStorage.getItem('mlp_me')"), null, 'телефон преподавателя ученика не запомнил');
  assert.equal(await evaluate("document.getElementById('meOut').hidden"), true, 'без «Выйти»');
  // цель: нажали «Сохранить» — не сохранилось, сказано почему
  assert.ok(await evaluate("document.querySelector('h1').textContent === 'Ради чего вы учитесь?' && !!document.querySelector('[data-goal-edit]')"), 'у нового ученика — вопрос про цель');
  {
    await evaluate("(() => { document.querySelector('[data-goal-edit]').click(); const f = document.querySelector('#goalForm'); f.goal.value = 'Стать фронтендером'; f.requestSubmit(); })()");
    assert.ok(await waitFor("/просмотр/i.test(document.querySelector('#goalForm [aria-live]')?.innerText || '')"), 'нажатие не сохраняется');
    const c = await (await fetch(base + `/api/me/${encodeURIComponent(link.token)}/cabinet`)).json();
    assert.ok(!c.student.goal, 'цель ученика не изменилась');
  }
  assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true);
  assert.deepEqual(errors(), []);
});

// 25.12: фоновый ответ сервера не стирает то, что ученик делает, а пропавшая связь не ломает раздел до перезагрузки
// 02.01 (docs/SCENARIOS.md «Ученик узнаёт, что расписание поменялось»): урок отменили, пока кабинет открыт; шпаргалка открывается страницей
test('кабинет ученика: урок отменили, причина не уходит на другой день, точка на колокольчике до просмотра; шпаргалка страницей', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI отмена', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' });
  const { hhmm } = await import('../../server/services/attendance.js');
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hhmm(Date.now() + 5 * 3600_000) })) });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const cab = () => call('GET', `/api/me/${link.token}/cabinet`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path, { teacher: false });
    assert.ok(await waitFor('document.querySelector("[data-excuse]")'));
    assert.equal(await evaluate('!!document.querySelector("#bellBtn .me-dot")'), false);
    const was = await evaluate('document.querySelector(".me-do h2").textContent');
    await call('POST', `/api/manager/groups/${g.id}/sessions/${(await cab()).next.at}/cancel`);
    await evaluate('(() => { document.querySelector("[data-excuse]").click(); const f = document.querySelector("#exForm"); f.reason.value = "Заболела"; f.requestSubmit(); })()');
    assert.ok(await waitFor('/Расписание изменилось/.test(document.querySelector("#exMsg")?.textContent || "")'), 'сказано прямо');
    assert.deepEqual(await evaluate('[document.querySelector("#exForm").hidden, document.querySelector("#exForm input").value]'), [false, 'Заболела'], 'причина осталась');
    assert.notEqual(await evaluate('document.querySelector(".me-do h2").textContent'), was, 'на экране новый день');
    assert.equal((await cab()).next.excuse, undefined, 'на другой день причина не ушла');
    assert.equal(await evaluate('!!document.querySelector("#bellBtn .me-dot")'), true);
    await evaluate('document.querySelector("#bellBtn").click()');
    assert.match(await evaluate('document.querySelector(".me-notes").textContent'), /Занятие .+ не состоится/);
    assert.equal(await evaluate('!!document.querySelector("#bellBtn .me-dot")'), false, 'увидел: точка погасла');
    await open('/view/?l=js/13&p=summary&me=1', { teacher: false });
    assert.ok(await waitFor('document.querySelectorAll(".sheet h2").length >= 3'), 'шпаргалка нарисована');
    assert.deepEqual(await evaluate('[!!document.querySelector("#zip"), document.querySelector("#back").getAttribute("href"), document.querySelectorAll(".sheet code [class*=tk-]").length > 5, document.documentElement.scrollWidth <= innerWidth]'), [false, '/me/lesson/js/13', true, true]);
    assert.deepEqual(errors().filter((e) => !/409/.test(e)), []);
  } finally {
    await evaluate('["mlp_me", "mlp_device"].forEach((k) => localStorage.removeItem(k))');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

test('кабинет ученика: опрос и поздний ответ не стирают набранное; связь пропала и вернулась; работа уходит один раз; 320', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI гонки ученика', students: 'Асанова Алина\nБеков Тимур', position: 'js/14' });
  const { hhmm } = await import('../../server/services/attendance.js');
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].map((d) => ({ d, t: hhmm(Date.now() + 3 * 3600_000) })) });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  // время урока уже настало, а учитель не начал: кабинет спрашивает сервер раз в полминуты (здесь раз в 0,3 с). __slow: задержка по адресу, __off: связи нет
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: `(() => {
    const si = window.setInterval; window.setInterval = (f, ms, ...a) => si(f, ms === 30000 ? 300 : ms, ...a);
    const real = window.fetch; window.__asks = 0; window.__sent = 0;
    const xo = XMLHttpRequest.prototype.open; XMLHttpRequest.prototype.open = function (m, u) { if (String(u).endsWith('/work/js/13/joint')) window.__sent++; return xo.apply(this, arguments); };
    window.fetch = async (u, o) => {
      const url = String(u);
      if (window.__off?.test(url)) throw new TypeError('Failed to fetch');
      if (window.__slow?.test(url)) await new Promise((r) => setTimeout(r, 900));
      const r = await real(u, o);
      if (!/\\/cabinet$/.test(url) || !r.ok) return r;
      window.__asks++; const d = await r.json(); if (d.next) d.next.at = Date.now() - 60000; d.streak = window.__asks; return new Response(JSON.stringify(d));
    };
  })();` });
  const go = (h) => evaluate(`(() => { location.hash = '#/${h}'; })()`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 320, height: 640, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path, { teacher: false });
    assert.ok(await waitFor('document.querySelector("[data-excuse]")'), 'главная');
    assert.ok(await evaluate('document.querySelector(".me-ava").getBoundingClientRect().right <= innerWidth'), '320: кнопка профиля не за краем');
    await evaluate('(() => { document.querySelector("[data-excuse]").click(); document.querySelector("#exForm input").value = "Опаздываю"; window.__asks = 0; })()');
    assert.ok(await waitFor('window.__asks >= 2'), 'опрос прошёл');
    assert.deepEqual(await evaluate('[document.querySelector("#exForm").hidden, document.querySelector("#exForm input").value]'), [false, 'Опаздываю'], 'вписанная причина осталась');
    await evaluate('(() => { const i = document.querySelector("#exForm input"); i.value = ""; i.blur(); document.querySelector("[data-goal-edit]").click(); document.querySelector("#goal").value = "Своя студия"; window.__asks = 0; })()');
    assert.ok(await waitFor('window.__asks >= 2'));
    assert.deepEqual(await evaluate('[document.querySelector("#goalDlg").open, document.querySelector("#goal").value]'), [true, 'Своя студия'], 'окно цели не закрылось');
    await evaluate('(() => { document.querySelector("#goalDlg").close(); window.__off = /cabinet$/; })()');
    await sleep(800);
    assert.ok(await evaluate('!!document.querySelector(".me-home") && !/Failed to fetch/.test(document.body.innerText)'), 'опрос без связи: кабинет на месте');
    await evaluate('window.__off = null');
    // тренажёр ответил, когда ученик уже печатает код
    await evaluate('window.__slow = /\\/learn$/');
    await go('train'); await sleep(100); await go('train/typing');
    assert.ok(await waitFor('document.querySelector("#tyIn")'));
    await evaluate('(() => { const i = document.querySelector("#tyIn"); i.value = i.getAttribute("aria-label").replace("Наберите код: ", "").trim()[0]; i.dispatchEvent(new Event("input")); })()');
    await sleep(1200);
    assert.equal(await evaluate('document.querySelector("#tyIn").value.length'), 1, 'набранное не стёрто');
    // связь пропала и вернулась: раздел загружается без перезагрузки страницы
    await evaluate('window.__slow = null; window.__off = /\\/battles/; 0');
    await go('train/battles');
    assert.ok(await waitFor('/Нет связи/.test(document.querySelector(".tr-wait")?.textContent || "")'), 'сказано по-русски');
    await evaluate('window.__off = null'); await go('tasks'); await go('train/battles');
    assert.ok(await waitFor('document.querySelector("[data-challenge]")'), 'зашёл снова: батлы открылись');
    await evaluate('(() => { window.__off = /\\/battles$/; document.querySelector("[data-challenge]").click(); })()');
    assert.ok(await waitFor('/Нет связи/.test(document.querySelector(".tr-fail")?.textContent || "")'), 'вызов не ушёл: сказано');
    await evaluate('(() => { window.__off = null; document.querySelector("[data-challenge]").click(); })()');
    assert.ok(await waitFor('/^\\/me\\/train\\/battle\\//.test(location.pathname)'), 'второе нажатие работает');
    // работа: пока отправляется, вторую не выбрать; после ошибки можно снова
    await go('lesson/js/13');
    assert.ok(await waitFor('document.querySelector("input[data-send=joint]")'));
    await evaluate('(() => { const d = new DataTransfer(); d.items.add(new File(["x"], "a.zip")); document.querySelectorAll("input[data-send=joint]").forEach((i) => { if (i.disabled) return; i.files = d.files; i.dispatchEvent(new Event("change")); }); })()');
    assert.ok(await waitFor('/\\S/.test(document.querySelector(".me-hw-res").textContent) && !/^(Отправляю|Проверяю)/.test(document.querySelector(".me-hw-res").textContent)'), 'сервер отказал: сказано');
    assert.deepEqual(await evaluate('[window.__sent, document.querySelector("input[data-send=joint]").disabled]'), [1, false], 'один запрос, поле снова доступно');
    assert.deepEqual(errors(), []);
  } finally {
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await evaluate('["mlp_me", "mlp_device"].forEach((k) => localStorage.removeItem(k))');
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 25.11 тренажёр и навыки (docs/ENGINE-TZ.md, разделы 7 и 11; docs/UX.md §5з2): экран показывает то, что прислал движок-конструктор.
// Сценарий: ученик с телефона открывает «Тренажёр», отвечает неверно и верно, собирает код из кусочков, пишет код сам, смотрит навыки.
test('тренажёр ученика с телефона: упражнение, проверка, объяснение, сборка из кусочков, свой код, «Навыки»', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI тренажёр', students: 'Алиев Тимур\nБекова Сабина', position: 'html/02' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const link2 = await call('POST', `/api/teacher/students/${g.students[1].id}/report-link`, {}); // вторая ученица: её очередь не мешает проверкам первой
  const { pack } = await import('../../server/services/learn.js');
  const P = await pack();
  const api = `/api/me/${encodeURIComponent(link.token)}/learn`;
  const rightOf = (it) => (it.type === 'choice' ? it.options[it.correct] : it.type === 'multi' ? it.correct.map((i) => it.options[i]) : it.type === 'pairs' ? it.pairs.map((p) => p[1])
    : it.type === 'bug' ? it.line : it.type === 'order' ? it.lines : it.type === 'gaps' ? it.fills : it.type === 'output' ? [].concat(it.answer)[0] : it.accept[0]);
  // ответить верно за ученика, пока первым в очереди не встанет упражнение нужного вида (лестница: узнал → собрал → написал)
  const until = async (type, at = api) => {
    for (let n = 0; n < 150; n++) {
      const first = (await call('GET', at + '?more=1')).today.items[0];
      if (!first || first.type === type) return first;
      await call('POST', at + '/answer', { item: first.id, answer: rightOf(P.items[first.id]) });
    }
    return null;
  };
  const shown = () => evaluate('document.querySelector(".tr-body")?.dataset.item');
  // упражнение на экране; если дневная порция уже исчерпана ответами выше, ученик нажимает «Потренироваться ещё»
  const onScreen = async (id) => {
    const q = `document.querySelector(".tr-body")?.dataset.item === ${JSON.stringify(id)}`;
    if (!(await waitFor(`${q} || document.querySelector("[data-more]")`))) return false;
    if (await evaluate(q)) return true;
    await tap('[data-more]');
    return waitFor(q);
  };
  const checks = async (what) => {
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".me-page button, .me-page a.action, .me-page a.tr-sum")].filter((e) => e.offsetParent && e.getBoundingClientRect().height < 44).map((e) => e.className + " · " + Math.round(e.getBoundingClientRect().height))'), [], what + ': всё нажимаемое не ниже 44');
    assert.deepEqual(await evaluate(FONT_SCAN), [], what + ': шрифты из шкалы, код моноширинным');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), what + ': без прокрутки вбок');
  };
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 664, deviceScaleFactor: 2, mobile: true });
  try {
    // 25.11 текст вопроса не сплошной (Кирилл: «комментарий должен выделяться, текст нельзя, чтобы был монотонным»): тег и комментарий
    // в вопросе показаны кодом, даже если автор не поставил обратные кавычки; «Выберите все» стоит отдельной тихой строкой
    const many = await until('multi', `/api/me/${encodeURIComponent(link2.token)}/learn`);
    await open(link2.path + '#/train', { teacher: false });
    assert.ok(many && await onScreen(many.id), 'вопрос с несколькими верными ответами на экране');
    // кодом считается кусочек в обратных кавычках и тег или комментарий сам по себе (то же правило, что на экране: web/me/learn.js)
    const asked = P.items[many.id].text, codes = asked.split(/(`[^`]+`|<!--[\s\S]*?-->|<\/?[a-zA-Zа-яА-ЯёЁ][^<>`]*>)/).filter((_, i) => i % 2).map((c) => (c[0] === '`' ? c.slice(1, -1) : c));
    assert.ok(await evaluate('document.querySelector(".tr-how")?.textContent === "Выберите все верные варианты" && !/Выберите вс/.test(document.querySelector(".tr-task").textContent)'), 'как отвечать, сказано отдельной строкой, а не в хвосте вопроса');
    const inCode = await evaluate('[...document.querySelectorAll(".tr-task code")].map((c) => c.textContent)'); // 02.01: имена без кавычек (section, padding) правило тоже показывает кодом
    assert.deepEqual(codes.filter((c) => !inCode.includes(c)), [], 'код в вопросе показан кодом: ' + inCode);
    assert.deepEqual(await evaluate(`(() => { const want = ${JSON.stringify(P.items[many.id].options)}; return [...document.querySelectorAll(".tr-opt")].map((b) => b.textContent).filter((t) => !want.map((w) => w.replace(/\`/g, "")).includes(t)); })()`), [], 'варианты ответа читаются теми же словами');
    await checks('вопрос с несколькими верными');
    const start = await until('choice'); // порядок упражнений у каждого ученика свой: доводим до выбора варианта
    await open(link.path, { teacher: false });
    assert.ok(await waitFor('document.querySelector(".me-nav a[href=\'/me/train\']")'), 'в меню есть «Тренажёр»');
    assert.equal(await evaluate('[...document.querySelectorAll(".me-nav a[href=\'/me/train\'] span:not(.me-badge)")].find((x) => getComputedStyle(x).display !== "none").textContent'), 'Практика', 'на телефоне пункт подписан «Практика»: под ним тренажёр и батлы');
    await tap('.me-nav a[href="/me/train"]');
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "train" && document.querySelector(".tr-card .tr-task")') && await onScreen(start.id), 'тренажёр: упражнение на экране');
    // 02.12 (docs/UX.md §5з46): небо только на «Сегодня» и «Пути»; на телефоне вверху тренажёра переключатель «Тренажёр · Батлы · Печать»
    assert.deepEqual(await evaluate('[/linear-gradient/.test(getComputedStyle(document.getElementById("app")).backgroundImage), [...document.querySelectorAll(".me-switch a")].map((a) => a.textContent.trim() + (a.hasAttribute("aria-current") ? "*" : "")), document.querySelector(".me-switch a + a").getAttribute("href")]'), [true, ['Тренажёр*', 'Батлы', 'Печать'], '/me/train/battles'], 'в тренажёре то же небо; переключатель из трёх частей ведёт в батлы и в печать');
    assert.ok(await evaluate('document.querySelector(".me-nav a[aria-current] span").textContent === "Тренажёр" && document.querySelector("#trGo").disabled && document.querySelector("#trGo").textContent === "Проверить"'), 'одна кнопка «Проверить», пока ответ не выбран, она выключена');
    assert.ok(await evaluate('!!document.querySelector(".tr-skill b").textContent && !!document.querySelector(".tr-skill span").textContent && /осталось \\d+|последнее|сделано \\d+/.test(document.querySelector(".tr-top span").textContent)'), 'видно навык, причину и сколько осталось');
    await checks('упражнение');

    // неверный ответ: «Пока нет», объяснение, верный вариант отмечен
    const first = await shown(), it = P.items[first];
    assert.equal(it.type, 'choice');
    const wrong = it.options.find((_, i) => i !== it.correct);
    await evaluate(`[...document.querySelectorAll(".tr-opt")].find((b) => b.textContent === ${JSON.stringify(wrong)}).click()`);
    assert.ok(await waitFor('!document.querySelector("#trGo").disabled'), 'выбрали вариант: «Проверить» включилась');
    await tap('#trGo');
    assert.ok(await waitFor('document.querySelector(".tr-res.no")'), 'ответ проверен');
    assert.ok(await evaluate(`/Пока нет/.test(document.querySelector(".tr-res b").textContent) && document.querySelector(".tr-res p").textContent === ${JSON.stringify(it.explain)} && document.querySelector(".tr-opt.ok").textContent === ${JSON.stringify(it.options[it.correct])} && !!document.querySelector(".tr-opt.bad") && document.querySelector("#trGo").textContent === "Дальше"`), 'объяснение, верный вариант отмечен, кнопка стала «Дальше»');
    assert.ok(await evaluate('[...document.querySelectorAll(".tr-opt")].every((b) => b.disabled)'), 'после проверки ответ не поменять');
    await checks('объяснение после ошибки');
    await tap('#trGo');
    assert.ok(await waitFor(`document.querySelector(".tr-body") && document.querySelector(".tr-body").dataset.item !== ${JSON.stringify(first)} && !document.querySelector(".tr-res")`), '«Дальше»: следующее упражнение');
    assert.equal(P.items[await shown()].skill, it.skill, 'после ошибки даётся другое упражнение того же навыка');

    // сборка из кусочков: нажал, кусочек встал в ответ
    const order = await until('order');
    assert.ok(order, 'после «узнал» лестница даёт «собрал»');
    await cdp('Page.reload');
    assert.ok(await onScreen(order.id), 'упражнение на сборку на экране');
    assert.ok(await evaluate('document.querySelector(".tr-answer .tr-ph") && document.querySelector("#trGo").disabled'), 'ответ пуст, «Проверить» выключена');
    for (const line of P.items[order.id].lines) await evaluate(`[...document.querySelectorAll(".tr-pool .tr-chip")].find((b) => b.textContent === ${JSON.stringify(line)}).click()`);
    assert.ok(await waitFor(`document.querySelectorAll(".tr-answer .tr-chip").length === ${P.items[order.id].lines.length}`), 'кусочки встали в ответ по порядку нажатий');
    await evaluate('document.querySelector(".tr-answer .tr-chip").click()');
    assert.ok(await waitFor(`document.querySelectorAll(".tr-answer .tr-chip").length === ${P.items[order.id].lines.length - 1}`), 'нажали в ответе: кусочек вернулся');
    await checks('сборка из кусочков');
    // каждое нажатие перерисовывает упражнение: убираем кусочки по одному
    for (let n = 0; n < 10 && await evaluate('document.querySelectorAll(".tr-answer .tr-chip").length'); n++) { await evaluate('document.querySelector(".tr-answer .tr-chip").click()'); await sleep(60); }
    assert.ok(await waitFor('document.querySelectorAll(".tr-answer .tr-chip").length === 0'), 'ответ очищен');
    for (const line of P.items[order.id].lines) { await evaluate(`[...document.querySelectorAll(".tr-pool .tr-chip")].find((b) => b.textContent === ${JSON.stringify(line)}).click()`); await sleep(60); }
    await tap('#trGo');
    assert.ok(await waitFor('document.querySelector(".tr-res.ok")'), 'собрано верно');

    // написать код самому: навык «делать руками» подтверждается только так
    const write = await until('write');
    assert.ok(write, 'после «собрал» лестница даёт «написал»');
    await cdp('Page.reload');
    assert.ok(await onScreen(write.id) && await evaluate('!!document.querySelector("#trIn")'), 'упражнение «напишите код» на экране');
    assert.ok(await evaluate('(() => { const i = document.querySelector("#trIn"); return i.tagName === "TEXTAREA" && i.getAttribute("autocapitalize") === "off" && i.getAttribute("spellcheck") === "false" && parseFloat(getComputedStyle(i).fontSize) >= 16 && getComputedStyle(i).fontVariantLigatures === "none"; })()'), 'телефон не исправляет код, не увеличивает страницу при вводе, а шрифт не склеивает «<!--» в стрелку');
    // 25.11 клавиши кода над полем (Кирилл: «ученикам должно быть удобно писать код на телефоне»): знаков «<», «>» и Tab на
    // телефонной клавиатуре под рукой нет. Клавиша ставит знак в место курсора и не забирает курсор из поля: клавиатура не закрывается.
    await tap('#trIn');
    const press = (sel) => evaluate(`document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, cancelable: true }))`);
    const field = () => evaluate('(() => { const i = document.querySelector("#trIn"); return [i.value, i.selectionStart, document.activeElement === i]; })()');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".tr-keyrow:not(.wide) .tr-key")].map((b) => b.textContent)'), ['<', '>', '/', '"', '=', '!', '-'], 'знаки HTML в один ряд');
    assert.equal(await evaluate('new Set([...document.querySelectorAll(".tr-keyrow:not(.wide) .tr-key")].map((b) => Math.round(b.getBoundingClientRect().top))).size'), 1, 'семь знаков помещаются в одну строку телефона');
    await press('.tr-key[data-key="<"]'); await press('.tr-key[data-key=">"]');
    assert.deepEqual(await field(), ['<>', 2, true], 'знаки встали по порядку, курсор остался в поле');
    await press('.tr-key[data-move="-1"]'); await press('.tr-key[data-key="/"]');
    assert.deepEqual(await field(), ['</>', 2, true], 'стрелка двигает курсор: знак встал между скобками');
    await press('.tr-key[data-key="tab"]');
    assert.deepEqual(await field(), ['</  >', 4, true], 'Tab ставит отступ: два пробела');
    await evaluate('(() => { const i = document.querySelector("#trIn"); i.value = "a"; i.setSelectionRange(1, 1); i.dispatchEvent(new InputEvent("beforeinput", { inputType: "insertLineBreak", bubbles: true, cancelable: true })); })()');
    await evaluate('(() => { const i = document.querySelector("#trIn"); i.value = "  a"; i.setSelectionRange(3, 3); i.dispatchEvent(new InputEvent("beforeinput", { inputType: "insertLineBreak", bubbles: true, cancelable: true })); })()');
    assert.deepEqual((await field())[0], '  a\n  ', 'Enter начинает строку с отступом предыдущей');
    assert.ok(await evaluate('document.querySelector("#trIn").offsetHeight > 48'), 'поле выросло до двух строк');
    // телефон сам меняет прямые кавычки на фигурные, а два дефиса на тире: в поле кода возвращаем как было
    await evaluate('(() => { const i = document.querySelector("#trIn"); i.value = "<!\u2014 x \u2014> \u201cy\u201d"; i.setSelectionRange(i.value.length, i.value.length); i.dispatchEvent(new Event("input", { bubbles: true })); })()');
    assert.equal((await field())[0], '<!-- x --> "y"', 'автозамена телефона отменена');
    // готовый текст из задания вставляется нажатием и отмечен в самом задании
    const given = (await call('GET', api + '?more=1')).today.items[0].given || [];
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".tr-key.text")].map((b) => b.textContent)'), given, 'готовые куски текста из задания стоят клавишами');
    if (given.length) {
      await evaluate('(() => { const i = document.querySelector("#trIn"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); })()');
      await press('.tr-key.text');
      assert.equal((await field())[0], given[0], 'текст задания вставлен одним нажатием');
      assert.equal(await evaluate('document.querySelector(".tr-task mark")?.textContent'), given[0], 'и отмечен в задании');
    }
    await checks('клавиши кода');
    await evaluate('(() => { const i = document.querySelector("#trIn"); i.value = ""; i.dispatchEvent(new Event("input", { bubbles: true })); i.focus(); })()');
    await cdp('Input.insertText', { text: '  ' + P.items[write.id].accept[0] + ' ' });
    assert.ok(await waitFor('!document.querySelector("#trGo").disabled'), 'ввели код: «Проверить» включилась');
    await checks('ввод кода');
    await tap('#trGo');
    assert.ok(await waitFor('document.querySelector(".tr-res.ok")'), 'код принят (пробелы по краям не в счёт)');
    assert.ok(await evaluate('/годен до/.test(document.querySelector(".tr-res").textContent)'), 'навык подтверждён: виден срок годности');

    // 25.11 «расставьте отступы»: клавиши Tab на телефоне нет, строки сдвигаются кнопками; у второй ученицы, чтобы не мешать очереди первой
    const api2 = `/api/me/${encodeURIComponent(link2.token)}/learn`;
    const ind = await until('indent', api2);
    assert.ok(ind, 'в очереди есть упражнение на отступы');
    await open(link2.path + '#/train', { teacher: false });
    assert.ok(await onScreen(ind.id), 'упражнение на отступы на экране');
    const want = P.items[ind.id].code.split('\n').map((l) => l.match(/^ */)[0].length / 2);
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".tr-row i")].map((i) => Number(i.textContent))'), want.map(() => 0), 'все строки начинают с уровня 0');
    assert.ok(await evaluate('document.querySelector("#trGo").disabled && !document.querySelector(".tr-row code").textContent.startsWith(" ")'), 'пока ничего не сдвинуто, «Проверить» выключена; отступов в строках нет');
    await checks('отступы');
    for (let i = 0; i < want.length; i++) {
      for (let n = 0; n < want[i]; n++) { await evaluate(`document.querySelector('.tr-row[data-row="${i}"]').click()`); await sleep(40); await evaluate('document.querySelector(".tr-moves [data-shift=\'1\']").click()'); await sleep(40); }
    }
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".tr-row i")].map((i) => Number(i.textContent))'), want, 'строки сдвинуты на свои уровни');
    await tap('#trGo');
    assert.ok(await waitFor('document.querySelector(".tr-res.ok")'), 'отступы расставлены верно');

    // «Навыки»: подтверждено N из M, у каждого навыка уровень и срок
    await open(link.path + '#/train', { teacher: false });
    assert.ok(await waitFor('document.querySelector(".tr-card")'), 'кабинет первого ученика');
    await evaluate('location.hash = "#/skills"');
    assert.ok(await waitFor('document.getElementById("app").dataset.view === "skills" && document.querySelectorAll(".tr-les li").length === 26'), '«Навыки»: 26 атомарных навыков трёх занятий первой недели');
    assert.ok(await evaluate('/\\d+ из 26/.test(document.querySelector(".tr-count").textContent) && document.querySelectorAll(".tr-les").length === 3 && !!document.querySelector(".tr-les li.lv-intro") && /годен до/.test(document.querySelector(".tr-les li.lv-intro em").textContent)'), 'подтверждено N из 26; у подтверждённого навыка срок годности');
    assert.ok(await evaluate('document.querySelector(".me-nav a[aria-current] span").textContent === "Тренажёр" && !!document.querySelector(".tr-skills a.action[href=\'/me/train\']")'), 'из «Навыков» одна кнопка: в тренажёр');
    await checks('«Навыки»');
    // тёмная тема: тот же экран без поломок
    await evaluate('document.querySelector("#themeBtn").click()');
    await checks('«Навыки» в другой теме');
    assert.deepEqual(errors(), []);
    // «Потренироваться ещё»: после ответа следующее упражнение, а не снова «Дневная порция готова» (27.12)
    for (let n = 0; n < 60; n++) { const [x] = (await call('GET', api)).today.items; if (!x) break; await call('POST', api + '/answer', { item: x.id, answer: rightOf(P.items[x.id]) }); }
    const one = await until('choice');
    await open('/teacher/', {}); await open(link.path + '#/train', { teacher: false });
    assert.ok(one && await waitFor('document.querySelector("[data-more]")'), 'порция готова, есть кнопка «Потренироваться ещё»');
    await tap('[data-more]');
    assert.ok(await waitFor(`document.querySelector(".tr-body")?.dataset.item === ${JSON.stringify(one.id)}`));
    await tap('[data-opt="0"]'); await tap('#trGo');
    assert.ok(await waitFor('document.querySelector(".tr-res")'));
    await tap('#trGo');
    assert.ok(await waitFor(`document.querySelector(".tr-body") && document.querySelector(".tr-body").dataset.item !== ${JSON.stringify(one.id)}`), 'сразу следующее упражнение');
  } finally { await cdp('Emulation.clearDeviceMetricsOverride'); }
});

// 26.11 (Кирилл по слайдам TypeScript #1): шаблоны движка «без кода» и «компилятор» — на каждом шаге одна часть в фокусе,
// раскладка одна на все шаги и примеры («чтобы ничего не прыгало и не дёргалось при смене»); вопрос с кодом по центру слайда
test('шаблоны «без кода» и «компилятор»: фокус всегда один, при смене шагов и примеров ничего не сдвигается', { skip: !CHROME && 'нет Chrome' }, async () => {
  const layout = (sel) => `[...document.querySelectorAll(".slide.active ${sel}")].map((e) => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(","); }).join("|")`;
  const next = 'document.querySelector(".slide.active [data-action=next-step]").click()';
  await open('/kit/?l=ts/01#4');
  assert.ok(await waitFor('document.querySelectorAll(".slide.active .sc-card").length === 3'), '«без кода»: три карточки');
  await evaluate('document.fonts.ready.then(() => 1)'); await sleep(300); // первый замер — после загрузки шрифтов, а не во время
  const scene = [];
  for (let k = 0; k <= 3; k++) {
    scene.push([await evaluate('document.querySelectorAll(".slide.active .sc-card.is-focus").length'), await evaluate(layout('.sc-card, .sc-say, .sc-wrap > .buttons'))]);
    assert.equal(await evaluate('[...document.querySelectorAll(".slide.active .sc-art")].every((a) => a.querySelector("svg") && !/\\p{Extended_Pictographic}/u.test(a.textContent))'), true, 'рисунок, а не эмодзи');
    if (k < 3) { await evaluate(next); await sleep(150); }
  }
  assert.deepEqual(scene.map((x) => x[0]), [1, 1, 1, 0], 'в фокусе одна карточка; на выводе в фокусе фраза');
  assert.equal(new Set(scene.map((x) => x[1])).size, 1, '«без кода»: карточки и фраза на своих местах на всех шагах: ' + scene.map((x) => x[1]).join(' / '));
  await evaluate('location.hash = "#6"');
  assert.ok(await waitFor('document.querySelectorAll(".slide.active .conv-pick").length === 6'), '«компилятор»: шесть примеров');
  const states = [];
  for (let c = 0; c < 6; c++) {
    await evaluate(`document.querySelectorAll(".slide.active .conv-pick")[${c}].click()`); await sleep(150);
    for (let k = 0; k < 3; k++) {
      states.push([await evaluate('document.querySelectorAll(".slide.active .cp-main .is-focus").length'), await evaluate(layout('.cp-src .code-window, .cp-err, .cp-out .code-window, .cp-say, .cp-wrap > .buttons')), await evaluate('[...document.querySelectorAll(".slide.active .cp-main .code-pre")].map((p) => p.style.fontSize).join()')]);
      if (k < 2) { await evaluate(next); await sleep(120); }
    }
  }
  assert.ok(states.every((x) => x[0] === 1), 'на каждом шаге в фокусе одна часть');
  assert.equal(new Set(states.map((x) => x[1] + x[2])).size, 1, '«компилятор»: одна раскладка и один шрифт на 6 примеров и 3 шага');
  // у показанной ошибки — объяснение по-русски; до своего шага ответ закрыт подсказкой
  await evaluate('document.querySelectorAll(".slide.active .conv-pick")[0].click()'); await sleep(120);
  assert.equal(await evaluate('getComputedStyle(document.querySelector(".slide.active .cp-err-in")).visibility'), 'hidden', 'до шага ответ закрыт');
  await evaluate(next); await sleep(120);
  assert.match(await evaluate('document.querySelector(".slide.active .cp-err p").innerText'), /Строку нельзя положить туда, где ждут число/);
  // 27.12 (Кирилл: «тест по уроку был не в презентации, а только для открытия дз»): слайда теста и ссылок на тест в презентации нет
  assert.equal(await evaluate('L.slides.some((x) => x.type === "test" || /\\/quiz\\//.test(JSON.stringify(x)))'), false, 'теста урока в презентации нет');
  await evaluate('location.hash = "#12"'); await sleep(120);
  assert.equal(await evaluate('L.slides.some((x) => x.type === "rest")'), false, 'слайда «Перерыв» нет');
  const testHash = await evaluate('location.hash');
  await evaluate('document.getElementById("breakBtn").click()');
  assert.ok(await waitFor('!document.getElementById("breakOverlay").hidden && /Продолжаем в/.test(document.getElementById("breakBack").textContent)'), 'перерыв открылся: таймер и время возвращения');
  await evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight", bubbles: true }))');
  assert.equal(await evaluate('location.hash'), testHash, 'во время перерыва стрелки не листают слайды');
  await evaluate('window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))');
  assert.equal(await evaluate('document.getElementById("breakOverlay").hidden'), true, 'Esc возвращает к уроку');
  // 26.11 (Кирилл: «итог: нужно, чтобы я в конце обобщил всё, что прошли за урок»): главное по каждой теме открывается по пробелу,
  // в фокусе одна строка, раскладка одна на все шаги
  for (let n = 15; n <= 45 && !(await evaluate('!!document.querySelector(".slide.active .fin-list")')); n++) { await evaluate(`location.hash = "#${n}"`); await sleep(80); }
  assert.ok(await waitFor('document.querySelectorAll(".slide.active .fin-list li").length === 5'), 'итог: пять тем урока');
  await sleep(700);
  const fin = () => evaluate('[document.querySelectorAll(".slide.active .fin-list li.open").length, document.querySelectorAll(".slide.active .fin-list li.now").length, ' + layout('.fin-list li, .fin-bar') + ']');
  const [o0, n0, l0] = await fin();
  assert.deepEqual([o0, n0], [0, 0], 'в начале главное закрыто');
  for (let k = 1; k <= 5; k++) {
    await evaluate('document.dispatchEvent(new KeyboardEvent("keydown", { key: " ", code: "Space", bubbles: true }))'); await sleep(150);
    const [o, n, l] = await fin();
    assert.deepEqual([o, n, l], [k, 1, l0], `итог, шаг ${k}: открыто ${k}, в фокусе одна строка, ничего не сдвинулось`);
  }
  // 26.11 (Кирилл: «текст не сверху, а центрируй, номера тоже»): в строке итога номер, тема, главное и «К слайду» на одной средней линии
  assert.ok(await evaluate('[...document.querySelectorAll(".slide.active .fin-list li")].every((li) => { const m = (e) => { const r = e.getBoundingClientRect(); return r.top + r.height / 2; }; return [".fin-n", ".fin-text b", ".fin-gist", ".fin-go"].every((q) => !li.querySelector(q) || Math.abs(m(li.querySelector(q)) - m(li)) <= 4); })'), 'итог: всё в строке по центру');
  // 26.11 (Кирилл: «что это за линия в меню?»): без трансляции пустого блока её состояния в меню нет
  assert.equal(await evaluate('document.getElementById("menuLive").getBoundingClientRect().height'), 0, 'в меню нет пустой полосы');
  // 26.11 (Кирилл: «как эту часть визуально лучше сделать?»): блок задания — одна карточка: подпись словами, шаги своего
  // направления (TypeScript запускают npm start, а не index.html), одна яркая кнопка
  // 27.11 (SPEC.md §7.23): слайд 20 — практика урока с таймером, 21 — дополнительное задание без таймера (19 — «Печатаем код», с 12.12)
  for (let n = 1; n <= 45 && !(await evaluate('/Дополнительно/.test(document.querySelector(\".slide.active .task-card .caps\")?.textContent || \"\")')); n++) { await evaluate(`location.hash = "#${n}"`); await sleep(80); }
  assert.ok(await waitFor('document.querySelector(".slide.active .task-card")'), 'карточка дополнительного задания');
  assert.deepEqual(await evaluate('(() => { const s = document.querySelector(".slide.active"); return [s.querySelector(".task-card .caps").textContent, s.querySelectorAll(".task-side .primary").length, !!s.querySelector(".task-extra")]; })()'),
    ['Дополнительно · по желанию', 0, true], 'дополнительное задание: без таймера, «для тех, кто сделал практику урока»');
  for (let n = 1; n <= 45 && !(await evaluate('/Самостоятельное задание/.test(document.querySelector(\".slide.active .task-card .caps\")?.textContent || \"\")')); n++) { await evaluate(`location.hash = "#${n}"`); await sleep(80); }
  assert.ok(await waitFor('/Самостоятельное задание/.test(document.querySelector(".slide.active .task-card .caps")?.textContent || "")'), 'карточка практики урока');
  assert.deepEqual(await evaluate('(() => { const s = document.querySelector(".slide.active"), f = s.querySelector(".task-card .flow").textContent; return [/materials\\//i.test(s.querySelector(".task-card .caps").textContent), /npm start/.test(f), /index\\.html/.test(f), s.querySelectorAll(".task-side .primary").length, !!s.querySelector(".task-links a[download]")]; })()'),
    [false, true, false, 1, true], 'подпись без имени папки, шаги TypeScript, одна яркая кнопка, ссылка на задание рядом с шагами');
  // 26.11 (Кирилл: «пустое место не нравится»): свободное место карточки занимает таймер — сверху и снизу только поля карточки
  assert.ok(await evaluate('(() => { const c = document.querySelector(".slide.active .task-card"), r = c.getBoundingClientRect(), k = [...c.children], pad = parseFloat(getComputedStyle(c).paddingTop) * r.height / c.offsetHeight; return k[0].getBoundingClientRect().top - r.top <= pad + 4 && r.bottom - k[k.length - 1].getBoundingClientRect().bottom <= pad + 4; })()'), 'в карточке задания нет пустых полос');
  // 26.11 (Кирилл: «при нажатии добавляется ответ и смещается код»): карточка «Как думаете» в тёмной теме — код на месте после открытия
  await evaluate('document.body.classList.remove("light")');
  for (let n = 1; n <= 45 && !(await evaluate('document.querySelectorAll(\".slide.active .guess-card.gfile\").length >= 4')); n++) { await evaluate(`location.hash = "#${n}"`); await sleep(80); }
  assert.ok(await waitFor('document.querySelectorAll(".slide.active .guess-card.gfile").length >= 4'));
  await sleep(700);
  const gpos = 'JSON.stringify([...document.querySelectorAll(".slide.active .guess-card.gfile")].slice(0, 4).map((c) => { const r = c.querySelector(".gf-code").getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width)]; }))';
  const g0 = await evaluate(gpos);
  await evaluate('document.querySelectorAll(".slide.active .guess-card.gfile")[0].click()'); await sleep(200);
  assert.equal(await evaluate(gpos), g0, 'код в карточках не сдвинулся после открытия (тёмная тема)');
  await evaluate('document.body.classList.add("light")');
  // вопрос с кодом: стоит по центру слайда, при ответе разбор занимает своё место и ничего не двигается
  await evaluate('location.hash = "#2"');
  assert.ok(await waitFor('document.querySelector(".slide.active .feedback.pending")'));
  await sleep(700); // слайд доехал (анимация перехода), только потом замер
  const before = await evaluate(layout('.quiz-question, .quiz-options, .code-window, .quiz-after .feedback'));
  const gap = await evaluate('(() => { const s = document.querySelector(".slide.active").getBoundingClientRect(), c = document.querySelector(".slide.active .slide-content"), k = [...c.children]; const top = k[0].getBoundingClientRect().top - s.top, bottom = s.bottom - k[k.length - 1].getBoundingClientRect().bottom; return Math.abs(top - bottom); })()');
  assert.ok(gap < 120, 'вопрос с кодом по центру слайда: сверху и снизу поровну (разница ' + gap + ')');
  await evaluate('document.querySelector(".slide.active [data-action=answer]").click()'); await sleep(150);
  const after = await evaluate(layout('.quiz-question, .quiz-options, .code-window, .quiz-after .feedback'));
  assert.equal(after, before, 'после ответа ничего не сдвинулось: было ' + before + ', стало ' + after);
  assert.deepEqual(errors(), []);
});

// 26.11 (Кирилл по первому слайду TypeScript #1: «на первом слайде всегда писалась тема урока, а не её описание»; «серый цвет
// отвратительно выглядит»): заголовок обложки — тема урока из его названия во всех видах обложки; описания под ним нет
test('обложка: заголовок — тема урока, без описания под ним; у TypeScript #1 цели — одно умение словами', { skip: !CHROME && 'нет Chrome' }, async () => {
  const h1 = 'document.querySelector(".slide.active.cover h1")';
  for (const [lesson, title] of [['ts/01', 'Зачем TypeScript и первая настройка'], ['start/01', 'Как страница превращается в код'], ['js/21', 'Модули: import и export'], ['react/01', 'Переход к React: Vite, JSX и условия']]) {
    await open('/kit/?l=' + lesson);
    assert.ok(await waitFor(h1), lesson + ': обложка');
    assert.equal(await evaluate(h1 + '.innerText.replace(/\\s+/g, " ").trim()'), title, lesson + ': заголовок — тема урока');
    assert.equal(await evaluate('!!document.querySelector(".slide.active .cover-why")'), false, lesson + ': описания под темой нет');
  }
  await open('/kit/?l=ts/01');
  assert.ok(await waitFor('document.querySelectorAll(".cover-goals li").length === 5'));
  assert.deepEqual(await evaluate('[...document.querySelectorAll(".cover-goals li")].map((li) => li.innerText.trim())'),
    ['Объяснить, зачем нужен TypeScript', 'Указать тип переменной и массива', 'Определить тип, который TypeScript выведет сам', 'Указать типы параметров и результата функции', 'Выбрать unknown вместо any для данных неизвестного типа']);
  assert.deepEqual(errors(), []);
});

// 27.11 (Кирилл, Git #3 слайды 10 и 11: «доработай визуал, чтобы в презентациях таких проблем не было»): у вопроса без кода
// ширина вариантов шла по длине текста — короткие ответы сжимались в левую половину экрана, длинные вставали во всю ширину.
// Проверка на широком экране: в каждом таком вопросе нескольких уроков варианты и рамка разбора во всю ширину слайда
test('вопросы на широком экране: без кода — варианты и разбор во всю ширину; с кодом — низ вариантов на линии разбора', { skip: !CHROME && 'нет Chrome' }, async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1920, height: 1080, deviceScaleFactor: 1, mobile: false });
  try {
    const bad = [];
    let quizzes = 0, codeQuizzes = 0;
    for (const lesson of ['git/03', 'htmlx/14', 'htmlx/16']) { // в них вопросы без кода с короткими (Git #3 #10) и длинными ответами
      await open('/kit/?l=' + lesson);
      assert.ok(await waitFor('/Слайд 1 из \\d+/.test(document.querySelector(".slide.active")?.getAttribute("aria-label") || "")'), lesson + ': открылась');
      const r = await evaluate(`(async () => {
        const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), out = [];
        const total = +document.querySelector(".slide.active").getAttribute("aria-label").match(/из (\\d+)/)[1];
        let seen = 0, codeq = 0;
        for (let i = 1; i <= total; i++) {
          location.hash = "#" + i; await sleep(120);
          const s = document.querySelector(".slide.active"), g = s && s.querySelector(".quiz-grid.plain");
          // 27.11 (Кирилл про HTML #2 слайд 4): у вопроса с кодом варианты тянутся до низа разбора, «Ответить ещё раз» до ответа не виден
          const cg = s && s.querySelector(".quiz-grid:not(.plain)");
          if (cg && cg.querySelector(".quiz-right")) {
            codeq++;
            const o = [...cg.querySelectorAll(".answer-option")], lb = o[o.length - 1].getBoundingClientRect().bottom, rb = cg.querySelector(".quiz-after").getBoundingClientRect().bottom;
            if (Math.abs(lb - rb) > 30) out.push(i + " низ вариантов и разбора: " + Math.round(lb - rb));
            const off = cg.querySelector(".quiz-after .small-btn.off");
            if (off && getComputedStyle(off).visibility !== "hidden") out.push(i + " видна кнопка «Ответить ещё раз» до ответа");
          }
          if (!g) continue;
          seen++;
          const full = s.querySelector(".slide-content").getBoundingClientRect().width;
          for (const [name, q] of [["вопрос", ".quiz-grid.plain"], ["варианты", ".quiz-options"], ["разбор", ".quiz-after"]]) {
            const w = s.querySelector(q).getBoundingClientRect().width;
            if (w < full * 0.97) out.push(i + " " + name + ": " + Math.round(w) + " из " + Math.round(full));
          }
        }
        return { out, seen, codeq }; })()`);
      bad.push(...r.out.map((x) => lesson + ' #' + x));
      quizzes += r.seen; codeQuizzes += r.codeq;
    }
    assert.ok(quizzes >= 6 && codeQuizzes >= 10, 'проверено вопросов без кода: ' + quizzes + ', с кодом: ' + codeQuizzes);
    assert.deepEqual(bad, [], 'вопросы без кода во всю ширину, у вопросов с кодом низ вариантов на линии разбора');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 27.11 (Кирилл: «ВМЕСТЕ, чтобы была самостоятельной, а САМИ дополнительным заданием»; SPEC.md §7.23): практика урока каждый делает
// сам — «Практика урока · N минут» и таймер; дополнительное задание без таймера, «для тех, кто сделал практику урока» 22.12: «Практика урока» называется «Самостоятельное задание», как у Кирилла (SPEC.md §7.35)
test('практика урока каждый делает сам, дополнительное задание без таймера', { skip: !CHROME && 'нет Chrome' }, async () => {
  await open('/kit/?l=htmlx/16');
  assert.ok(await waitFor('/Слайд 1 из \\d+/.test(document.querySelector(".slide.active")?.getAttribute("aria-label") || "")'));
  const r = await evaluate(`(async () => {
    const sleep = (ms) => new Promise((ok) => setTimeout(ok, ms)), out = {};
    const total = +document.querySelector(".slide.active").getAttribute("aria-label").match(/из (\\d+)/)[1];
    for (let i = 1; i <= total; i++) {
      location.hash = "#" + i; await sleep(120);
      const s = document.querySelector(".slide.active"), caps = s.querySelector(".task-card .caps");
      if (!caps) continue;
      out[caps.textContent.split(" · ")[0]] = { caps: caps.textContent, timer: !!s.querySelector("#timerDisplay"), extra: s.querySelector(".task-extra")?.textContent || "", tag: s.querySelector(".intro .tag")?.textContent.replace(/^\\d+\\s*\\/\\s*/, "").trim().toLowerCase() || "" };
    }
    return out; })()`);
  // 02.01: первые 10 минут практики у проекта урока, остальное у практики урока
  assert.match(r['Самостоятельное задание']?.caps || '', /^Самостоятельное задание · 3[0-4] минут/, 'практика урока со всем временем практики без проекта урока');
  assert.equal(r['Самостоятельное задание'].timer, true, 'у практики урока таймер');
  assert.equal(r['Самостоятельное задание'].tag, 'каждый сам');
  assert.equal(r['Дополнительно']?.caps, 'Дополнительно · по желанию');
  assert.equal(r['Дополнительно'].timer, false, 'у дополнительного задания таймера нет');
  assert.match(r['Дополнительно'].extra, /Для тех, кто сделал практику урока/);
  assert.equal(r['Дополнительно'].tag, 'по желанию');
  assert.deepEqual(errors(), []);
});

// 27.11 (Кирилл: «добавить кнопку для перерыва, чтобы слайд с таймером перерыва открывался по желанию учителя»; «чтобы ученики,
// когда смотрят трансляцию презентации, могли тему сами менять»): «Перерыв» в нижней «таблетке» у преподавателя; перерыв приходит
// ученику на трансляции без кнопок и уходит, когда преподаватель его закрыл; на телефоне у ученика своя кнопка темы
ui('перерыв кнопкой в «таблетке»; ученик на трансляции видит перерыв и сам меняет тему', async () => {
  await open('/kit/?l=js/14');
  assert.ok(await waitFor('document.querySelector("#topbar #breakBtn")'), '«Перерыв» в нижней «таблетке»');
  assert.equal(await evaluate('document.querySelector("#topbar #breakBtn").textContent'), 'Перерыв');
  await evaluate('document.getElementById("breakBtn").click()');
  assert.ok(await waitFor('!document.getElementById("breakOverlay").hidden'), 'кнопка открывает перерыв');
  await evaluate('document.getElementById("breakEnd").click()');
  assert.ok(await waitFor('document.getElementById("breakOverlay").hidden'), '«Продолжить урок» закрывает перерыв');

  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now(), mode: 'live', slide: 2, st: {} } });
    await open(`/js/14/?live=${seed.code}`, { teacher: false });
    if (await waitFor("document.querySelector('#attMail')", 2500)) {
      await bindByPin(seed.code, seed.pin);
    }
    assert.ok(await waitFor('document.body.classList.contains("live-follow")'), 'ученик следует за преподавателем');
    assert.equal(await evaluate('getComputedStyle(document.getElementById("breakBtn")).display'), 'none', 'у ученика кнопки «Перерыв» нет');
    // тема: своя кнопка в углу телефона, меняет тему только у этого ученика
    assert.ok(await waitFor('getComputedStyle(document.getElementById("themeFloat")).display !== "none"'), 'кнопка темы на телефоне видна');
    const was = await evaluate('document.body.classList.contains("light")');
    await evaluate('document.getElementById("themeFloat").click()');
    assert.equal(await evaluate('document.body.classList.contains("light")'), !was, 'тема сменилась');
    // 02.12: пауза между сменами темы (docs/UX.md §5з44): повторное нажатие и клавиша T сразу не срабатывают
    await evaluate('document.getElementById("themeFloat").click(); document.dispatchEvent(new KeyboardEvent("keydown", { key: "t", bubbles: true }))');
    assert.deepEqual(await evaluate('[document.body.classList.contains("light"), document.body.classList.contains("theme-wait"), Number(getComputedStyle(document.getElementById("themeFloat")).opacity) < 1]'), [!was, true, true], 'второе нажатие сразу: тема та же, кнопка бледная');
    assert.ok(await waitFor('!document.body.classList.contains("theme-wait")', 6000), 'пауза кончилась');
    await evaluate('document.getElementById("themeFloat").click()');
    assert.equal(await evaluate('document.body.classList.contains("light")'), was, 'после паузы тема меняется снова');
    // перерыв преподавателя приходит ученику: таймер без кнопок управления
    await call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now(), mode: 'live', slide: 2, st: {}, brk: { left: 300, run: true } } });
    assert.ok(await waitFor('!document.getElementById("breakOverlay").hidden', 12000), 'ученик видит перерыв');
    assert.match(await evaluate('document.getElementById("breakTime").textContent'), /^0[45]:\d\d$/);
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".break-pick")).display'), 'none', 'кнопок управления перерывом у ученика нет');
    await call('PUT', `/api/live/${seed.code}`, { state: { seq: Date.now(), mode: 'live', slide: 2, st: {}, brk: null } });
    assert.ok(await waitFor('document.getElementById("breakOverlay").hidden', 12000), 'перерыв закрылся у ученика вместе с преподавателем');
    assert.deepEqual(errors(), []);
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 27.11 (Кирилл: «этот стартовый экран и отдельная страница входа для преподавателя не нужны. Сразу страница для входа ученика текущая
// должна открываться. Она же должна и для учителя работать»): главная — экран входа; сотрудник входит в той же карточке; кабинет без
// входа ведёт туда же и после входа возвращает на тот же раздел
// 02.01: после Enter поле кода оставалось сдвинутым вправо и не ехало вниз: ученик не видел, где пишет; «/» в конце и оборванный адрес
ui('поле кода едет за курсором по Enter; раздел кабинета узнаётся с «/» в конце и по оборванному адресу', async () => {
  await open('/me/', { teacher: false });
  await evaluate(`import('/app/core.js').then((m) => { window.coreM = m; document.body.innerHTML = '<div id="h" style="width:500px"></div><style>.editor{height:200px}</style>'; window.ed = m.createEditor(document.getElementById('h'), { value: 'x'.repeat(200), lang: 'js' }); window.edOk = 1; })`);
  assert.ok(await waitFor('window.edOk'));
  const enter = "ed.textarea.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }))";
  await evaluate(`ed.textarea.setSelectionRange(200, 200); ed.textarea.scrollLeft = 300; ${enter}`);
  assert.equal(await evaluate('ed.textarea.scrollLeft'), 0, 'новая строка видна с начала');
  await evaluate(`for (let i = 0; i < 20; i++) ${enter}`);
  assert.ok(await evaluate('ed.textarea.scrollTop > 0 && ed.textarea.scrollHeight - ed.textarea.clientHeight - ed.textarea.scrollTop < 2'), 'нижняя строка видна');
  for (const [url, want] of [['/me/lesson/js/13/', 'lesson/js/13'], ['/me/%D0', '%D0']]) assert.equal(await evaluate(`history.replaceState(null, '', '${url}'), coreM.here()`), want);
});

ui('один экран входа: главная открывает вход, сотрудник входит в той же карточке и возвращается на свой раздел', async () => {
  // устройство без запомненного ученика (запомненный ученик с главной попадает в свой кабинет — так и должно быть)
  await open('/me/', { teacher: false });
  const kept = await evaluate("JSON.stringify([localStorage.getItem('mlp_me'), localStorage.getItem('mlp_device')])");
  await evaluate("localStorage.removeItem('mlp_me'); localStorage.removeItem('mlp_device'); localStorage.removeItem('mlp_acc')");
  await open('/', { teacher: false });
  assert.ok(await waitFor("location.pathname === '/me/' && document.querySelector('#enForm [name=login]')"), 'главная — экран входа ученика по логину');
  assert.ok(!(await evaluate("/Тест после урока|Итоговый тест/.test(document.body.innerText)")), 'стартового экрана со ссылками нет');
  await evaluate("document.getElementById('enStaff').click()");
  assert.ok(await waitFor("document.querySelector('#loginForm #login') && document.querySelector('#loginForm #pw') && location.search === '?staff=1'"), 'вход сотрудника в той же карточке');
  assert.ok(await evaluate("document.getElementById('enStudent') && !document.querySelector('#enForm')"), 'вернуться к входу ученика можно');
  await evaluate("document.getElementById('enStudent').click()");
  assert.ok(await waitFor("document.querySelector('#enForm [name=login]') && location.search === ''"), 'снова вход ученика по логину');
  // кабинет без входа → общий экран входа → после входа тот же раздел
  await open('/teacher/program', { teacher: false });
  assert.ok(await waitFor("location.pathname === '/me/' && new URLSearchParams(location.search).get('next') === '/teacher/program' && document.querySelector('#loginForm')"), 'кабинет без входа ведёт на общий экран входа');
  await evaluate("document.querySelector('#pw').value = 'не тот'; document.querySelector('#loginForm').requestSubmit()");
  assert.ok(await waitFor("/Неверный/.test(document.getElementById('err').textContent)"), 'неверный пароль — понятная ошибка');
  await evaluate("document.querySelector('#pw').value = 'ui-pass'; document.querySelector('#loginForm').requestSubmit()");
  assert.ok(await waitFor("location.pathname === '/teacher/program'", 10000), 'после входа — тот же раздел кабинета');
  // чужой адрес в next не уводит с сайта
  await open('/me/?staff=1&next=' + encodeURIComponent('//evil.example/'), { teacher: true });
  assert.ok(await waitFor("location.pathname === '/teacher/'", 10000), 'вошедший сотрудник с чужим next попадает в свой кабинет');
  // запомненный на устройстве ученик (компьютер класса) не закрывает собой вход сотрудника
  await open('/me/', { teacher: false });
  await evaluate(`(() => { const [k, d] = JSON.parse(${JSON.stringify(kept)}); localStorage.setItem('mlp_me', k || 'k-test'); if (d) localStorage.setItem('mlp_device', d); })()`);
  await open('/me/?staff=1', { teacher: false });
  await sleep(1500);
  assert.ok(await evaluate("!!document.querySelector('#loginForm #pw') && !document.querySelector('.me-in')"), 'форма сотрудника, а не кабинет запомненного ученика');
  await evaluate(`(() => { const [k, d] = JSON.parse(${JSON.stringify(kept)}); k ? localStorage.setItem('mlp_me', k) : localStorage.removeItem('mlp_me'); d ? localStorage.setItem('mlp_device', d) : localStorage.removeItem('mlp_device'); })()`);
  assert.deepEqual(errors(), []);
});

// 25.11 презентация, собранная движком-конструктором (docs/ENGINE-TZ.md, раздел 4): преподаватель открывает /kit/?l=урок и видит
// урок по формуле «обложка → объяснение → тест → перерыв → практика → итог» в том же виде, что остальные презентации.
test('презентация урока, собранная движком: первый урок из навыков и HTML #1 листаются целиком, слайды объяснения живые', { skip: !CHROME && 'нет Chrome' }, async () => {
  const active = '.slide.active';
  // каждый слайд открывается; у слайда по шагам проходится каждое состояние: ничего не обрезано ни в одном
  const walk = async (lesson, count) => {
    await open('/kit/?l=' + lesson);
    assert.ok(await waitFor(`document.querySelector(".slide.active")?.getAttribute("aria-label") === "Слайд 1 из ${count}"`), `${lesson}: открылась, слайдов ${count}`);
    assert.ok(await evaluate('document.body.classList.contains("is-kit") && getComputedStyle(document.getElementById("liveBtn")).display !== "none"'), `${lesson}: вид преподавателя, по нему можно вести трансляцию (26.11)`);
    const seen = [];
    for (let n = 1; n <= count; n++) {
      await evaluate(`location.hash = "#${n}"`);
      assert.ok(await waitFor(`document.querySelector(".slide.active")?.getAttribute("aria-label") === "Слайд ${n} из ${count}"`), `${lesson}: слайд ${n}`);
      seen.push(await evaluate(`(() => { const s = () => document.querySelector("${active}"); const fit = () => s().scrollHeight <= s().clientHeight + 2 && s().scrollWidth <= s().clientWidth + 2;
        const type = s().className.match(/type-(\\w+)/)[1], text = s().innerText.trim().length > 20, fits = [fit()];
        const sets = () => [...s().querySelectorAll("[data-action='set-step']:not(:disabled)")];
        for (let k = 0; k < sets().length; k++) { sets()[k].click(); fits.push(fit()); }
        for (let g = 0; g < 12; g++) { const b = s().querySelector("[data-action='next-step']"); if (!b || b.disabled) break; b.click(); fits.push(fit()); }
        return [type, text, fits.every(Boolean), fits.length]; })()`));
    }
    assert.ok(seen.every(([, text]) => text), `${lesson}: пустых слайдов нет`);
    assert.deepEqual(seen.map(([t, , fits], i) => (fits ? null : `${i + 1}:${t}`)).filter(Boolean), [], `${lesson}: ни один слайд не обрезан ни в одном состоянии`);
    assert.deepEqual(errors(), [], `${lesson}: ошибок на странице нет`);
    return seen;
  };
  const key = async (k, code, vk) => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: vk, ...(type === 'keyDown' && k === ' ' ? { text: ' ' } : {}) }); };
  const space = () => key(' ', 'Space', 32);
  const at = async (n) => { await evaluate(`location.hash = "#${n}"`); assert.ok(await waitFor(`document.querySelector("${active}")?.getAttribute("aria-label") === "Слайд ${n} из 24"`), 'слайд ' + n); };
  const txt = (sel) => evaluate(`[...document.querySelectorAll(${JSON.stringify(active + ' ' + sel)})].map((e) => e.textContent.trim())`);
  // страница в окне браузера на слайде: настоящий HTML в своём дереве (shadow DOM), а не iframe: при шаге она не гаснет
  const page = () => evaluate(`document.querySelector("${active} .kx-pageview")?.shadowRoot?.querySelector(".pg")?.innerHTML || ""`);
  const codeLines = () => txt('.kx-code .code-line:not(.kx-sizer):not(.kx-gap)');

  // 25.11 первый урок собран из навыков (Кирилл: «список навыков, которые за урок мы изучим, затем движок сам слайды составляет»)
  const start = await walk('start/01', 24);
  assert.deepEqual(start.map(([t]) => t), ['cover', 'stage', 'stage', 'stage', 'quiz', 'stage', 'quiz', 'stage', 'quiz', 'stage', 'quiz', 'stage', 'quiz', 'stage', 'stage', 'quiz', 'stage', 'stage', 'indent', 'stage', 'quiz', 'task', 'task', 'end']);
  assert.ok(start.filter(([t]) => t === 'stage').every(([, , , states]) => states >= 2), 'у каждого слайда объяснения несколько состояний: он листается внутри');

  // обход оставил каждый слайд в последнем состоянии: дальше смотрим урок заново, как его откроет преподаватель
  await open('/kit/?l=start/01');
  assert.ok(await waitFor(`document.querySelector("${active}")?.getAttribute("aria-label") === "Слайд 1 из 24"`));

  // 25.11 (Кирилл по снимку слайда 12: «надо, чтобы ничего не смещалось при нажатии на кнопки, цвета чтобы не менялись, всё было ровно»).
  // У каждого слайда объяснения в каждом его состоянии: блоки на тех же местах и того же размера, шрифт кода тот же,
  // строка кода и коробка, которые есть в соседних кадрах, стоят там же и того же цвета.
  await evaluate('(() => { const st = document.createElement("style"); st.id = "noEnter"; st.textContent = ".slide.active{animation:none!important}"; document.head.append(st); })()'); // анимация входа слайда замеру не нужна
  const shifts = (count) => evaluate(`(async () => {
    if (!document.getElementById("noEnter")) { const st = document.createElement("style"); st.id = "noEnter"; st.textContent = ".slide.active{animation:none!important}"; document.head.append(st); }
    const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
    const S = () => document.querySelector("${active}");
    const snap = () => { const out = {}; S().querySelectorAll("[data-fix], .intro, .pane, .pane-heading").forEach((e, i) => { const r = e.getBoundingClientRect(); out[(e.dataset.fix || e.className.split(" ")[0]) + "#" + i] = [r.left, r.top, r.width, r.height].map((v) => Math.round(v * 2) / 2).join(","); });
      const pre = S().querySelector(".kx-code .code-pre"), sn = S().querySelector(".kx-snip code"); if (pre) out["шрифт кода"] = getComputedStyle(pre).fontSize; if (sn) out["шрифт записи"] = getComputedStyle(sn).fontSize; return out; };
    const lines = () => Object.fromEntries([...S().querySelectorAll(".kx-code .code-line:not(.kx-gap):not(.kx-sizer)")].map((l) => { const r = l.lastElementChild.getBoundingClientRect(); return [l.lastElementChild.textContent.trim(), Math.round(r.top) + ":" + Math.round(r.left)]; }));
    const boxes = () => Object.fromEntries([...S().querySelectorAll(".kx-box:not(.ghost)")].map((b) => { const r = b.getBoundingClientRect(); return [b.querySelector(".kx-box-name").firstChild.textContent, [r.left, r.top, r.width, r.height].map(Math.round).join(",") + " " + getComputedStyle(b).backgroundColor + " " + getComputedStyle(b).borderTopColor]; }));
    const bad = []; let checked = 0, slides = 0;
    for (let n = 1; n <= ${count}; n++) {
      location.hash = "#" + n; await sleep(120);
      const type = S().className.match(/type-(\\w+)/)[1];
      if (!["stage", "points", "indent", "task", "quiz", "rest", "end"].includes(type)) continue;
      slides++;
      const states = [], L = [], B = [];
      const rec = () => { states.push(snap()); L.push(lines()); B.push(boxes()); checked++; };
      rec();
      const sets = () => [...S().querySelectorAll("[data-action='set-step']:not(:disabled)")];
      for (let k = 0; k < sets().length; k++) { sets()[k].click(); rec(); }
      for (let g = 0; g < 12; g++) { const b = S().querySelector("[data-action='next-step']"); if (!b || b.disabled) break; b.click(); rec(); }
      // 26.11: вопрос (каждый вариант и «ответить ещё раз»), перерыв (старт и сброс таймера), итог (ответы открываются по одному)
      if (type === "quiz") { const n = S().querySelectorAll(".answer-option").length; for (let k = 0; k < n; k++) { S().querySelectorAll(".answer-option")[k].click(); rec(); } S().querySelector("[data-action='reset-answer']:not(:disabled)")?.click(); rec(); }
      if (type === "rest") for (const a of ["timer", "timer-reset"]) { S().querySelector("[data-action='" + a + "']").click(); rec(); }
      if (type === "indent") for (const sel of [".kx-row[data-value='1']", "[data-action='ind-move'][data-value='1']", "[data-action='ind-check']", ".kx-row[data-value='2']", "[data-action='ind-move'][data-value='1']", "[data-action='ind-move'][data-value='1']", ".kx-row[data-value='3']", "[data-action='ind-move'][data-value='1']", "[data-action='ind-check']"]) { S().querySelector(sel).click(); rec(); }
      // у вопроса место под разбор движок резервирует по замеру высоты: допуск одна точка (на экране это меньше точки)
      const near = (a, b) => { const x = String(a).split(","), y = String(b).split(","); return x.length === y.length && x.every((v, i) => Math.abs(parseFloat(v) - parseFloat(y[i])) <= 1); };
      for (const key of new Set(states.flatMap((x) => Object.keys(x)))) { const vals = [...new Set(states.map((x) => x[key]))]; if (vals.length > 1 && !(type === "quiz" && vals.every((v) => near(v, vals[0])))) bad.push(n + " " + type + " " + key + ": " + vals.slice(0, 3).join(" | ")); }
      if (S().querySelector(".kx.by-steps")) for (let i = 1; i < L.length; i++) for (const [t, pos] of Object.entries(L[i])) if (L[i - 1][t] && L[i - 1][t] !== pos) bad.push(n + " строка «" + t.slice(0, 20) + "»: " + L[i - 1][t] + " → " + pos);
      for (let i = 1; i < B.length; i++) for (const [t, v] of Object.entries(B[i])) if (B[i - 1][t] && B[i - 1][t] !== v) bad.push(n + " коробка «" + t + "»: " + B[i - 1][t] + " → " + v);
    }
    return { bad, checked, slides };
  })()`);
  const moved = await shifts(24);
  assert.deepEqual(moved.bad, [], 'при нажатии ничего не сдвигается и не меняет цвет');
  assert.ok(moved.slides === 23 && moved.checked >= 90, `проверены все живые слайды во всех состояниях: слайдов ${moved.slides}, состояний ${moved.checked}`);
  await open('/kit/?l=start/01');
  await cdp('Page.reload'); await sleep(600);
  assert.ok(await waitFor(`document.querySelector("${active}")?.getAttribute("aria-label") === "Слайд 1 из 24"`));

  // обложка как у всех уроков (26.11, Кирилл: «Раздел и номер урока в этом разделе. Тема урока. Список того, что они смогут
  // делать после урока»; docs/STANDARD.md §2.6.0): «СТАРТ · УРОК 1», тема, «После урока вы сможете», «Начать урок» и «Состав урока»
  await at(1);
  assert.deepEqual(await txt('.cover-goals li'), ['Найти теги в коде страницы', 'Написать элемент целиком', 'Определить, какой элемент лежит внутри другого', 'Расставить отступы по уровням вложенности']);
  assert.ok(await evaluate(`(() => { const s = document.querySelector("${active}"), t = s.innerText;
    return /СТАРТ\\s+УРОК 1/.test(s.querySelector(".overline").innerText) && /Как страница превращается в код/.test(s.querySelector("h1").innerText) && /После урока вы сможете/i.test(t)
      && !/Сегодня разберём|Главная цель/i.test(t) && !!s.querySelector("[data-action='next-slide']") && !!s.querySelector("[data-action='outline']"); })()`), 'обложка: раздел и номер, тема, что сможете, две кнопки');

  // 25.11 «Состав урока» (Кирилл: «…а были конкретные навыки атомарные и презентацию собрал движок»): преподаватель видит, как
  // урок собран: расклад 90 минут, навыки урока по порядку, у каждого свои слайды и минуты; может перейти к любому слайду
  await evaluate(`document.querySelector("${active} [data-action='outline']").click()`);
  assert.ok(await waitFor('!document.getElementById("outlineOverlay").hidden'), 'кнопка на обложке открыла «Состав урока»');
  const comp = await evaluate(`(() => { const o = document.getElementById("outlineOverlay"), t = (sel) => [...o.querySelectorAll(sel)].map((e) => e.textContent.trim());
    return { head: o.querySelector("h2").textContent, parts: t(".kx-plan-row b"), names: t(".kx-plan-row i"), groups: t(".kx-ol-head b"), mins: t(".kx-ol-head span"), slides: o.querySelectorAll("[data-slide]").length, text: o.querySelector(".kx-plan p").textContent, tags: t("[data-slide] em").slice(0, 3) }; })()`);
  assert.deepEqual([comp.head, comp.parts, comp.names], ['Состав урока', ['32,5', '10', '47,5'], ['объяснение', 'перерыв', 'практика']]);
  assert.deepEqual(comp.groups, ['Обложка', 'Тег', 'Закрывающий тег', 'Элемент', 'Пустой элемент', 'Вложенность', 'Родитель и дочерние', 'Порядок закрытия', 'Табуляция', 'Настоящие имена тегов', 'Практика', 'Итог'],
    'слайды идут по атомарным навыкам урока: 9 навыков объясняет презентация');
  assert.deepEqual(comp.mins.slice(1, 4), ['≈ 6,5 мин · 4 слайда', '≈ 3 мин · 2 слайда', '≈ 3 мин · 2 слайда'], 'минуты навыка это ориентир: стоят со знаком «≈»');
  assert.equal(comp.mins.slice(1, 10).reduce((a, m) => a + Number(m.replace('≈ ', '').split(' мин')[0].replace(',', '.')), 0), 32.5, 'минуты навыков в сумме дают время объяснения');
  assert.deepEqual([comp.slides, comp.tags], [24, ['Зачем', 'Сначала логика', 'Новое понятие']], 'у слайда подписано, что это за ход объяснения');
  assert.match(comp.text, /Урок 90 минут\. Слайды собраны движком из навыков урока\. Понятий 4, навыков 9\./);
  await evaluate('document.querySelector("#outlineList [data-slide=\'11\']").click()');
  assert.ok(await waitFor(`document.getElementById("outlineOverlay").hidden && document.querySelector("${active}")?.getAttribute("aria-label") === "Слайд 12 из 24"`), 'строка списка открывает свой слайд');

  // «Зачем»: слева файл с тремя строками текста, справа переключается: как страницу видим мы и что покажет браузер.
  // Во втором состоянии страница настоящая: браузер показал текст без меток одной строкой. Файл слева при этом не меняется
  await at(2);
  assert.deepEqual(await txt('.kx-tab'), ['Как видим мы', 'Что покажет браузер']);
  const file = await codeLines();
  assert.equal(file.length, 3, 'в файле три строки текста');
  assert.ok(/<h1>Добро пожаловать<\/h1>/.test(await page()), 'сначала страница, какой её видит человек');
  await space();
  assert.ok(await waitFor(`document.querySelector("${active} .kx-tab.on")?.textContent === "Что покажет браузер"`), 'Пробел переключает состояние');
  assert.equal(await page(), 'Добро пожаловать\nМы учимся создавать сайты\nНачать', 'браузер получил текст без меток как есть: покажет его одной строкой');
  assert.deepEqual(await codeLines(), file, 'файл слева тот же');

  // «По шагам»: учебная запись русскими словами; новая метка подсвечена, страница справа меняется
  await at(3);
  assert.ok(await evaluate(`/Учебная запись/.test(document.querySelector("${active} .kx-note").textContent) && document.querySelectorAll("${active} .kx-m").length === 0`));
  await space();
  assert.ok(await waitFor(`document.querySelectorAll("${active} .kx-m").length === 2`), 'второй шаг: подсвечены открывающий и закрывающий тег');
  assert.deepEqual(await txt('.kx-m'), ['<заголовок>', '</заголовок>']);
  assert.ok(/<h1>Добро пожаловать<\/h1>/.test(await page()), 'русская метка переведена в настоящий тег: страница показывает заголовок');
  assert.ok(await evaluate(`document.querySelector("${active} .kx-m .token.keyword") !== null && !document.querySelector("${active} iframe")`), 'тег русскими словами раскрашен как тег; страница рисуется без iframe: не мигает');

  // «По частям»: кнопки частей, выбранная подсвечена в коде, справа её роль; под слайдом суть навыка
  await at(4);
  assert.deepEqual(await txt('.kx-part'), ['1Угловые скобки', '2Имя тега', '3Текст для человека']);
  await evaluate(`document.querySelectorAll("${active} .kx-part")[1].click()`);
  // 26.11 (Кирилл по снимку этого слайда: «чёрный border с зелёным плохо сочетается. Убери чёрную рамку у таких кнопок»):
  // у выбранной кнопки одна лаймовая обводка: рамка того же цвета, что обводка вокруг неё
  assert.ok(await waitFor(`(() => { const b = document.querySelector("${active} .kx-part.on"); if (!b) return false; const cs = getComputedStyle(b); return cs.boxShadow.startsWith(cs.borderTopColor) && cs.borderTopColor !== getComputedStyle(document.body).color; })()`), 'выбранная часть записи: тёмной рамки нет, только лаймовая обводка');
  assert.deepEqual([await txt('.kx-m'), await txt('.kx-layer.cur .kx-card h3'), await txt('.kx-sum b')], [['заголовок'], ['Имя тега'], ['Тег']]);
  assert.ok(await evaluate(`(() => { const c = document.querySelector("${active} .kx-snip code"), b = c.parentElement; return c.getBoundingClientRect().width <= b.getBoundingClientRect().width; })()`), 'крупная строка кода помещается по ширине');

  // слайд со снимка Кирилла: на первом шаге три коробки, они внутри своей панели и не налезают на нижнюю строку;
  // вторым шагом вокруг них появляется «секция», а сами они остаются на месте (это проверил замер выше)
  await at(12);
  assert.deepEqual(await txt('.kx-box:not(.ghost) > .kx-box-name'), ['заголовок', 'текст', 'кнопка']);
  assert.ok(await evaluate(`(() => { const s = document.querySelector("${active}"), p = s.querySelector(".kx-boxes").getBoundingClientRect(), sum = s.querySelector(".kx-sum").getBoundingClientRect();
    return p.bottom <= sum.top && [...s.querySelectorAll(".kx-box:not(.ghost)")].every((b) => { const r = b.getBoundingClientRect(); return r.top >= p.top && r.bottom <= p.bottom && r.height < 120; }); })()`), 'коробки внутри панели, обычной высоты, нижнюю строку не закрывают');
  // строки сразу стоят с отступом последнего кадра (два пробела): когда вокруг появится «секция», они не сдвинутся
  assert.deepEqual(await codeLines(), ['1  <заголовок>Добро пожаловать</заголовок>', '2  <текст>Учимся создавать сайты</текст>', '3  <кнопка>Начать</кнопка>'], 'в файле пока три строки, они пронумерованы с первой');
  await space();
  assert.ok(await waitFor(`document.querySelectorAll("${active} .kx-box:not(.ghost)").length === 4`), 'второй шаг: появилась коробка «секция»');
  assert.equal((await codeLines()).length, 5);

  // «Не путать»: правильно и типичная ошибка. Ошибка красная в коде; кнопка переключателя того же цвета, что и первая
  await at(15);
  const onColor = () => evaluate(`getComputedStyle(document.querySelector("${active} .kx-tab.on")).backgroundColor`);
  const first = await onColor();
  await evaluate(`document.querySelectorAll("${active} .kx-tab")[1].click()`);
  assert.deepEqual([await txt('.kx-m.bad'), await evaluate(`!!document.querySelector("${active} .kx-code.bad")`), await onColor()], [['</блок>', '</текст>'], true, first]);

  // табуляция: вместо номеров строк уровни вложенности, страница справа та же
  await at(17);
  const tight = (d) => d.replace(/>\s+</g, '><').trim();
  const before = tight(await page());
  await space();
  assert.ok(await waitFor(`document.querySelector("${active} .kx-code.guides")`));
  assert.deepEqual(await txt('.kx-code.guides .code-line:not(.kx-sizer) .line-no'), ['0', '1', '2', '2', '1', '0']);
  assert.equal(tight(await page()), before, 'отступы страницу не меняют: браузеру важны теги');

  // мини-практика на слайде: выбрать строку, сдвинуть, проверить
  await at(19);
  assert.deepEqual(await txt('.kx-row i'), ['0', '0', '0', '0', '0']);
  const click = (sel) => evaluate(`document.querySelector(${JSON.stringify(active + ' ' + sel)}).click()`);
  await click('.kx-row[data-value="1"]'); await click('[data-action="ind-move"][data-value="1"]');
  await click('[data-action="ind-check"]');
  assert.ok(await evaluate(`/Пока нет/.test(document.querySelector("${active} .kx-layer.cur .feedback.warn")?.textContent) && document.querySelectorAll("${active} .kx-row.no").length === 2`), 'две строки ещё не на своём уровне: они отмечены');
  await click('.kx-row[data-value="2"]'); await click('[data-action="ind-move"][data-value="1"]'); await click('[data-action="ind-move"][data-value="1"]');
  await click('.kx-row[data-value="3"]'); await click('[data-action="ind-move"][data-value="1"]');
  await click('[data-action="ind-check"]');
  assert.ok(await evaluate(`/Верно/.test(document.querySelector("${active} .kx-layer.cur .feedback:not(.warn)")?.textContent) && document.querySelectorAll("${active} .kx-row.ok").length === 5`), 'уровни 0, 1, 2, 1, 0: верно');

  // карточки открываются по одной; задание практики по шагам с таймером; итог
  // 27.12 теста в презентации нет (он в кабинете перед домашним заданием). 25.11 практика первого урока идёт в тренажёре:
  // ни редактора, ни файла, ни каркаса документа в ней нет
  await at(22);
  const goTrain = await evaluate(`(() => { const s = document.querySelector("${active}"); return { text: s.querySelector("a.kx-goto-btn").textContent.trim(), href: s.querySelector("a.kx-goto-btn").getAttribute("href"), list: [...s.querySelectorAll(".kx-steps li span")].map((e) => e.textContent), timer: s.querySelector("#timerDisplay").textContent, all: s.innerText }; })()`);
  assert.deepEqual([goTrain.text, goTrain.href, goTrain.timer, goTrain.list.length], ['Открыть тренажёр →', '/me/train/start/01', '48:00', 3], 'слайд практики: кнопка в тренажёр и таймер: на ознакомительном занятии практике 48 минут');
  assert.ok(/Собрать код из кусочков/.test(goTrain.list[2]) && !/Написать|VS Code|meta|index\.html/i.test(goTrain.all), 'практика первого занятия: только собрать в тренажёре; код не пишут, редактора и файла нет');
  await at(24);
  assert.deepEqual((await txt('.kx-sums li b')).map((t) => t.replace('.', '')), ['Тег', 'Элемент', 'Вложенность', 'Табуляция']);
  assert.ok(await evaluate(`/Следующий урок: Старт #2/.test(document.querySelector("${active}").innerText) && !document.querySelector("${active} a[href*='quiz']")`), 'итог: шесть понятий с ответом и следующий урок');
  // тёмная тема: код читается (цвет текста отличается от фона)
  await at(6);
  await evaluate('document.body.classList.remove("light")');
  await evaluate(`document.querySelectorAll("${active} .kx-part")[0].click()`);
  assert.ok(await evaluate(`(() => { const c = document.querySelector("${active} .kx-snip code"), b = c.parentElement; const lum = (v) => { const [r, g, bl] = v.match(/\\d+/g).map(Number); return 0.2126 * r + 0.7152 * g + 0.0722 * bl; }; return Math.abs(lum(getComputedStyle(c).color) - lum(getComputedStyle(b).backgroundColor)) > 110; })()`), 'в тёмной теме код светлый на тёмном');
  await evaluate('document.body.classList.add("light")');

  // узкое окно (телефон или боковая панель просмотра): нижней панели со стрелками там нет, внизу свои «назад» и «Дальше».
  // «Дальше» сначала листает состояния слайда, потом переходит к следующему: урок проходится одной кнопкой.
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open('/kit/?l=start/01#3');
    await cdp('Page.reload'); // тот же адрес с другим номером слайда страницу не перезагружает: слайды помнили бы прежние состояния
    await sleep(600);
    assert.ok(await waitFor('document.body.classList.contains("m-flow") && document.querySelector(".slide.active")?.getAttribute("aria-label") === "Слайд 3 из 24"'), 'телефонный вид');
    assert.ok(await evaluate('(() => { const n = document.querySelector(".kit-nav"), b = document.getElementById("kitNext"); return getComputedStyle(n).display === "flex" && b.getBoundingClientRect().height >= 44 && document.getElementById("kitCount").textContent === "3 / 24"; })()'), 'внизу «назад», номер слайда и «Дальше»');
    await evaluate('document.getElementById("kitCount").click()');
    assert.ok(await waitFor('!document.getElementById("outlineOverlay").hidden'), 'номер слайда открывает «Состав урока»');
    // панель выезжает за 0,2 секунды: размеры смотрим, когда она встала на место. Подписи частей урока не налезают друг на друга
    assert.ok(await waitFor('(() => { const p = document.querySelector("#outlineOverlay .side-panel").getBoundingClientRect(), cells = [...document.querySelectorAll(".kx-plan-row span")].map((c) => c.getBoundingClientRect()); return p.left >= 0 && p.right <= innerWidth + 1 && cells.at(-1).right <= p.right && cells.every((c, i) => !i || c.left >= cells[i - 1].right) && document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1; })()'), '«Состав урока» помещается в узкое окно');
    await evaluate('document.querySelector("#outlineOverlay .close-btn").click()');
    assert.ok(await waitFor('document.getElementById("outlineOverlay").hidden'));
    for (let k = 2; k <= 4; k++) { await evaluate('document.getElementById("kitNext").click()'); assert.ok(await waitFor(`/Шаг ${k} \\/ 4/i.test(document.querySelector(".slide.active .pane-heading").textContent)`), 'Дальше: шаг ' + k); }
    await evaluate('document.getElementById("kitNext").click()');
    assert.ok(await waitFor('document.querySelector(".slide.active")?.getAttribute("aria-label") === "Слайд 4 из 24"'), 'шаги кончились: «Дальше» открыла следующий слайд');
    const wide = [];
    for (let n = 1; n <= 26; n++) {
      await evaluate(`location.hash = "#${n}"`);
      await waitFor(`document.querySelector(".slide.active")?.getAttribute("aria-label") === "Слайд ${n} из 24"`);
      if (!(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1'))) wide.push(n);
    }
    assert.deepEqual(wide, [], 'ни один слайд не уезжает вбок на телефоне');
    await evaluate('location.hash = "#1"');
    assert.ok(await waitFor('(() => { const b = [...document.querySelectorAll(".slide.active .kx-go button")].map((e) => e.getBoundingClientRect()); return b.length === 2 && Math.abs(b[0].top - b[1].top) < 2 && b[1].right <= innerWidth; })()'), 'обложка в узком окне: «Начать урок» и «Состав урока» стоят одним рядом');
    await evaluate('location.hash = "#23"');
    assert.ok(await waitFor('(() => { const b = document.querySelector(".slide.active .kx-steps li button"); if (!b) return false; const i = b.querySelector("i").getBoundingClientRect(), t = b.querySelector("span").getBoundingClientRect(); return t.left >= i.right && Math.abs(t.top - i.top) < 30; })()'), 'шаг задания: номер слева, текст справа от него');
    assert.ok(await evaluate('(() => { const s = document.querySelector(".slide.active"), a = s.querySelector("a.kx-goto-btn").getBoundingClientRect(), q = s.querySelector(".kx-qr"); return a.height >= 44 && a.width > innerWidth * 0.7 && getComputedStyle(q).display === "none"; })()'), 'на телефоне кнопка перехода во всю ширину, код для камеры не нужен');
    assert.deepEqual(errors(), []);
  } finally { await cdp('Emulation.clearDeviceMetricsOverride'); }

  // 26.11 второе занятие ознакомительной недели: начинается с повторения основы (в группе могут быть новые люди), потом редактор, IDE и разбор структуры страницы
  const two = await walk('start/02', 18);
  assert.deepEqual(two.map(([t]) => t), ['cover', 'stage', 'stage', 'points', 'quiz', 'points', 'quiz', 'stage', 'quiz', 'stage', 'quiz', 'stage', 'quiz', 'task', 'task', 'task', 'task', 'end']);
  const at2 = async (n) => { await evaluate(`location.hash = "#${n}"`); assert.ok(await waitFor(`document.querySelector("${active}")?.getAttribute("aria-label") === "Слайд ${n} из 18"`), 'слайд ' + n); };
  await open('/kit/?l=start/02');
  // новые слайды разбора структуры страницы, редактор и IDE: то же правило «при нажатии ничего не сдвигается»
  const moved2 = await shifts(18);
  assert.deepEqual(moved2.bad, [], 'второе занятие: при нажатии ничего не сдвигается и не меняет цвет');
  assert.ok(moved2.slides === 17 && moved2.checked >= 60, `второе занятие: живых слайдов ${moved2.slides}, состояний ${moved2.checked}`);
  await open('/kit/?l=start/02');
  await at2(1);
  assert.deepEqual(await txt('.cover-goals li'), ['Объяснить, чем редактор кода удобнее Блокнота', 'Отличить IDE от редактора кода', 'Открыть папку проекта в VS Code', 'Собрать каркас страницы из html, head и body', 'Отличить служебную часть страницы от видимой'], 'на обложке «После урока вы сможете»: цели урока, как у всех уроков (docs/STANDARD.md §2.6.0)');
  await at2(2);
  assert.ok(await evaluate(`/вспомнить/i.test(document.querySelector("${active}").innerText) && /внутри/.test(document.querySelector("${active}").innerText)`), 'слайд 2: «Вспомнить», опорный слайд навыка «Вложенность» с первого занятия');
  // два окна рядом: сначала Блокнот, вторым шагом рядом появляется редактор кода; Блокнот остаётся на месте
  await at2(3);
  assert.ok(await evaluate(`(() => { const p = document.querySelectorAll("${active} .kx-side .pane"); return p.length === 2 && getComputedStyle(p[1]).visibility === "hidden" && !!p[0].querySelector(".kx-code.plain"); })()`), 'сначала виден только Блокнот, место редактора занято');
  await space();
  assert.ok(await waitFor(`getComputedStyle(document.querySelectorAll("${active} .kx-side .pane")[1]).visibility === "visible"`), 'редактор кода появился рядом');
  assert.deepEqual(await txt('.kx-files span'), ['index.html', 'style.css']);
  // карточки открываются по одной
  await at2(6);
  assert.equal(await evaluate(`document.querySelectorAll("${active} .kx-point.wait").length`), 2);
  await space(); await space();
  assert.ok(await waitFor(`document.querySelectorAll("${active} .kx-point.wait").length === 0`), 'редактор кода + инструменты = IDE');
  // работа в редакторе начинается с его установки (первый шаг задания «рабочее место»)
  await evaluate('location.hash = "#" + (window.LESSON.slides.findIndex((x) => x.title === "По шагам: рабочее место") + 1)');
  // 26.11 (Кирилл по снимкам слайдов: «надо ссылку для скачки VS Code предоставить ученикам, даже такие мелкие детали продумай»;
  // «подсказки, зачем они и их выделение?»). Ссылка стоит в том шаге, где она нужна: сайт редактора открывается в новой вкладке,
  // материалы скачиваются. Под шагами написано, какой шаг сейчас, и кнопка «Шаг сделан»: у сделанного шага галочка
  assert.ok(await waitFor('document.querySelector(".slide.active")?.classList.contains("type-task") && /Скачайте Visual Studio Code/.test(document.querySelector(".slide.active .kx-steps li")?.textContent || "")'), 'второе занятие, практика: первым шагом ставят VS Code');
  const desk = await evaluate(`(() => { const s = document.querySelector("${active}"), a = [...s.querySelectorAll(".kx-steps .kx-step-link")];
    return { tag: s.querySelector(".intro .tag").textContent.replace(/^\\d+\\s*\\/\\s*/, "").trim().toLowerCase(), links: a.map((x) => [x.textContent.trim(), x.getAttribute("href"), x.target, x.hasAttribute("download")]), side: !!s.querySelector("a.kx-goto-btn"),
      bar: s.querySelector(".kx-stepbar b").textContent, back: s.querySelector(".kx-stepbar [data-action='prev-step']").disabled, first: s.querySelector(".kx-steps li i").textContent, inRow: a.every((x) => { const r = x.getBoundingClientRect(), b = x.parentElement.querySelector("button").getBoundingClientRect(); return r.left >= b.right && Math.abs(r.top - b.top) < 2; }) }; })()`);
  assert.deepEqual(desk, { tag: 'практика · по шагам', links: [['code.visualstudio.com ↗', 'https://code.visualstudio.com/', '_blank', false], ['Материалы урока ↓', '/html/01/materials/joint.zip', '', true]], side: false, bar: 'Шаг 1 из 6', back: true, first: '1', inRow: true }, 'задание по шагам: ссылки стоят в строках своих шагов, отдельной кнопки сбоку нет, написано «Шаг 1 из 6»');
  await click(".kx-stepbar [data-action='next-step']");
  assert.ok(await waitFor(`(() => { const s = document.querySelector("${active}"), li = s.querySelectorAll(".kx-steps li"); return s.querySelector(".kx-stepbar b").textContent === "Шаг 2 из 6" && li[0].classList.contains("done") && li[0].querySelector("i").textContent === "✓" && li[1].classList.contains("now"); })()`), '«Шаг сделан»: у первого шага галочка, обведён второй');
  assert.ok(await evaluate(`(() => { const cs = getComputedStyle(document.querySelector("${active} .kx-steps li.now button")); return cs.boxShadow.startsWith(cs.borderTopColor); })()`), 'текущий шаг: одна лаймовая обводка без тёмной рамки');
  // вопрос без кода: одна колонка. Варианты плитками в два ряда во всю ширину, разбор под ними в своей рамке; справа пустой половины нет
  await at2(5);
  const plain = await evaluate(`(() => { const s = document.querySelector("${active}"), o = [...s.querySelectorAll(".answer-option")].map((x) => x.getBoundingClientRect()), f = s.querySelector(".quiz-after").getBoundingClientRect(), c = s.querySelector(".slide-content").getBoundingClientRect();
    return { right: !!s.querySelector(".quiz-right"), rows: Math.abs(o[0].top - o[1].top) < 2 && o[2].top > o[0].bottom && Math.abs(o[0].height - o[3].height) < 2, wide: o[1].right - o[0].left > c.width * 0.97, under: f.top >= o[3].bottom && f.width > c.width * 0.97, idle: s.querySelector(".quiz-after .feedback.idle .fb-hint")?.textContent, fits: s.scrollHeight <= s.clientHeight + 2 }; })()`);
  assert.deepEqual(plain, { right: false, rows: true, wide: true, under: true, idle: 'Выберите вариант: появится разбор.', fits: true }, 'вопрос без кода: плитки два на два во всю ширину, рамка разбора под ними');
  // 26.11 днём (Кирилл: «зачем вопрос „Зачем нужен редактор кода?“, если вопрос „Что умеет редактор кода и не умеет Блокнот?“»): один вопрос, он и есть заголовок
  assert.deepEqual(await evaluate(`(() => { const s = document.querySelector("${active}"); return [s.querySelectorAll("h2").length, s.querySelector("h2").className, s.querySelector("h2").textContent, /Зачем нужен/.test(s.innerText), s.querySelector(".intro .tag").textContent.toUpperCase().includes("ПРОВЕРКА")]; })()`),
    [1, 'quiz-question', 'Что умеет редактор кода и не умеет Блокнот?', false, true], 'на слайде-вопросе один заголовок: сам вопрос; подпись «Проверка» на месте');
  const place = () => evaluate(`(() => { const s = document.querySelector("${active}"); return [".quiz-options", ".quiz-after", ".quiz-after .feedback"].map((q) => { const r = s.querySelector(q).getBoundingClientRect(); return [r.left, r.top, r.width, r.height].map(Math.round).join(","); }).join(" | "); })()`);
  await sleep(500); // слайд въезжает на экран: замер делаем, когда он встал на место
  const placed = await place();
  // место под разбор занято сразу: в рамке до ответа уже стоит невидимый текст разбора, рамка не ниже его (иначе длинный разбор её растянет)
  assert.ok(await evaluate(`(() => { const f = document.querySelector("${active} .quiz-after .feedback"), t = f.querySelector(".fb-text"); return !!t && /^Не совсем\. /.test(t.textContent) && f.clientHeight >= t.offsetHeight; })()`), 'до ответа рамка уже держит место под разбор');
  await evaluate(`(() => { const s = document.querySelector("${active}"); [...s.querySelectorAll(".answer-option")].find((x) => !/Выделять теги/.test(x.textContent)).click(); })()`);
  const wrong = await evaluate(`(() => { const f = document.querySelector("${active} .quiz-after .feedback"); return { warn: f.classList.contains("warn"), text: f.textContent.slice(0, 10), bg: getComputedStyle(f).backgroundColor }; })()`);
  assert.deepEqual([wrong.warn, wrong.text, await place()], [true, 'Не совсем.', placed], 'после ответа разбор встал в ту же рамку: ничего не сдвинулось');
  await evaluate(`(() => { const s = document.querySelector("${active}"); [...s.querySelectorAll(".answer-option")].find((x) => /Выделять теги/.test(x.textContent)).click(); })()`);
  const right = await evaluate(`getComputedStyle(document.querySelector("${active} .quiz-after .feedback")).backgroundColor`);
  // 01.12 (Кирилл: «Выберите вариант: появится разбор» и разбор разной высоты, ответы смещаются): и после верного ответа рамка та же
  assert.equal(await place(), placed, 'после верного ответа ничего не сдвинулось');
  assert.ok(right !== wrong.bg, 'в светлой теме разбор неверного ответа на красной подложке, верного на зелёной: ' + wrong.bg + ' и ' + right);
  // 26.11 (Кирилл): перерыв не слайд, а кнопка «Перерыв»: таймер на весь экран, 10 минут по умолчанию, время возвращения
  await evaluate('document.getElementById("breakBtn").click()');
  assert.ok(await waitFor(`!document.getElementById("breakOverlay").hidden && /^Продолжаем в \\d\\d:\\d\\d$/.test(document.getElementById("breakBack").textContent)`), 'перерыв кнопкой: таймер и время возвращения');
  await evaluate('document.getElementById("breakEnd").click()');
  await at2(17);
  assert.ok(await evaluate(`/по желанию/i.test(document.querySelector("${active}").innerText)`), 'домашнее задание в первую неделю по желанию');
  // 26.11 (Кирилл: «ИТОГ сделай читаемым, чтоб учитель в конце мог по нему пройтись»): у каждого понятия сначала вопрос с обложки,
  // по пробелу на его месте появляется ответ; открытый пункт обведён. Вопрос и ответ стоят в одной клетке
  await at2(18);
  const sums = () => evaluate(`(() => { const li = [...document.querySelectorAll("${active} .kx-sums li")]; return { open: li.filter((x) => x.classList.contains("open")).length, now: li.findIndex((x) => x.classList.contains("now")), ask: li.map((x) => getComputedStyle(x.querySelector(".kx-ask")).opacity === "0" ? 0 : 1).join(""), same: li.every((x) => { const a = x.querySelector(".kx-ask").getBoundingClientRect(), g = x.querySelector(".kx-gist").getBoundingClientRect(); return Math.abs(a.top - g.top) < 1 && Math.abs(a.left - g.left) < 1; }) }; })()`);
  assert.deepEqual(await sums(), { open: 0, now: -1, ask: '1111', same: true }, 'итог: сначала у каждого понятия виден вопрос, ответы закрыты');
  assert.deepEqual(await txt('.kx-sums li .kx-ask'), ['где пишут код', 'чем отличается от редактора', 'из чего состоит файл страницы', 'что видно на странице, а что нет'], 'вопросы те же, что на обложке');
  const big = await evaluate(`(() => { const s = document.querySelector("${active}"), b = s.querySelector(".kx-sums li b"), g = s.querySelector(".kx-sums .kx-gist"), l = s.querySelector(".kx-sums").getBoundingClientRect(), k = s.getBoundingClientRect().width / s.offsetWidth; return parseFloat(getComputedStyle(b).fontSize) >= 36 && parseFloat(getComputedStyle(g).fontSize) >= 28 && l.height / s.getBoundingClientRect().height > 0.45 && s.scrollHeight <= s.clientHeight + 2; })()`);
  assert.ok(big, 'итог читается с последней парты: понятие не меньше 36, ответ не меньше 28, список занимает слайд');
  await space();
  assert.ok(await waitFor(`document.querySelectorAll("${active} .kx-sums li.open").length === 1`));
  await sleep(300); // ответ проявляется за 0,2 секунды
  assert.deepEqual(await sums(), { open: 1, now: 0, ask: '0111', same: true }, 'пробел: у первого понятия на месте вопроса ответ, пункт обведён');
  assert.ok(await evaluate(`(() => { const cs = getComputedStyle(document.querySelector("${active} .kx-sums li.now button")); return cs.boxShadow.startsWith(cs.borderTopColor); })()`), 'открытый пункт итога: одна лаймовая обводка без тёмной рамки');
  await space(); await space(); await space();
  assert.ok(await waitFor(`document.querySelectorAll("${active} .kx-sums li.open").length === 4 && getComputedStyle(document.querySelector("${active} .kx-endbar .key-hint")).visibility === "hidden"`), 'все четыре ответа открыты, подсказка про пробел убрана');
  const html = await walk('html/01', 21); // 23.12 пять тем; 28.11 по эталону TypeScript #1; 12.12 «Печатаем код» первым в практике
  assert.equal(html.filter(([t]) => t === 'task').length, 3, 'три задания: кофейня, визитка, домашнее; все шагами по навыкам');
  // 25.11 урок под группу: оба ученика группы в тренировке ошиблись в «Элементе» из первого урока. Преподаватель открывает
  // HTML #2 для этой группы: сразу после обложки стоит слайд из карточки навыка и его вопрос, в «Составе урока» названа причина
  const g2 = await call('POST', '/api/teacher/groups', { title: 'Повторение UI', students: 'Асанова Алина\nБеков Тимур', position: 'html/02' });
  for (const st of g2.students) { const link = await call('POST', `/api/teacher/students/${st.id}/report-link`, {}); await call('POST', `/api/me/${encodeURIComponent(link.token)}/learn/answer`, { item: 'start/01#el3', answer: 'не знаю' }); }
  await open(`/kit/?l=html/02&g=${g2.id}#2`);
  assert.ok(await waitFor(`(() => { const s = document.querySelector("${active}"); return !!s && s.classList.contains("type-stage") && /вспомнить/i.test(s.innerText) && s.querySelectorAll(".kx-tab").length === 2; })()`), 'слайд 2: «Вспомнить», живой слайд из карточки навыка «Элемент»');
  assert.ok(await evaluate(`(() => { const s = document.querySelector("${active}"); return s.scrollHeight <= s.clientHeight + 2 && s.scrollWidth <= s.clientWidth + 2; })()`), 'слайд повторения не обрезан');
  await evaluate('location.hash = "#3"');
  assert.ok(await waitFor(`(() => { const s = document.querySelector("${active}"); return s.classList.contains("type-quiz") && /вспомнить/i.test(s.innerText) && /Что здесь является элементом/.test(s.querySelector("h2.quiz-question")?.textContent || ""); })()`), 'слайд 3: вопрос классу из той же карточки; он и есть заголовок');
  await evaluate('document.getElementById("outlineBtn").click()');
  assert.ok(await waitFor('/Собрано для группы «Повторение UI»/.test(document.querySelector("#outlineOverlay .kx-plan")?.innerText || "") && /«Элемент» знают 0% группы: в начало урока поставлено объяснение заново/.test(document.querySelector("#outlineOverlay .kx-plan").innerText)'), '«Состав урока» называет группу и причину повторения');
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#outlineOverlay .kx-ol-head b")].slice(0, 3).map((e) => e.textContent)'), ['Обложка', 'Элемент', 'Разминка']); // 23.12: каркас HTML #2 объясняет сам
  assert.deepEqual(errors(), []);
  // чужая или несуществующая группа: страница уходит в кабинет
  await open('/kit/?l=html/02&g=net-takoy');
  assert.ok(await waitFor('location.pathname === "/teacher/"'), 'группы нет: кабинет преподавателя');
  // без входа преподавателя страница уходит в кабинет (там вход): слайды с ответами не показываются
  await open('/kit/?l=html/01', { teacher: false });
  assert.ok(await waitFor('location.pathname === "/me/" && new URLSearchParams(location.search).get("staff") === "1"', 10000), 'без входа: общий экран входа сотрудника (27.11)');
});

// 25.11 режим урока в тренажёре (docs/SCENARIOS.md): новая группа на первом уроке. Ученик с телефона открывает адрес со слайда «Тест»:
// видит «Тест урока», отвечает, получает итог теста; после перерыва нажимает «Начать практику» и собирает код.
test('ученик на первом уроке с телефона: тест урока, итог, практика урока в тренажёре', { skip: !CHROME && 'нет Chrome' }, async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'Первый урок UI', students: 'Асанова Алина\nБеков Тимур', position: 'html/01' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const api = `/api/me/${encodeURIComponent(link.token)}/learn`;
  const d = await call('GET', api + '?lesson=start/01');
  // все упражнения теста, кроме одного с выбором ответа, отвечены заранее: в браузере проходим последнее
  const keep = d.today.items.find((i) => i.type === 'choice');
  for (const it of d.today.items) if (it.id !== keep.id) await call('POST', api + '/answer', { item: it.id, answer: 'не знаю', lesson: 'start/01' });
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open(link.path + '#/train/start/01', { teacher: false });
    assert.ok(await waitFor('document.querySelector(".tr-mode")?.textContent.replace(/\\s+/g, " ").includes("Старт #1") && /Тест урока/.test(document.querySelector(".tr-mode").textContent) && document.querySelectorAll(".tr-opt").length >= 2'), 'над упражнением: какой урок и что идёт тест');
    assert.equal(await evaluate('[...document.querySelectorAll(".me-nav a[aria-current] span:not(.me-badge)")].find((x) => getComputedStyle(x).display !== "none").textContent'), 'Практика'); // телефон: «Тренажёр» в нижней панели подписан «Практика» (docs/UX.md §5з46)
    await evaluate('document.querySelector(".tr-opt").click()');
    await evaluate('document.getElementById("trGo").click()');
    assert.ok(await waitFor('!!document.querySelector(".tr-res")'), 'после ответа объяснение');
    await evaluate('document.getElementById("trGo").click()');
    assert.ok(await waitFor('/Тест урока сдан/.test(document.querySelector(".tr-end .tr-task")?.textContent || "") && !!document.querySelector("[data-start]")'), 'тест отвечен: итог теста и кнопка «Начать практику»');
    assert.ok(await evaluate('/Дальше практика урока: 13 упражнений/.test(document.querySelector(".tr-end").textContent) && document.querySelector("[data-start]").getBoundingClientRect().height >= 44'), 'сказано, сколько упражнений в практике');
    await evaluate('document.querySelector("[data-start]").click()');
    assert.ok(await waitFor('/Практика урока/.test(document.querySelector(".tr-mode")?.textContent || "") && !!document.querySelector(".tr-body")'), 'началась практика урока');
    assert.equal(await evaluate('document.querySelector(".tr-skill span").textContent'), 'разберём ещё раз', 'первая неделя, без слов «не получилось»: сначала вопрос попроще по навыку, который в тесте не получился');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1'), 'страница не уезжает вбок');
    // 02.01 (60, 59): вышел из практики: продолжить можно из тренажёра и со страницы урока, а теста «после урока» у вводного занятия не обещают
    await evaluate('(() => { location.hash = "#/train"; })()');
    assert.ok(await waitFor('/^Старт #1: практика урока\\s*решено \\d+ из 13\\s*Продолжить ›$/.test(document.querySelector(".tr-duel")?.textContent.trim() || "")'), 'над обычной тренировкой строка начатого урока');
    await tap('.tr-duel');
    assert.ok(await waitFor('/Практика урока/.test(document.querySelector(".tr-mode")?.textContent || "") && !!document.querySelector(".tr-body") && !document.querySelector(".tr-duel")'), 'практика с того же места');
    await evaluate('(() => { location.hash = "#/lesson/start/01"; })()');
    assert.ok(await waitFor('/Тест и практика в тренажёре/.test(document.querySelector(".me-lp-acts")?.textContent || "") && !/Тест откроется/.test(document.querySelector(".me-lp").textContent)'), 'страница урока ведёт туда же');
    await tap('.me-lp-acts [href*="train/start/01"]');
    assert.ok(await waitFor('/Практика урока/.test(document.querySelector(".tr-mode")?.textContent || "")'), 'со страницы урока');
    assert.deepEqual(errors(), []);
  } finally { await cdp('Emulation.clearDeviceMetricsOverride'); }
});

// 24.12 менеджер по работе с клиентами (docs/SCENARIOS.md «Менеджер по работе с клиентами: с кем связаться», docs/UX.md §5з60):
// с телефона /clients/: строка с причиной и датами, WhatsApp с готовым текстом, «Связался» с итогом → «Сделано сегодня»
test('менеджер по работе с клиентами: «С кем связаться» с телефона, WhatsApp с текстом, «Связался» с итогом', { skip: !CHROME && 'нет Chrome' }, async () => {
  const staff = await import('../../server/services/staff.js');
  const { getDb } = await import('../../server/db.js');
  const c = await staff.create({ name: 'Айшоола', login: 'ui-client', role: 'client' });
  const g = await call('POST', '/api/teacher/groups', { title: 'UI связаться', students: 'Пропусков Азамат', position: 'js/14' });
  const db = await getDb(), now = Date.now(), st = g.students[0];
  await db.run('UPDATE students SET created_at = ?, phone = ?, parent_phone = ? WHERE id = ?', [now - 30 * 864e5, '996555123456', '996700654321', st.id]);
  for (const [id, d] of [['uicl1', 4], ['uicl2', 2]]) {
    const t = now - d * 864e5;
    await db.run('INSERT INTO class_meetings (id, room_code, group_id, lesson_id, started_at, ended_at, last_teacher_at) VALUES (?, ?, ?, ?, ?, ?, ?)', [id, 'r-' + id, g.id, 'js/14', t, t + 80 * 60_000, t + 80 * 60_000]);
  }
  const saved = cookie;
  try {
    await call('POST', '/api/teacher/login', { login: 'ui-client', password: c.password });
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await open('/teacher/');
    assert.ok(await waitFor("location.pathname === '/clients/' && document.querySelector('#clCalls')"), 'менеджер по клиентам — на /clients/');
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".shell nav a span")].map((a) => a.innerText.trim())'), ['Сегодня']); // 26.12: «Сегодня» у всех ролей; страница — «С кем связаться»
    assert.ok(await waitFor('document.querySelector("[data-nav=calls] .shell-count:not([hidden])")?.textContent === String(document.querySelectorAll("#clCalls [data-st]").length)'), 'у «Сегодня» число дел, как в списке');
    assert.equal(await evaluate('!!document.querySelector(".shell-find")'), false, 'поиска нет');
    const row = '#clCalls [data-st="' + st.id + '"]';
    assert.ok(await waitFor(`/Пропусков Азамат[\\s\\S]*UI связаться[\\s\\S]*2 занятия подряд/.test(document.querySelector('${row}')?.innerText || '')`), 'строка: кто, группа, сколько подряд');
    const href = await evaluate(`document.querySelector('${row} .cl-wa').href`);
    assert.match(decodeURIComponent(href), /^https:\/\/wa\.me\/996555123456\?text=Здравствуйте, Азамат! Это MetaLabs\. Вы пропустили занятия/);
    assert.ok(await evaluate(`!!document.querySelector('${row} a.wa-btn[href^="https://wa.me/996700654321"]')`), '«Родителю» рядом');
    await evaluate('document.querySelector("main")?.classList.remove("page-in")');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты на «С кем связаться»');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, 'без прокрутки вбок на телефоне');
    await tap(`${row} [data-done]`);
    assert.ok(await waitFor("document.querySelector('.overlay #clT')"), 'окно «Связался»');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor('/Выберите/.test(document.querySelector("#clErr")?.textContent || "")'), 'без итога не отметить');
    await tap('.overlay [name=outcome][value=coming]');
    await tap('.overlay button.action:not(.secondary)');
    assert.ok(await waitFor(`!document.querySelector('${row}') && /Сделано сегодня[\\s\\S]*Пропусков Азамат[\\s\\S]*Дозвонился, придёт/.test(document.querySelector('#clCalls').innerText)`), 'ушёл в «Сделано сегодня»');
    assert.deepEqual(errors(), []);
  } finally {
    cookie = saved;
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
    await staff.setActive(c.id, false); // остальные тесты: «надо связаться» снова у менеджеров
  }
});

// 26.12 отзывы (Кирилл: «Надо сделать отзывы, что бы ученики оставлять могли и менеджерам в категорию обучения вкладку для чтения отзывов
// добавить… менеджера могли отвечать на отзывы клиентов и им в платформе приходил ответ»; docs/SCENARIOS.md «Отзыв ученика и ответ менеджера»)
test('отзыв: ученик в «Профиле» ставит звёзды и пишет, менеджер видит новый с числом у «Отзывы», отвечает, ответ у ученика в колокольчике и под отзывом', { skip: !CHROME && 'нет Chrome' }, async () => {
  const staff = await import('../../server/services/staff.js');
  const m = await staff.create({ name: 'Отзывная Менеджер', login: 'ui-rv-manager', role: 'manager' });
  const g = await call('POST', '/api/teacher/groups', { title: 'UI отзывы', students: 'Отзывов Арсен', position: 'js/14' });
  const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const saved = cookie;
  try {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await open('/me/', { teacher: false });
    await evaluate('localStorage.clear()');
    await open(link.path.replace(/#.*$/, '') + '#/profile', { teacher: false });
    assert.ok(await waitFor("document.querySelector('#rvForm')"), 'в «Профиле» — «Отзыв о курсе»');
    await tap('#rvForm button.action');
    assert.ok(await waitFor("/оценку/.test(document.querySelector('#rvForm [aria-live]').textContent)"), 'без оценки не отправить');
    await tap('label[for=rv4]');
    assert.equal(await evaluate("document.querySelector('#rv4').checked && getComputedStyle(document.querySelector('label[for=rv3]')).color === getComputedStyle(document.querySelector('label[for=rv4]')).color && getComputedStyle(document.querySelector('label[for=rv5]')).color !== getComputedStyle(document.querySelector('label[for=rv4]')).color"), true, 'четыре звезды закрашены, пятая нет');
    await evaluate("document.querySelector('#rvText').value = 'Понятно объясняют, но домашки много'");
    await tap('#rvForm button.action');
    assert.ok(await waitFor("/Спасибо/.test(document.querySelector('#rvForm [aria-live]')?.textContent || '') && /домашки много[\\s\\S]*Ответа пока нет/.test(document.querySelector('.me-rv-list').innerText)"), 'отзыв в списке, ответа пока нет');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, '«Профиль» с телефона без прокрутки вбок');

    // менеджер: число новых у «Отзывы», отзыв с отметкой «новый», ответ
    await call('POST', '/api/teacher/login', { login: 'ui-rv-manager', password: m.password });
    await open('/manager/');
    // на телефоне семь пунктов в нижней панели не помещаются: «Отзывы» — в меню профиля, с тем же числом
    assert.equal(await evaluate('getComputedStyle(document.querySelector(".shell nav a[data-nav=reviews]")).display'), 'none', 'на телефоне в нижней панели шесть пунктов');
    assert.ok(await waitFor('document.querySelector(".shell-phone .shell-count:not([hidden])")?.textContent === "1"'), 'у «Отзывы» число новых');
    await tap('.shell-me');
    await tap('.shell-phone');
    const it = "[...document.querySelectorAll('#rvList .rv-item')].find((x) => /Отзывов Арсен/.test(x.innerText))";
    assert.ok(await waitFor(`${it}?.classList.contains('is-new')`), 'новый отзыв отмечен');
    assert.match(await evaluate(`${it}.innerText`), /Отзывов Арсен[\s\S]*UI отзывы[\s\S]*домашки много/);
    assert.ok(await waitFor('document.querySelector(".shell-phone .shell-count").hidden'), 'открыл — число ушло');
    await evaluate(`${it}.querySelector('[data-reply]').click()`);
    await evaluate(`(() => { const f = ${it}.querySelector('.rv-form'); f.text.value = 'Спасибо! Передали учителю.'; f.requestSubmit(); })()`);
    assert.ok(await waitFor(`/Спасибо! Передали учителю/.test(${it}?.querySelector('.rv-reply')?.innerText || '')`), 'ответ под отзывом');
    assert.equal(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), true, '«Отзывы» с телефона без прокрутки вбок');
    await evaluate('document.querySelector("main")?.classList.remove("page-in")');
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты на «Отзывах»');
    assert.deepEqual(errors(), []);

    // ученик: ответ в колокольчике, «Читать» ведёт в «Профиль», там ответ под отзывом
    await open(link.path.replace(/#.*$/, ''), { teacher: false });
    assert.ok(await waitFor("document.querySelector('#bellBtn .me-dot') && /ответил на ваш отзыв/.test(document.querySelector('#notes').textContent)"), 'в колокольчике — ответ');
    await evaluate("[...document.querySelectorAll('#notes a')].find((a) => a.textContent === 'Читать').click()"); // «#/profile» в разметке становится чистым адресом (cleanUrls)
    assert.ok(await waitFor("/Ответ школы[\\s\\S]*Передали учителю/.test(document.querySelector('.me-rv-list')?.innerText || '')"), 'ответ под отзывом в «Профиле»: ' + await evaluate("location.href + ' | ' + (document.querySelector('.me-rv-list')?.innerText || document.querySelector('.me-page')?.innerText.slice(0, 300))"));
    assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты «Профиля» с отзывом и ответом');
    await sleep(800); // отметка «прочитано» ушла на сервер
    await open(link.path.replace(/#.*$/, ''), { teacher: false });
    assert.ok(await waitFor("document.querySelector('#notes')") && !await evaluate("/ответил на ваш отзыв/.test(document.querySelector('#notes').textContent)"), 'прочитанный ответ из колокольчика ушёл');
    assert.deepEqual(errors(), []);
  } finally {
    cookie = saved;
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
});

// 24.11: у менеджера свой адрес /manager/ — преподаватель и владелец, открывшие его, попадают в свой кабинет /teacher/ с тем же разделом
test('адрес /manager/ — только менеджеру: владелец оттуда попадает в /teacher/', { skip: !CHROME && 'нет Chrome' }, async () => {
  await open('/manager/trials');
  assert.ok(await waitFor("location.pathname === '/teacher/trials' && document.querySelector('.shell nav')"), 'владелец — в своём кабинете, тот же раздел');
  assert.equal(await evaluate('new URL(document.querySelector(".shell-brand").href).pathname'), '/teacher/');
  assert.deepEqual(errors(), []);
});

// 26.11 урок повторения после тестирования: страница со слабыми навыками группы и её презентация (docs/SCENARIOS.md, docs/UX.md §5з7)
// Стоит в конце файла: проверка заводит свою группу, а проверки кабинета менеджера выше считают группы на странице «Ученики»
ui('повторение после тестирования: слабые навыки группы с процентом, откуда процент, презентация повторения', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI повторение', students: 'Асанова Алина\nБеков Тимур', position: 'html/02' });
  for (const st of g.students) { const link = await call('POST', `/api/teacher/students/${st.id}/report-link`, {}); await call('POST', `/api/me/${encodeURIComponent(link.token)}/learn/answer`, { item: 'start/01#el3', answer: 'не знаю' }); }
  await open('/teacher/program/review/t1/1');
  assert.ok(await waitFor('!!document.querySelector("#rvGroup")'), 'групп несколько: есть выбор группы');
  await evaluate(`(() => { const s = document.querySelector('#rvGroup'); s.value = ${JSON.stringify(g.id)}; s.dispatchEvent(new Event('change', { bubbles: true })); })()`);
  assert.ok(await waitFor('/Элемент .*верных ответов у группы: 0%/.test(document.querySelector("#rvTaken")?.innerText.replace(/\\s+/g, " ") || "")'), 'слабый навык группы и его процент');
  assert.equal(await evaluate('document.querySelector("#rvTitle").innerText'), 'Повторение 1 после «Тестирование 1. HTML&CSS»');
  assert.equal(await evaluate('document.querySelector("#rvSource").innerText'), 'Тестирование эта группа ещё не писала: проценты посчитаны по ответам на уроках и в тренажёре.');
  assert.equal(await evaluate('document.querySelector("#rvDeck").getAttribute("href")'), `/kit/?review=t1&g=${g.id}&part=1`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 883, deviceScaleFactor: 2, mobile: true });
  try {
    assert.ok(await waitFor('innerWidth === 370'), 'узкое окно');
    assert.ok(await evaluate('Math.round(document.querySelector("#rvDeck").getBoundingClientRect().height) >= 44 && document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'в узком окне кнопка не ниже 44 точек (высота дробная: округляем), вбок не уезжает');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  // презентация повторения: обложка с навыком и процентом, слайд навыка с процентом, вопрос с разбором
  await open(`/kit/?review=t1&g=${g.id}&part=1`);
  assert.ok(await waitFor('!!window.LESSON && /ПОВТОРЕНИЕ/.test(document.body.innerText) && /Элемент\\s+0% верных/.test(document.body.innerText)'), 'обложка: «Повторение», навык и процент группы');
  assert.deepEqual(await evaluate('[window.LESSON.slides[0].type, window.LESSON.slides[1].type, window.LESSON.slides.at(-1).type, window.LESSON.slides.some((x) => x.type === "quiz")]'), ['cover', 'points', 'end', true]);
  await evaluate('location.hash = "#2"');
  assert.ok(await waitFor(`(() => { const s = document.querySelector(".slide.active"); return !!s && /Элемент: 0% верных/.test(s.innerText.replace(/\\s+/g, " ")) && s.scrollWidth <= s.clientWidth + 2; })()`), 'слайд навыка: название и процент группы, не обрезан');
  assert.deepEqual(errors(), []);
});

// 28.11 (Кирилл: «Что бы практикой не были статичные архивы, а всё было гибко динамично»; SPEC.md §7.27): практика урока в браузере.
// Заготовка из архива в редакторе, консоль и страница обновляются сами после правки, «Проверить» — та же автопроверка, что у архива:
// сделанный шаг получает ✓, у первого несделанного сказано, что не совпало. На телефоне «Проверить» видна на любой вкладке
test('практика в браузере: правка сразу видна, «Проверить» отмечает сделанный шаг; на телефоне три вкладки', { skip: !CHROME && 'нет Chrome' }, async () => {
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  await evaluate('localStorage.clear()');
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  assert.ok(await waitFor('document.querySelectorAll(".pr-step").length >= 5 && !document.querySelector("#check").disabled'), 'шаги задания и кнопка');
  assert.match(await evaluate('document.querySelector("#title").innerText'), /^Корзина кофейни$/i);
  assert.ok(await evaluate('/ШАГ 1/.test(document.querySelector("#editor").value)'), 'в редакторе заготовка с ТЗ');
  assert.equal(await evaluate('document.querySelector("#zip").getAttribute("href")'), '/js/16/materials/joint.zip', 'архив остаётся запасным');
  assert.deepEqual(await evaluate(`[document.querySelector('.pr-see').textContent, document.querySelector('.pr-see + pre').textContent, !!document.querySelector('.pr-step details pre .tk-str')]`), ['Должно появиться в консоли:', '3', true], '02.01: вывод назван, код «Как» цветной');
  await evaluate(`(() => { const ed = document.querySelector('#editor'); ed.value = ed.value.replace('// Проверка: 3\\n', '// Проверка: 3\\nconst buyButtons = document.querySelectorAll(".buy");\\nconsole.log(buyButtons.length);\\n'); ed.dispatchEvent(new Event('input')); })()`);
  assert.ok(await waitFor('document.querySelector("#console").innerText.trim() === "3"', 6000), 'консоль страницы ученика обновилась сама');
  await tap('#check');
  assert.ok(await waitFor('/1 из \\d+ шагов сделано/.test(document.querySelector("#res").innerText)', 10000), 'проверка прошла');
  assert.ok(await evaluate('document.querySelector(\'.pr-step[data-n="1"]\').classList.contains("pr-ok")'), 'шаг 1 отмечен');
  assert.match(await evaluate('document.querySelector("#res").innerText'), /Шаг 2/, 'у первого несделанного шага сказано, что не совпало');
  assert.match(await evaluate('document.querySelector("#check").innerText'), /через \d+ с/i, 'следующая проверка не раньше чем через 30 секунд');
  assert.ok(await evaluate('/buyButtons/.test(JSON.parse(localStorage.getItem("ml-practice:anon:js/16:joint")).files["script.js"])'), 'сделанное сохранено в браузере');
  // 02.01: то же задание дописали в соседней вкладке: здесь показан новый код, следующая правка его не сотрёт
  await evaluate(`(() => { const k = 'ml-practice:anon:js/16:joint', d = JSON.parse(localStorage.getItem(k)); d.files['script.js'] += '// из соседней вкладки'; const v = JSON.stringify(d); localStorage.setItem(k, v); dispatchEvent(new StorageEvent('storage', { key: k, newValue: v })); })()`);
  assert.ok(await evaluate('document.querySelector("#editor").value.endsWith("// из соседней вкладки")'), 'код из другой вкладки на месте');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 760, deviceScaleFactor: 2, mobile: true });
  try {
    assert.ok(await waitFor('innerWidth === 370'), 'узкое окно');
    await tap('[data-tab="code"]');
    assert.ok(await waitFor('getComputedStyle(document.querySelector(".pr-code")).display !== "none" && getComputedStyle(document.querySelector(".pr-task")).display === "none"'), 'вкладка «Код»');
    const vis = '(() => { const b = document.querySelector("#check").getBoundingClientRect(); return b.height >= 44 && b.bottom <= innerHeight + 1 && document.documentElement.scrollWidth <= document.documentElement.clientWidth; })()';
    assert.ok(await evaluate(vis), '«Проверить» видна на вкладке «Код», вбок ничего не уходит');
    await tap('[data-tab="out"]');
    assert.ok(await evaluate(vis), '…и на вкладке «Результат»');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  assert.deepEqual(errors(), []);
});

// 02.01: на телефоне результат проверки закрывал код до одной строки, боком кода не было вовсе; двойное касание «Начать заново» стирало
// работу; после правки под кнопками стояла прежняя «Принято, оценка»
ui('практика с телефона: код виден после проверки и боком, двойное касание не стирает, оценка не спорит с правкой', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'Практика с телефона', position: 'js/16', students: 'Телефонова Асель' });
  const { token } = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {});
  const size = (width, height) => cdp('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor: 2, mobile: true });
  const tall = () => evaluate('Math.round(document.querySelector("#editor").getBoundingClientRect().height)'), sent = (re) => waitFor(`${re}.test(document.querySelector("#sendRes").innerText)`, 10_000);
  await size(360, 640);
  try {
    await open('/practice/?l=js/16&p=joint&me=1', { teacher: false });
    await evaluate(`localStorage.clear(); localStorage.setItem("mlp_me", ${JSON.stringify(token)})`);
    await open('/practice/?l=js/16&p=joint&me=1', { teacher: false });
    assert.ok(await sent('/Телефонова Асель.*ещё не сдача/'), 'до сдачи сказано, чья работа и что она не сдана');
    await tap('[data-tab="code"]');
    const edit = (add) => evaluate(`(() => { const e = document.querySelector('#editor'); e.value += ${JSON.stringify(add)}; e.dispatchEvent(new Event('input')); })()`);
    await edit('\nconsole.log(stock.length);\n');
    const before = await tall(), line = await evaluate('document.querySelector("#editor").value.split("\\n").length - 1');
    assert.ok(before >= 150, 'места для кода: ' + before);
    await tap('#check');
    assert.ok(await waitFor('document.querySelector(".pr-sum")', 10_000));
    assert.ok(Math.abs(await tall() - before) <= 2, `проверка кода не закрыла: было ${before}, стало ${await tall()}`);
    await tap('[data-why]'); // «Что не так»: вкладка «Задание» с ошибкой, её строка открывает код
    await tap('[data-line]');
    assert.equal(await evaluate('(({ value: v, selectionStart: a, selectionEnd: b }) => v.slice(0, a).split("\\n").length + "|" + v.slice(a, b))(document.querySelector("#editor"))'), `${line}|console.log(stock.length);`);
    await tap('#send');
    assert.ok(await sent('/Принято, оценка \\d/'));
    await edit('// правка');
    assert.ok(await sent('/изменён и ещё не сдан. Сейчас оценка \\d/'));
    assert.equal(await evaluate('document.querySelector("#send").disabled'), false, 'исправленное можно сдать сразу');
    const box = () => evaluate('(({ left, top, width, height }) => [left, top, width, height].map(Math.round).join())(document.querySelector("#reset").getBoundingClientRect())'), was = await box();
    await tap('#reset'); await tap('#reset');
    assert.deepEqual([await box(), await evaluate('document.querySelector("#editor").value.endsWith("// правка")')], [was, true], 'двойное касание: работа на месте, кнопка не сдвинулась');
    await size(740, 360);
    assert.ok(await waitFor('innerWidth === 740')); assert.ok(await tall() >= 200, 'боком: ' + await tall());
    assert.ok(await evaluate('document.documentElement.scrollWidth <= innerWidth'), 'вбок ничего не уходит');
  } finally { await evaluate('localStorage.clear()'); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
  assert.deepEqual(errors().filter((x) => !/stock is not defined/.test(x)), [], 'ошибка только та, которую ученик написал сам');
});

// 02.01: «Проверьте» в вёрстке просит F12, а на телефоне его нет; задание советует SUMMARY.md, а среди вкладок его нет
ui('практика: про F12 на телефоне сказано, шпаргалка открывается ссылкой', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb();
  const g = await call('POST', '/api/teacher/groups', { title: 'Шпаргалка', position: 'js/16', students: 'Шпаргалова Айым' }), st = g.students[0]; // домашнее открывает тест урока
  const { token } = await call('POST', `/api/teacher/students/${st.id}/report-link`, {});
  await db.run("INSERT INTO quiz_attempts (id, token, lesson_id, group_id, student_id, name_key, full_name, status, layout, answers, percent, created_at) VALUES ('sh02ui', 'sh02ui', 'js/13', ?, ?, 'шпаргалова айым', 'Шпаргалова Айым', 'done', '[]', '{}', 100, ?)", [g.id, st.id, Date.now()]);
  const note = () => evaluate('document.querySelector(".pr-from")?.innerText || ""'), at = async (l, p) => { await open(`/practice/?l=${l}&p=${p}`, { teacher: false }); assert.ok(await waitFor('document.querySelectorAll(".pr-step").length')); return note(); };
  const laptop = await at('html/02', 'joint');
  assert.ok(!/без F12|На телефоне/.test(laptop), 'на ноутбуке F12 есть и нужен: ' + laptop);
  await evaluate(`localStorage.setItem('mlp_me', ${JSON.stringify(token)})`);
  assert.match(await at('js/13', 'homework&me=1'), /без F12/);
  const href = await evaluate('document.querySelector(\'.pr-from a[target="_blank"]\')?.getAttribute("href")');
  assert.equal(href, '/view/?l=js/13&p=summary&me=1');
  await open(href, { teacher: false });
  assert.ok(await waitFor('document.querySelector(".sheet h2, .sheet h1")'), 'шпаргалка открылась страницей');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 2, mobile: true }); await cdp('Emulation.setTouchEmulationEnabled', { enabled: true });
  try { assert.match(await at('html/02', 'joint'), /На телефоне нет F12/); }
  finally { await evaluate('localStorage.clear()'); await cdp('Emulation.setTouchEmulationEnabled', { enabled: false }); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 02.01, третья волна: цикл без конца давал белую страницу без слов, а причина в результате проверки стояла последней, ниже края панели
ui('практика: цикл без конца назван на странице, причина стоит раньше шага', async () => {
  const code = (c) => evaluate(`(() => { const e = document.querySelector('#editor'); e.value = ${JSON.stringify(c)}; e.dispatchEvent(new Event('input')); })()`);
  await cdp('Emulation.setDeviceMetricsOverride', { width: 360, height: 640, deviceScaleFactor: 1, mobile: true });
  try {
    // Chrome тестов держит рамку в одном процессе со страницей, настоящий цикл остановил бы и её: глушим ответы рамки
    const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: "addEventListener('message', (e) => window.__deaf && e.data.pong && e.stopImmediatePropagation())" });
    await open('/practice/?l=js/10&p=joint', { teacher: false });
    await evaluate('localStorage.clear()'); await cdp('Page.reload');
    assert.ok(await waitFor('document.querySelectorAll(".pr-step").length && !document.querySelector("#check").disabled'));
    await tap('[data-tab="out"]');
    await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier });
    await evaluate('window.__deaf = true');
    await code('console.log("до");');
    assert.ok(await waitFor('/цикл без конца/.test(document.querySelector("#console").innerText)', 20_000), 'в консоли сказано про цикл');
    assert.match(await evaluate('document.querySelector("#view").srcdoc'), /цикл без конца/, 'и на самой странице, белой она не остаётся');
    await evaluate('window.__deaf = false');
    await code('const rest = 5;\nrest.go();');
    await tap('#check');
    assert.ok(await waitFor('document.querySelector("#res .pr-notes")', 20_000), 'проверка ответила');
    await tap('[data-why]'); // «Что не так →» ведёт на «Задание»
    const place = await evaluate(`(() => { const n = document.querySelector('.pr-notes'), h = document.querySelector('.pr-hint'), r = n.getBoundingClientRect(), b = document.querySelector('#res').getBoundingClientRect(); return { first: !h || !!(n.compareDocumentPosition(h) & 4), seen: r.top >= b.top && r.bottom <= b.bottom + 1, text: n.innerText }; })()`);
    assert.match(place.text, /строка 2/); assert.deepEqual([place.first, place.seen], [true, true], 'причина видна без прокрутки, раньше шага');
    await code('console.log("ок");');
    assert.ok(await waitFor('document.querySelector("#console").innerText.trim() === "ок"', 6000), 'исправили: страница запустилась сама');
  } finally { await evaluate('localStorage.clear()'); await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 01.01 (Кирилл по снимку страницы проекта: «код обязательно везде цветным должен быть»; docs/UX.md §5з77)
ui('код цветной: проект урока, поле практики, задание, тренажёр Git', async () => {
  const hues = (sel) => `new Set([...document.querySelectorAll(${JSON.stringify(sel)})].filter((e) => e.textContent.trim()).map((e) => getComputedStyle(e).color)).size`;
  await open('/project/?l=js/16', { teacher: false });
  assert.ok(await waitFor(`${hues('#code .now [class*="tk-"]')} >= 3`), 'код, который печатают, цветной ещё до набора');
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  await evaluate('localStorage.clear()');
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  assert.ok(await waitFor('document.querySelectorAll(".pr-step").length >= 5'), 'практика открылась');
  await evaluate(`(() => { const ed = document.querySelector('#editor'); ed.value = 'const price = 150; // сом\\nconsole.log("Чай", price);\\n'.repeat(60); ed.dispatchEvent(new Event('input')); ed.scrollTop = 300; ed.dispatchEvent(new Event('scroll')); })()`);
  assert.ok(await evaluate(`${hues('.code-tint [class*="tk-"]')} >= 4`), 'то, что ученик пишет сам, тоже цветное');
  // раскрашенная копия лежит точно поверх поля: тот же текст, размеры и прокрутка, иначе курсор разошёлся бы с буквами
  assert.deepEqual(await evaluate(`(() => { const a = document.querySelector('#editor'), b = document.querySelector('.code-tint'), x = a.getBoundingClientRect(), y = b.getBoundingClientRect();
    return [b.textContent === a.value + '\\n', Math.round(x.left - y.left), Math.round(x.top - y.top), a.scrollTop - b.scrollTop, Math.abs(a.scrollHeight - b.scrollHeight) <= 24, getComputedStyle(a).fontSize === getComputedStyle(b).fontSize]; })()`), [true, 0, 0, 0, true, true]);
  await open('/view/?l=js/16&p=joint', { teacher: false });
  assert.ok(await waitFor(`${hues('#files pre code [class*="tk-"]')} >= 3`), 'код внутри текста задания цветной');
  await open('/gitsim/', { teacher: false });
  assert.ok(await waitFor('document.querySelector("[data-hint]")'), 'тренажёр Git открылся');
  await tap('[data-hint]');
  assert.ok(await waitFor(`${hues('.gs-hint [class*="tk-"]')} >= 1`), 'подсказка-команда цветная');
  assert.deepEqual(errors(), []);
});

// 26.12 (STATUS «Известные проблемы» 25.12): черновик практики свой у каждого ученика. Общий компьютер класса: ученица А набрала код
// и вышла, вошёл ученик Б — у него заготовка, а не код А; А вернулась — её код на месте. Черновик в прежнем ключе (без ученика) переходит к первому
// 02.01: у каждой вкладки свой тест; отставшая вкладка сверяет ответы с сервером и говорит, что тест завершён не в ней
ui('тест урока в двух вкладках', async () => {
  await open('/quiz/', { teacher: false });
  const api = (method, path, body, token) => evaluate(`fetch('/api/lesson/${path}', { method: '${method}', headers: { 'Content-Type': 'application/json', 'X-Attempt-Token': ${JSON.stringify(token || '')} }, body: ${body ? JSON.stringify(JSON.stringify(body)) : 'undefined'} }).then((r) => r.json())`);
  const start = async (lessonId) => (await api('POST', 'start', { lessonId, fullName: 'Вкладкина Айпери', device: 'two-tabs' })).token;
  const a = await start('js/14'), b = await start('js/13'), toTab = (t) => evaluate(`localStorage.setItem('mlq_token', '${t}')`);
  try {
    await evaluate('sessionStorage.clear()'); await toTab(a);
    await open('/quiz/test', { teacher: false });
    assert.ok(await waitFor('/JavaScript #14/i.test(document.querySelector(".qz-title")?.innerText || "")'));
    await toTab(b); await cdp('Page.reload');
    assert.ok(await waitFor('document.querySelector(".qz-title")'));
    assert.match(await evaluate('document.querySelector(".qz-title").innerText'), /JavaScript #14/i, 'после обновления тест этой вкладки');
    const [q1] = (await api('GET', 'state', null, a)).questions;
    await api('PUT', 'answer', { id: q1.id, choice: [0] }, a);
    await tap('.qz-dot.fin');
    assert.ok(await waitFor('/Отвечено 1 из/.test(document.querySelector(".qz-finish").innerText)'), 'ответ из другой вкладки посчитан');
    await api('POST', 'finish', null, a);
    await tap('.qz-dot[data-go="1"]'); await tap('.qz-opt'); await tap('#answer');
    assert.ok(await waitFor('document.querySelector(".qz-review") && /завершён в другой вкладке/.test(document.body.innerText)'), 'разбор и причина');
  } finally { await evaluate('sessionStorage.clear(); localStorage.clear()'); }
});

// 02.01: «Архив для VS Code» у несуществующего задания скачивал саму страницу; обрыв связи назывался «Задание не найдено»
ui('практика и тест урока: задания нет или нет связи', async () => {
  await open('/practice/?l=js/99&p=joint', { teacher: false });
  assert.ok(await waitFor('/Задание не найдено/.test(document.querySelector("#steps").innerText)'));
  assert.deepEqual(await evaluate('[document.querySelector("#zip").getBoundingClientRect().width, document.querySelector("#steps a")?.getAttribute("href")]'), [0, '/me/'], 'архива нет, есть дорога в кабинет');
  await cdp('Network.setBlockedURLs', { urls: ['*/js/16/meta.js*', '*/api/lesson/lessons*'] });
  try {
    await open('/practice/?l=js/16&p=joint', { teacher: false });
    assert.ok(await waitFor('/проверьте интернет/.test(document.querySelector("#steps").innerText)'), 'обрыв связи назван обрывом');
    await open('/quiz/?lesson=js/14', { teacher: false });
    assert.ok(await waitFor('/Не получилось загрузить тест/.test(document.querySelector("#join").innerText) && document.querySelector("#join button").innerText.trim().toLowerCase() === "обновить"'), 'тест: «Обновить», а не форма без урока');
  } finally { await cdp('Network.setBlockedURLs', { urls: [] }); }
  await open('/quiz/?lesson=js/14', { teacher: false });
  assert.ok(await waitFor('/JavaScript #14/i.test(document.querySelector("#pickedTitle")?.innerText || "")'), 'связь вернулась: урок выбран');
});

ui('практика в браузере: на общем компьютере у каждого ученика свой черновик', async () => {
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  await evaluate('localStorage.clear(); localStorage.setItem("ml-practice:js/16:joint", JSON.stringify({ files: { "index.html": "<p>прежний</p>" }, at: 1 })); localStorage.setItem("mlp_me", "AAAAAAAAAAAAAAAAAAAA")');
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  assert.ok(await waitFor('document.querySelectorAll(".pr-file, [data-file]").length >= 1 || document.querySelector("#editor").value.length > 0'), 'задание открылось');
  const keyA = await evaluate('crypto.subtle.digest("SHA-256", new TextEncoder().encode("ml-practice:AAAAAAAAAAAAAAAAAAAA")).then((d) => "ml-practice:" + Array.from(new Uint8Array(d).slice(0, 8), (b) => b.toString(16).padStart(2, "0")).join("") + ":js/16:joint")');
  assert.ok(await waitFor(`localStorage.getItem(${JSON.stringify(keyA)}) !== null && localStorage.getItem("ml-practice:js/16:joint") === null`), 'прежний черновик перешёл к первой ученице');
  assert.equal(await evaluate('Object.keys(localStorage).some((k) => k.startsWith("ml-practice:") && k.includes("AAAA"))'), false, 'ключа ученика в именах хранилища нет');
  await evaluate(`localStorage.setItem(${JSON.stringify(keyA)}, JSON.stringify({ files: { "script.js": "// код ученицы А" }, at: 2 })); localStorage.setItem("mlp_me", "BBBBBBBBBBBBBBBBBBBB")`);
  // 02.01: вошёл в соседней вкладке, а практика осталась открытой: она сама открывается за него, чужой код не сдаётся
  await evaluate('window.__old = 1; dispatchEvent(new StorageEvent("storage", { key: "mlp_me", newValue: "BBBBBBBBBBBBBBBBBBBB" }))');
  assert.ok(await waitFor('!window.__old && document.querySelector("#editor")?.value'), 'страница открылась заново');
  assert.ok(await waitFor('/ШАГ 1/.test(document.querySelector("#editor").value)'), 'у ученика Б заготовка задания');
  assert.equal(await evaluate('document.querySelector("#editor").value.includes("код ученицы А")'), false, 'чужого кода нет');
  await evaluate('localStorage.setItem("mlp_me", "AAAAAAAAAAAAAAAAAAAA")');
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  assert.ok(await waitFor('document.querySelector("#editor").value.includes("код ученицы А")'), 'у ученицы А её код');
  await evaluate('localStorage.clear()');
  assert.deepEqual(errors(), []);
});

// 02.01 (Кирилл: «Убери двойку за первую неделю»): занятие прошло 9 дней назад, ничего не сдано: ни двойки, ни долга, ни красного у родителя
ui('первая неделя по желанию: в «Заданиях», на странице урока и у родителя нет ни двойки, ни «не сдан»', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb(), ago = (n) => Date.now() - n * 864e5;
  const g = await call('POST', '/api/teacher/groups', { title: 'Первая неделя', position: 'html/02', students: 'Знакомова Айжан' }), st = g.students[0];
  await db.run('UPDATE study_groups SET created_at = ? WHERE id = ?', [ago(60), g.id]);
  await db.run('UPDATE students SET created_at = ?, parent_phone = ? WHERE id = ?', [ago(60), '+996 700 464 646', st.id]);
  await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'html/01', 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, ago(9)]);
  (await import('../../server/services/groups.js')).forgetGroup(g.id);
  const { token } = await call('POST', `/api/teacher/students/${st.id}/report-link`, {});
  const shot = async (name) => { if (process.env.UI_SHOTS) fs.writeFileSync(path.join(process.env.UI_SHOTS, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png' })).data, 'base64')); };
  await open('/me/', { teacher: false });
  await evaluate(`localStorage.clear(); localStorage.setItem("mlp_me", ${JSON.stringify(token)})`);
  await open('/me/tasks', { teacher: false });
  assert.ok(await waitFor('document.querySelector(".me-todo .me-task")'));
  const tasks = await evaluate('document.querySelector(".me-todo").innerText');
  assert.match(tasks, /В первую неделю они по желанию, двойки за них нет/); assert.doesNotMatch(tasks, /считается двойкой/);
  assert.match(tasks, /Тест: HTML&CSS #1[\s\S]*по желанию: в первую неделю не обязательно/);
  assert.match(tasks, /Самостоятельное задание: HTML&CSS #1\s+по желанию/);
  await shot('zadaniya');
  await open('/me/lesson/html/01', { teacher: false });
  assert.ok(await waitFor('document.querySelector("#lpParts [data-part=joint]") && document.querySelector("#lpHw .me-due")'));
  assert.match(await evaluate('document.querySelector("#lpParts [data-part=joint]").textContent'), /В первую неделю по желанию: можно не сдавать/);
  assert.equal(await evaluate('document.querySelector(".me-lp-grade").innerText.trim()'), '', 'оценки за урок нет');
  await shot('urok');
  const p0 = (await call('POST', '/api/account/login', { login: '+996 700 464 646', password: '0000' })).p;
  const { p } = await call('POST', '/api/parent/password', { p: p0, password: 'ui-roditel' });
  await evaluate(`localStorage.clear(); localStorage.setItem("mlp_par", ${JSON.stringify(p)})`);
  await open('/parent/', { teacher: false });
  assert.ok(await waitFor('document.querySelector(".pa-ls .sm-pill")'));
  const row = await evaluate('[...document.querySelectorAll(".pa-ls li")].find((x) => x.innerText.includes("HTML&CSS #1")).innerText');
  assert.match(row, /тест по желанию/); assert.match(row, /самостоятельное по желанию/); assert.match(row, /домашнее по желанию/); assert.doesNotMatch(row, /не сдан/);
  await shot('roditel');
  await evaluate('localStorage.clear()');
  assert.deepEqual(errors(), []);
});

// 02.01 (Кирилл: «что бы всегда было ясно что делать ученику»; docs/UX.md §5з79): после урока «Сегодня» ведёт по одному делу:
// тест → самостоятельное → домашнее → очки по желанию → следующий урок. На экране одна яркая кнопка, под ней видно, что дальше
ui('«Сегодня» ведёт по шагам: тест, самостоятельное, домашнее, очки по желанию, следующий урок; яркая кнопка всегда одна', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb();
  const { submit, grade } = await import('../../server/services/work.js'), { makeZip } = await import('../../web/app/zip-make.js');
  const { hhmm } = await import('../../server/services/attendance.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'Дорожка', position: 'js/16', students: 'Шагова Нурай' }), st = g.students[0];
  const today = (new Date(Date.now() + 6 * 3600_000).getUTCDay() + 6) % 7 + 1; // урок не сегодня: в день урока то, что по желанию, не зовёт
  await call('PUT', `/api/teacher/groups/${g.id}/schedule`, { schedule: [1, 2, 3, 4, 5, 6, 7].filter((d) => d !== today).map((d) => ({ d, t: hhmm(Date.now()) })) });
  await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'js/15', 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, Date.now() - 3600_000]);
  (await import('../../server/services/groups.js')).forgetGroup(g.id);
  const { token } = await call('POST', `/api/teacher/students/${st.id}/report-link`, {});
  const send = async (part) => { await submit(token, 'js/15', part, Buffer.from(await makeZip({ 'script.js': 'let a = 1;' }).arrayBuffer())); await grade((await db.get('SELECT id FROM work_submissions WHERE student_id = ? AND part = ?', [st.id, part])).id, { name: 'Учитель', role: 'teacher' }, { grade: 5 }); };
  const shot = async (name) => { if (process.env.UI_SHOTS) fs.writeFileSync(path.join(process.env.UI_SHOTS, name + '.png'), Buffer.from((await cdp('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })).data, 'base64')); };
  const sizes = { tel: { width: 390, height: 844, deviceScaleFactor: 2, mobile: true }, pk: { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false } };
  const look = async (page, name) => {
    for (const [k, size] of Object.entries(sizes)) {
      await cdp('Emulation.setDeviceMetricsOverride', size);
      await cdp('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: k === 'pk' ? 'light' : 'dark' }] }); // обе темы
      await open(page, { teacher: false });
      assert.ok(await waitFor('document.querySelector(".me-track")'), name + ': дорожка на экране');
      assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), name + ', ' + k + ': без прокрутки вбок');
      if (/lesson/.test(page)) assert.ok(await waitFor('document.querySelector("#lpParts [data-part=solo]")'), name + ': задания загрузились');
      await sleep(process.env.UI_SHOTS ? 900 : 0); await shot(`dor-${name}-${k}`);
    }
    return evaluate(`({ head: document.querySelector('.me-do h2, #lpNext b')?.textContent || '', steps: [...document.querySelectorAll('.me-track li')].map((x) => x.dataset.s + ':' + x.querySelector('b').textContent),
      bright: [...document.querySelectorAll('.me-page .action')].filter((x) => x.getClientRects().length && !x.disabled && !x.classList.contains('secondary')).map((x) => x.textContent) })`);
  };
  const S = (...done) => ['Урок', 'Тест', 'Самостоятельное', 'Домашнее', 'Дополнительное'].map((n, i) => `${i < done[0] ? 'done' : i === done[0] ? 'now' : 'todo'}:${n}`).concat('next:Следующий урок');
  try {
    await open('/me/', { teacher: false });
    await evaluate(`localStorage.clear(); localStorage.setItem("mlp_me", ${JSON.stringify(token)})`);
    assert.deepEqual(await look('/me/', 'test'), { head: 'Пройдите тест', steps: S(1), bright: ['Пройти тест'] });
    await db.run("INSERT INTO quiz_attempts (id, token, lesson_id, group_id, student_id, name_key, full_name, status, layout, answers, percent, created_at) VALUES ('dor1', 'dor1', 'js/15', ?, ?, 'шагова нурай', 'Шагова Нурай', 'done', '[]', '{}', 100, ?)", [g.id, st.id, Date.now()]);
    assert.deepEqual(await look('/me/', 'sam'), { head: 'Сдайте самостоятельное задание', steps: S(2), bright: ['Открыть задание'] });
    await send('joint');
    assert.deepEqual(await look('/me/', 'dz'), { head: 'Сделайте домашнее задание', steps: S(3), bright: ['Открыть задание'] });
    assert.match(await evaluate('document.querySelector(".me-do-sub").textContent'), /^В браузере или в своём редакторе/, 'что делать, одной строкой');
    assert.deepEqual((await look('/me/lesson/js/15', 'urok')).bright, ['Делать в браузере'], 'на странице урока яркая кнопка тоже одна');
    // планшет и узкий ноутбук: подписи остановок не заходят на соседа
    await open('/me/', { teacher: false });
    for (const width of [720, 768, 1024]) {
      await cdp('Emulation.setDeviceMetricsOverride', { width, height: 800, deviceScaleFactor: 1, mobile: false });
      assert.ok(await waitFor('document.querySelector(".me-track")'));
      assert.ok(await evaluate('(() => { const r = [...document.querySelectorAll(".me-track b")].map((x) => x.getBoundingClientRect()); return r.length === 6 && r.every((x, i) => !i || r[i - 1].right < x.left) && document.documentElement.scrollWidth <= innerWidth; })()'), 'подписи не слипаются при ширине ' + width);
    }
    await send('homework');
    const solo = await look('/me/', 'ochki');
    assert.deepEqual(solo, { head: 'Можно взять ещё 15 очков', steps: S(4), bright: ['Открыть задание'] }, 'главное сделано: зовём за очками');
    await evaluate('document.querySelector(".me-do [data-hw]").click()');
    assert.ok(await waitFor('document.querySelector("#lpParts [data-part=solo]")?.getClientRects().length'), 'открылось дополнительное задание');
    await db.run("INSERT INTO practice_attempts (id, who, group_id, student_id, lesson_id, part, done, total, ok_steps, notes, files_hash, at) VALUES ('dor2', ?, ?, ?, 'js/15', 'solo', 99, 99, '[]', 0, 'h', ?)", ['s:' + st.id, g.id, st.id, Date.now()]);
    const wait = await look('/me/', 'zhdem');
    assert.deepEqual([wait.steps[0], wait.bright], ['now:Урок', []], 'всё сделано: зовём на следующий урок');
    assert.match(await evaluate('document.querySelector(".me-do").innerText'), /Приходите на урок/);
    assert.ok(await evaluate('document.querySelector(".me-join .action").disabled && /Кнопка включится, когда урок начнётся/.test(document.querySelector(".me-do").textContent)'), 'до урока кнопка не нажимается, и сказано почему');
    // компьютер: поле причины широкое, кнопка той же высоты рядом, при нажатии ничего не сдвигается
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1024, height: 768, deviceScaleFactor: 1, mobile: false });
    await sleep(200);
    const exAt = 'Math.round(document.querySelector("[data-excuse]").getBoundingClientRect().top)', exWas = await evaluate(exAt);
    await tap('[data-excuse]');
    assert.deepEqual(await evaluate(`(() => { const i = document.querySelector("#exForm input").getBoundingClientRect(), b = document.querySelector("#exForm button").getBoundingClientRect(); return [i.width > 150, Math.abs(i.top - b.top) < 2, Math.abs(i.bottom - b.bottom) < 2, ${exAt}]; })()`), [true, true, true, exWas]);
    await sleep(700); // раньше это второе касание двойного нажатия
    await tap('[data-excuse]');
    assert.equal((await look('/me/lesson/js/15', 'urok-vse')).head, 'По этому уроку всё сделано');
    await evaluate('localStorage.clear()');
    assert.deepEqual(errors(), []);
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); await cdp('Emulation.setEmulatedMedia', { features: [] }); }
});

// 02.01 (Кирилл: «сам через редактор мог сделать дз и сдать любым ему удобным способом»; docs/UX.md §5з80): папка, файлы, перетаскивание.
// В папке лежат скачанные библиотеки и служебные файлы: на сервер уходит только код
ui('домашнее из своего редактора: папка, файлы и перетаскивание; пустая папка объяснена, лишнее не уходит', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb(), { readZip } = await import('../../server/zip.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'Свой редактор', position: 'js/16', students: 'Редакторова Аида' }), st = g.students[0];
  await db.run("INSERT INTO quiz_attempts (id, token, lesson_id, group_id, student_id, name_key, full_name, status, layout, answers, percent, created_at) VALUES ('ed1', 'ed1', 'js/15', ?, ?, 'x', 'x', 'done', '[]', '{}', 100, ?)", [g.id, st.id, Date.now()]);
  await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'js/15', 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, Date.now() - 3600_000]);
  (await import('../../server/services/groups.js')).forgetGroup(g.id);
  const { token } = await call('POST', `/api/teacher/students/${st.id}/report-link`, {});
  await open('/me/', { teacher: false });
  await evaluate(`localStorage.clear(); localStorage.setItem("mlp_me", ${JSON.stringify(token)})`);
  await open('/me/lesson/js/15#homework', { teacher: false });
  assert.ok(await waitFor('document.querySelector("#lpHw input[webkitdirectory]")', 10000));
  assert.deepEqual(await evaluate('[...document.querySelectorAll("#lpHw .me-way1 b")].map((x) => x.textContent)'), ['В браузере', 'В своём редакторе'], 'два пути рядом');
  const res = 'document.querySelector("#lpHw .me-hw-res").textContent';
  // files: [путь, текст]; путь папки браузер даёт только при настоящем выборе, здесь подставлен
  const pick = (sel, files) => evaluate(`(() => { const d = new DataTransfer(); ${JSON.stringify(files)}.forEach(([p, t]) => { const f = new File([t], p.split('/').pop()); Object.defineProperty(f, 'webkitRelativePath', { value: p.includes('/') ? p : '' }); d.items.add(f); });
    const i = document.querySelector('#lpHw ${sel}'); Object.defineProperty(i, 'files', { value: ${JSON.stringify(files)}.map(([p, t]) => { const f = new File([t], p.split('/').pop()); Object.defineProperty(f, 'webkitRelativePath', { value: p.includes('/') ? p : '' }); return f; }), configurable: true }); i.dispatchEvent(new Event('change')); })()`);
  const sent = async () => { const w = await db.get('SELECT id FROM work_submissions WHERE student_id = ? ORDER BY created_at DESC LIMIT 1', [st.id]); return w && (await call('GET', `/api/teacher/work/${w.id}`)); };
  await pick('input[webkitdirectory]', [['dz/node_modules/a/index.js', 'x'], ['dz/.DS_Store', 'x']]);
  assert.ok(await waitFor(`/Здесь нет файлов задания/.test(${res})`), 'в папке один мусор: сказано, что выбрать');
  assert.equal(await sent(), undefined, 'пустое не отправляли');
  await pick('input[webkitdirectory]', [['dz/script.js', 'let a = 1;'], ['dz/index.html', '<h1>1</h1>'], ['dz/node_modules/a/index.js', 'x']]);
  assert.ok(await waitFor(`/^Принято/.test(${res})`, 15000), 'папка принята');
  const files = async () => Object.keys(readZip(Buffer.from((await db.get('SELECT data FROM work_submissions WHERE student_id = ? ORDER BY created_at DESC LIMIT 1', [st.id])).data, 'base64')));
  assert.deepEqual((await files()).map((x) => x.split('/').pop()).sort(), ['index.html', 'script.js'], 'библиотеки не ушли');
  assert.ok(await evaluate('!document.querySelector("#lpHw").hidden && document.querySelector("#lpParts").hidden'), 'шаг на месте');
  // перетащил файл на «В своём редакторе»
  await evaluate(`(() => { const d = new DataTransfer(); d.items.add(new File(['let b = 2;'], 'script.js')); const z = document.querySelector('#lpHw [data-drop]'); window.__drop = []; for (const t of ['dragover', 'drop']) { const e = new DragEvent(t, { dataTransfer: d, bubbles: true, cancelable: true }); z.dispatchEvent(e); window.__drop.push(e.defaultPrevented); } })()`);
  assert.deepEqual(await evaluate('window.__drop'), [true, true], 'браузер не открыл файл вместо страницы');
  assert.ok(await waitFor(`/^Принято/.test(${res})`, 15000), 'перетащенное принято');
  assert.equal((await db.get('SELECT COUNT(*) AS n FROM work_submissions WHERE student_id = ?', [st.id])).n, 2);
  await evaluate('localStorage.clear()');
  assert.deepEqual(errors(), []);
});

// 02.01 (Кирилл: «визуал всех страниц у ученика должен быть в стиле главной», «рейтинг… группы среди групп»; docs/UX.md §5з81, §5з82)
ui('небо и заголовок с картинкой на всех страницах ученика; рейтинг: пьедестал, место группы и приз месяца', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb();
  const contest = await import('../../server/services/contest.js'), from = contest.startOf(contest.monthOf(Date.now()));
  const mk = async (title, names) => { const g = await call('POST', '/api/teacher/groups', { title, position: 'js/16', students: names.join('\n') }); await db.run('UPDATE students SET created_at = ?, joined_at = ? WHERE group_id = ?', [from - 864e5, from - 864e5, g.id]); return g; };
  const a = await mk('Небо-1', ['Первая Аида', 'Вторая Бота', 'Третья Вера', 'Седьмая Гуля']), b = await mk('Небо-2', ['Один Азат', 'Два Бек', 'Три Дан']);
  let n = 0;
  const type = async (st, k) => { for (let j = 0; j < k; j++) await db.run("INSERT INTO speed_results (id, student_id, device, snippet, wpm, accuracy, ms, counted, flagged, at) VALUES (?, ?, 'phone', 'x', 20, 1, 9000, 1, 0, ?)", ['sky' + ++n, st.id, Date.now() - 1000 - j]); };
  for (const [i, k] of [4, 3, 2, 1].entries()) await type(a.students[i], k);
  for (const st of b.students) await type(st, 1);
  // готовый счёт месяца: сам расчёт проверяет contest.test.js, здесь страница. 1-го числа ни один срок домашнего ещё не прошёл бы
  await db.run('DELETE FROM group_months');
  for (const [id, title, people, avg, score] of [['', '', 0, 50, 0], [a.id, 'Небо-1', 4, 62.3, 55.5], [b.id, 'Небо-2', 3, 33.6, 43.9]]) await db.run('INSERT INTO group_months (month, group_id, title, score, avg, people, at, final) VALUES (?, ?, ?, ?, ?, ?, ?, 0)', [contest.monthOf(Date.now()), id, title, score, avg, people, Date.now()]);
  const { token } = await call('POST', `/api/teacher/students/${a.students[3].id}/report-link`, {});
  const sky = (dark) => `/linear-gradient/.test(getComputedStyle(${dark}).backgroundImage)`;
  try {
    await open('/me/', { teacher: false });
    await evaluate(`localStorage.clear(); localStorage.setItem("mlp_me", ${JSON.stringify(token)})`);
    for (const size of [{ width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }]) {
      await cdp('Emulation.setDeviceMetricsOverride', size);
      for (const page of ['', 'path', 'tasks', 'rating', 'train', 'train/battles', 'train/typing', 'skills', 'profile', 'lesson/js/15']) {
        await open('/me/' + page, { teacher: false });
        assert.ok(await waitFor('document.querySelector(".me-in h1") && !document.querySelector(".ml-wait")', 10000), page);
        assert.ok(await evaluate(sky('document.querySelector(".me.me-in")')), 'небо: ' + page);
        assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'без прокрутки вбок: ' + page);
        // бесконечное движение только сдвигом и прозрачностью: бегущий пунктир дома занимал слабый процессор на 96% (02.01.2027)
        assert.deepEqual(await evaluate(`[...new Set(document.getAnimations().filter((a) => a.effect.getTiming().iterations === Infinity).flatMap((a) => a.effect.getKeyframes().flatMap((k) => Object.keys(k))))].filter((k) => !['offset', 'computedOffset', 'easing', 'composite', 'transform', 'opacity'].includes(k))`), [], 'движение не нагружает: ' + page);
        if (!['', 'path', 'lesson/js/15'].includes(page)) assert.ok(await evaluate('!!document.querySelector(".me-head svg") && document.querySelectorAll(".me-page h1").length === 1'), 'картинка раздела и один заголовок: ' + page);
        assert.deepEqual((await evaluate(FONT_SCAN)).filter((x) => !/«.»$/u.test(x)), [], 'шрифты: ' + page); // знаки набираемого кода крупнее текста
      }
      // тест, практика и проект: то же небо и та же тема
      for (const page of ['/quiz/?lesson=js/15&me=1&ask=1', '/quiz/?lesson=js/15&me=1', '/practice/?l=js/15&p=joint&me=1', '/project/?l=js/15']) for (const mode of ['light', 'dark']) {
        await evaluate(`localStorage.setItem('ml_theme', '${mode}')`);
        await open(page, { teacher: false });
        assert.deepEqual(await evaluate(`[${sky('document.documentElement')}, document.documentElement.classList.contains('${mode}'), /Manrope/.test(getComputedStyle(document.body).fontFamily), document.documentElement.scrollWidth <= document.documentElement.clientWidth]`), [true, true, true, true], page + ' ' + mode);
      }
      await evaluate("localStorage.removeItem('ml_theme')");
    }
    await open('/me/rating', { teacher: false });
    assert.ok(await waitFor('document.querySelectorAll(".rt-pod").length === 2'), 'два пьедестала');
    const text = await evaluate('document.querySelector(".me-page").innerText');
    assert.match(text, /Вы на 4-м месте[^]*До 3-го места 2 очка/); assert.match(text, /Лучшей группе пицца с колой/); assert.match(text, /Ваша группа на 1-м месте/);
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".rt-top .rt-pod span")].map((x) => x.textContent)'), ['Бота В.', 'Аида П.', 'Гуля С.'], 'порядок по местам, фамилия первой буквой');
    assert.doesNotMatch(await evaluate('document.querySelector(".rt-race").innerText'), /Азат|Бек|Дан/, 'имён из другой группы нет');
    assert.ok(await evaluate('!!document.querySelector(".rt-top .rt-prize svg")'), 'картинка моего места');
    // формулы с пояснениями и своими числами (02.01, SPEC.md §7.42): закрыты, пока не нужны; кнопка у счёта группы открывает свою
    assert.equal(await evaluate('document.querySelectorAll(".rt-fx").length + " " + document.querySelectorAll(".rt-fx[open]").length'), '2 0');
    await evaluate('document.querySelector("[data-how=group]").click()');
    const how = await evaluate('document.querySelector(".rt-fx[open]").innerText.replace(/\\s+/g, " ")');
    assert.match(how, /4 × 62,3 \+ 5 × 50 (разделить на )?4 \+ 5 = 55,5/); assert.match(how, /Небо-2 3 33,6 43,9/);
    await evaluate('document.querySelector(".rt-fx[data-fx=mine] summary").click()');
    assert.match(await evaluate('document.querySelector(".rt-fx[data-fx=mine]").innerText'), /У вас: 0 \+ 2 \+ 0 = 2/);
    for (const size of [{ width: 390, height: 844, deviceScaleFactor: 1, mobile: true }, { width: 1366, height: 768, deviceScaleFactor: 1, mobile: false }]) {
      await cdp('Emulation.setDeviceMetricsOverride', size);
      assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'формулы без прокрутки вбок');
      assert.deepEqual(await evaluate(FONT_SCAN), [], 'шрифты формул');
    }
    await open('/me/', { teacher: false });
    assert.ok(await waitFor('/Группа на 1-м месте[^]*Приз лучшей группе: пицца с колой/.test(document.querySelector(".rt-two")?.innerText || "")'), 'на «Сегодня» строка о группе месяца');
    assert.match(await evaluate('document.querySelector(".rt-two").innerText'), /Практика дня: 2 из 5/, 'и ритм недели');
    assert.deepEqual(await evaluate('[...new Set([...document.querySelectorAll(".rt-dots i")].map((x) => x.offsetWidth))]'), [8], 'точки недели одного размера (02.01: сегодняшняя раздулась от чужого стиля)');
    await evaluate('localStorage.clear()');
    assert.deepEqual(errors(), []);
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 27.12, путь домашней работы: сдал во вкладке «Делать в браузере» и вернулся (долг ушёл из «Заданий»); комментарий учителя по строкам;
// сдал исправленное: родитель видит «ждёт проверки», как ученик, а не прежнюю оценку
ui('домашняя работа: долг уходит сразу после сдачи в соседней вкладке, комментарий по строкам, родитель видит то же', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb();
  const { submit, grade } = await import('../../server/services/work.js'), { makeZip } = await import('../../web/app/zip-make.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'Долг ушёл', position: 'js/16', students: 'Повторова Нурай' }), st = g.students[0];
  const { token } = await call('POST', `/api/teacher/students/${st.id}/report-link`, {});
  const send = async (part, code) => submit(token, 'js/15', part, Buffer.from(await makeZip({ 'script.js': code }).arrayBuffer()));
  await db.run("INSERT INTO quiz_attempts (id, token, lesson_id, group_id, student_id, name_key, full_name, status, layout, answers, percent, created_at) VALUES ('hw27ui', 'hw27ui', 'js/15', ?, ?, 'повторова нурай', 'Повторова Нурай', 'done', '[]', '{}', 100, ?)", [g.id, st.id, Date.now()]);
  await db.run("INSERT INTO group_lessons (group_id, lesson_id, state, source, at) VALUES (?, 'js/15', 'done', 'nobroadcast', ?) ON CONFLICT (group_id, lesson_id) DO UPDATE SET state = 'done', source = 'nobroadcast', at = excluded.at", [g.id, Date.now() - 3600_000]);
  await send('homework', 'let a = 1;');
  await grade((await db.get('SELECT id FROM work_submissions WHERE student_id = ?', [st.id])).id, { name: 'Учитель', role: 'teacher' }, { grade: 3, comment: 'Шаг 1: имя\nШаг 2: скобки' });
  // ученик: комментарий по строкам; сдал самостоятельное в соседней вкладке и вернулся
  await open('/me/', { teacher: false });
  await evaluate(`localStorage.clear(); localStorage.setItem("mlp_me", ${JSON.stringify(token)})`);
  await open('/me/lesson/js/15', { teacher: false });
  assert.ok(await waitFor('document.querySelector("#lpHw .me-mark p") && document.querySelector("#lpParts a[href^=\'/practice/\']")'));
  assert.ok(await evaluate('(() => { const p = document.querySelector("#lpHw .me-mark p"); return p.innerText.split("\\n").length === 2; })()'), 'две строки комментария не слиплись');
  await evaluate('(() => { const a = document.querySelector("#lpParts a[href^=\'/practice/\']"); a.removeAttribute("target"); a.addEventListener("click", (e) => e.preventDefault()); a.click(); })()');
  await send('joint', 'let b = 1;');
  await evaluate('document.dispatchEvent(new Event("visibilitychange"))');
  assert.ok(await waitFor('/Автопроверка|Отправлено/.test(document.querySelector("#lpParts [data-part=joint]")?.textContent || "")'), 'на странице урока сдано');
  await sleep(500);
  await evaluate('location.hash = "#/tasks"');
  assert.ok(await waitFor('document.getElementById("app").dataset.view === "tasks"'));
  assert.equal(await evaluate('/Самостоятельное задание: JavaScript #15/.test(document.querySelector("#app").textContent)'), false, 'долга в «Заданиях» больше нет');
  assert.ok(await evaluate('/Исправить домашнее задание: JavaScript #15/.test(document.querySelector("#app").textContent)'), 'оценка 3: «Исправить»');
  // ученик исправил и сдал снова: автопроверка насчитала меньше, но оценку учителя не опускает (02.01); родитель видит то же
  await send('homework', 'let a = 3;');
  await db.run('UPDATE students SET parent_phone = ? WHERE id = ?', ['+996 700 454 545', st.id]);
  const p0 = (await call('POST', '/api/account/login', { login: '+996 700 454 545', password: '0000' })).p;
  const { p } = await call('POST', '/api/parent/password', { p: p0, password: 'ui-roditel' });
  await evaluate(`localStorage.clear(); localStorage.setItem("mlp_par", ${JSON.stringify(p)})`);
  await open('/parent/', { teacher: false });
  assert.ok(await waitFor('document.querySelector(".pa-ls")'), 'кабинет родителя');
  assert.match(await evaluate('document.querySelector(".pa-ls").innerText'), /домашнее оценка 3/);
  assert.match(await evaluate('document.querySelector(".pa-ls").innerText'), /самостоятельное (оценка|сдано)/, '02.01: видно всё, из чего складывается оценка');
  await evaluate('localStorage.clear()');
  assert.deepEqual(errors(), []);
});

// 27.12 (Кирилл: «оценка и проверка будут автоматическими полностью. А ученику, что бы предлагалось задать вопрос, который вместе с
// заданием пришел бы саппорту»): ученик сдал, видит оценку и что исправить, спрашивает; саппорт видит вопрос с кодом и отвечает
ui('домашняя работа: оценка сразу, ученик задаёт вопрос, саппорт отвечает рядом с кодом, ответ приходит ученику', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb();
  const work = await import('../../server/services/work.js'), { makeZip } = await import('../../web/app/zip-make.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'Вопросы к заданию', position: 'js/17', students: 'Асылова Аида\nБыстров Бек' });
  await db.run('UPDATE students SET created_at = 1 WHERE group_id = ?', [g.id]);
  const start = fs.readFileSync(path.join(ROOT, 'course/js/16/materials/homework/script.js'), 'utf8');
  const step1 = 'let count = 0;\ndocument.querySelector("#plus").addEventListener("click", () => { count++; document.querySelector("#value").textContent = count; console.log(count); });\n';
  const tokens = [];
  for (const [i, st] of g.students.entries()) {
    const { token } = await call('POST', `/api/teacher/students/${st.id}/report-link`, {});
    tokens.push(token);
    await db.run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, layout, answers, percent, result, student_id, group_id) VALUES (?, 'js/16', ?, 'x', 'x', 'done', 1, '[]', '{}', 100, '{\"items\":[]}', ?, ?)", ['fast' + i, 'fast' + i, st.id, g.id]);
  }
  await work.submit(tokens[0], 'js/16', 'homework', Buffer.from(await makeZip({ 'homework/script.js': start.replace(/(\/\/ ── ШАГ 2)/, step1 + '$1') }).arrayBuffer()));
  // ученик
  const lesson = async (token) => {
    await open('/me/?k=' + token, { teacher: false });
    assert.ok(await waitFor('document.querySelector(".me-in")'), 'кабинет открылся');
    await evaluate('location.hash = "#/lesson/js/16"');
    assert.ok(await waitFor('document.querySelector("#lpHw .me-ask form")', 10000), 'можно задать вопрос');
    await tap('.me-track [data-step=homework]');
  };
  await lesson(tokens[0]);
  assert.match(await evaluate('document.querySelector("#lpHw").innerText'), /Домашнее задание[^]*\n2\n[^]*Исправьте сначала шаг 2/, 'оценка сразу и что исправить');
  assert.equal(await evaluate('document.querySelectorAll("#lpHw .me-job-steps .ok").length'), 1, 'сделанный шаг зачёркнут');
  // 02.01: сдал заново со страницы урока: страница на месте, «Принято» и оценка на экране
  const again = start.replace(/(\/\/ ── ШАГ 2)/, step1 + '\n$1');
  await evaluate(`(() => { document.querySelector(".me-lp").dataset.same = 1; const i = document.querySelector("input[data-send=homework][multiple]"), d = new DataTransfer(); d.items.add(new File([${JSON.stringify(again)}], "script.js")); i.files = d.files; i.dispatchEvent(new Event("change", { bubbles: true })); })()`);
  assert.ok(await waitFor('/Принято/.test(document.querySelector("#lpHw .me-hw-res")?.textContent || "")', 10000), 'принято');
  assert.ok(await waitFor('(() => { const b = document.querySelector("#lpHw .me-mark").getBoundingClientRect(); return b.top >= 0 && b.top < innerHeight; })()'), 'оценка на экране');
  assert.ok(await evaluate('!!document.querySelector(".me-lp[data-same]")'), 'страница не перерисована: запись урока продолжает идти');
  await tap('#lpHw .me-help summary');
  await tap('#lpHw .me-ask button');
  assert.match(await evaluate('document.querySelector("#lpHw .me-ask .me-hint").textContent'), /Напишите/, 'пустой вопрос не уходит');
  await evaluate('(() => { const t = document.querySelector("#lpHw .me-ask textarea"); t.value = "Шаг 2: кнопка <b>минус</b> молчит"; t.dispatchEvent(new Event("input")); })()');
  await tap('#lpHw .me-ask button');
  assert.ok(await waitFor('/минус[^]*Ответа пока нет/.test(document.querySelector("#lpHw .me-ask .me-rv-list")?.innerText || "")'), 'вопрос на месте');
  await call('POST', `/api/me/${tokens[1]}/ask/js/16/homework`, { text: 'С чего начать?' });
  await evaluate('localStorage.clear()');
  // саппорт
  await open('/teacher/work');
  assert.ok(await waitFor('/Асылова Аида/.test(document.querySelector(".wk-who")?.innerText || "")', 10000), 'первый вопрос сразу на экране');
  assert.match(await evaluate('document.querySelector(".wk-ask").innerText'), /кнопка <b>минус<\/b> молчит/, 'текст вопроса как написан');
  assert.match(await evaluate('document.querySelector(".wk-own").innerText'), /count\+\+/, 'код ученика рядом');
  assert.equal(await evaluate('/Действие: нажмите/.test(document.querySelector(".wk-code").innerText)'), false, 'текст задания не мешает');
  assert.ok(await evaluate('document.querySelector(".wk-ok").getBoundingClientRect().bottom <= innerHeight'), '«Ответить» видна без прокрутки');
  await tap('[data-view="page"]');
  assert.ok(await waitFor('document.querySelector(".wk-frame")?.srcdoc.includes("plus")'), 'страница ученика открывается рядом');
  assert.equal(await evaluate('document.querySelector(".wk-frame").getAttribute("sandbox")'), 'allow-scripts', 'код ученика не имеет доступа к кабинету');
  await evaluate('document.querySelector(".wk-form textarea").value = "Повесьте обработчик на #minus"');
  await tap('.wk-ok');
  assert.ok(await waitFor('/Быстров Бек/.test(document.querySelector(".wk-who")?.innerText || "")'), 'сразу следующий вопрос');
  assert.match(await evaluate('document.querySelector(".wk-code").innerText'), /Работу ещё не сдавал/);
  // пока писали, ответил другой
  const [q2] = (await call('GET', '/api/teacher/work')).questions;
  await call('POST', `/api/teacher/work-questions/${q2.id}/reply`, { text: 'С шага 1' });
  await evaluate('document.querySelector(".wk-form textarea").value = "Второй ответ"');
  await tap('.wk-ok');
  assert.ok(await waitFor('/Вопросов нет/.test(document.body.innerText)'), 'всё отвечено');
  // ответ у ученика
  await open('/me/?k=' + tokens[0], { teacher: false });
  assert.ok(await waitFor('/Ответ на ваш вопрос: JavaScript #16/.test(document.querySelector("#notes")?.textContent || "")'), 'в уведомлениях');
  // 02.01: «Читать» ведёт к самому ответу, и прочитан он, когда показался на экране
  await evaluate("[...document.querySelectorAll('#notes a')].find((a) => a.textContent === 'Читать').click()");
  const answer = 'document.querySelector("#lpHw .me-ask .is-new")';
  assert.ok(await waitFor(`/Повесьте обработчик на #minus/.test(${answer}?.innerText || "") && ${answer}.getBoundingClientRect().top >= 0 && ${answer}.getBoundingClientRect().bottom <= innerHeight`, 10000), 'ответ на экране');
  await sleep(300);
  assert.equal((await db.get('SELECT COUNT(*) AS n FROM work_questions WHERE reply_seen_at IS NOT NULL')).n, 1, 'прочитано только своё');
  await evaluate('localStorage.clear()');
  assert.deepEqual(errors(), []);
});

// 27.12: проверка в браузере — ещё не сдача. «Сдать работу» стоит под результатом, уходит тот же код; учитель открывает
// оценённую работу из карточки ученика и исправляет оценку. Итоговый тест: продлили в последнюю минуту — страница продолжает
ui('работа из браузера сдаётся одной кнопкой, оценку можно исправить; продлённый тест не закрывается сам', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb();
  const g = await call('POST', '/api/teacher/groups', { title: 'Сдача из браузера', position: 'js/16', students: 'Сдаева Салтанат' }), st = g.students[0];
  const { token } = await call('POST', `/api/teacher/students/${st.id}/report-link`, {});
  await open('/practice/?l=js/16&p=joint&me=1', { teacher: false });
  await evaluate(`localStorage.clear(); localStorage.setItem("mlp_me", ${JSON.stringify(token)})`);
  await open('/practice/?l=js/16&p=joint&me=1', { teacher: false });
  assert.ok(await waitFor('document.querySelectorAll(".pr-step").length >= 5 && !document.querySelector("#check").disabled'));
  await tap('#check');
  // 02.01: «Сдать работу» и оценка вне прокрутки результата; при сдаче ничего не сдвигается
  assert.ok(await waitFor('!document.querySelector("#send").disabled && /ещё не сдача/.test(document.querySelector("#sendRes").innerText)', 10000), 'после проверки — «Сдать работу»');
  // 02.01, третья волна: телефон боком прокручивает всю страницу, итог сданной работы другой высоты, и кнопки уезжали (575 → 363)
  await cdp('Emulation.setDeviceMetricsOverride', { width: 740, height: 360, deviceScaleFactor: 1, mobile: true });
  await evaluate(`document.querySelector('#res').innerHTML = ''; document.documentElement.style.overflowAnchor = 'none'; document.querySelector('#send').scrollIntoView({ block: 'center' })`); // как в Safari: прокрутку сам не держит
  const sendAt = '["#check", "#send", "#sendRes"].map((s) => Math.round(document.querySelector(s).getBoundingClientRect().top)).join()', wasAt = await evaluate(sendAt);
  await tap('#send');
  assert.ok(await waitFor('/Принято, оценка \\d/.test(document.querySelector("#sendRes").innerText)', 10000), 'сдано и оценено автопроверкой');
  assert.equal(await evaluate(sendAt), wasAt);
  assert.ok(await evaluate('document.querySelector("#sendRes").getBoundingClientRect().bottom <= innerHeight'), 'оценка на экране');
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  const w = await db.get('SELECT id, grade FROM work_submissions WHERE student_id = ?', [st.id]);
  assert.ok(w, 'работа на сервере');
  await evaluate('localStorage.clear()');
  await open('/teacher/students/' + st.id);
  assert.ok(await waitFor(`document.querySelector('a[href="/teacher/work/${w.id}"]')`), 'оценка в карточке ведёт к работе');
  await open('/teacher/work/' + w.id);
  assert.ok(await waitFor('/Сейчас оценка \\d от автопроверки/.test(document.querySelector(".wk-form")?.innerText || "")'), 'видно, что исправляем');
  await evaluate('document.querySelector(".wk-form input[value=\'4\']").checked = true; document.querySelector(".wk-form").requestSubmit()');
  assert.ok(await waitFor('/Сейчас оценка 4, поставил/.test(document.querySelector(".wk-form")?.innerText || "")'), 'оценка исправлена, страница та же');
  await db.run('DELETE FROM work_submissions WHERE student_id = ?', [st.id]);
  // итоговый тест
  const exam = await import('../../server/services/exam.js');
  const g2 = await call('POST', '/api/teacher/groups', { title: 'Продлённый тест', position: 'ts/01', students: 'Продлёва Айдана' });
  const s = await call('POST', '/api/teacher/sessions', { block: 'js', groupId: g2.id });
  await (await import('../../server/services/groups.js')).bindDevice(g2.students[0].id, g2.id, 'ui-ext');
  const a = await exam.join({ code: s.code, device: 'ui-ext' }); await exam.startAttempt(a.token);
  const at = await db.get('SELECT id FROM exam_attempts WHERE token = ?', [a.token]);
  await db.run('UPDATE exam_attempts SET deadline_at = ? WHERE id = ?', [Date.now() + 6000, at.id]);
  await open('/exam/', { teacher: false });
  await evaluate(`localStorage.setItem("mlp_token", ${JSON.stringify(a.token)})`);
  await open('/exam/test', { teacher: false });
  assert.ok(await waitFor('document.querySelector("#timer")'));
  await exam.teacherAction(at.id, 'extend', { minutes: 10 }); // страница о продлении ещё не знает
  assert.ok(await waitFor('/(^|:)(0?9|10):[0-9]{2}$/.test(document.querySelector("#timer")?.textContent.trim() || "")', 12000), 'время вышло на экране, но тест идёт дальше');
  assert.equal((await db.get('SELECT status FROM exam_attempts WHERE id = ?', [at.id])).status, 'in_progress');
  await evaluate('localStorage.clear()');
  assert.deepEqual(errors(), []);
});

// 02.01, третья волна: на заморозке практика звала «Сдать работу», а сервер отвечал отказом
ui('практика на заморозке: проверить можно, вместо «Сдать работу» причина', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb();
  const g = await call('POST', '/api/teacher/groups', { title: 'Практика на заморозке', position: 'js/16', students: 'Снегова Асель' }), st = g.students[0];
  const { token } = await call('POST', `/api/teacher/students/${st.id}/report-link`, {});
  await db.run("UPDATE students SET archived = 1, left_reason = 'freeze' WHERE id = ?", [st.id]);
  await open('/practice/?l=js/16&p=joint&me=1', { teacher: false });
  await evaluate(`localStorage.clear(); localStorage.setItem("mlp_me", ${JSON.stringify(token)})`);
  await open('/practice/?l=js/16&p=joint&me=1', { teacher: false });
  assert.ok(await waitFor('/Обучение заморожено: сдавать не нужно/.test(document.querySelector("#sendRes").innerText)'), 'причина под кнопкой');
  const gone = () => evaluate('document.querySelector("#send").getBoundingClientRect().width');
  assert.equal(await gone(), 0);
  await tap('#check');
  assert.ok(await waitFor('/из \\d+ шагов сделано/.test(document.querySelector("#res").innerText)', 10000), 'проверка работает');
  await evaluate("(() => { const e = document.querySelector('#editor'); e.value += ' '; e.dispatchEvent(new Event('input')); })()");
  assert.equal(await gone(), 0, 'и после правки кнопки нет');
  await evaluate('localStorage.clear()');
  assert.deepEqual(errors(), []);
});

// 27.12 (проход учеником с телефона на слабом интернете): ответы, данные без связи, не стираются; практика с циклом без конца
// открывается снова; неподходящее имя файла объяснено; черновик практики остаётся после смены пароля
ui('ученик без связи: ответы итогового остаются на телефоне, практика открывается после зависания', async () => {
  const { getDb } = await import('../../server/db.js'), db = await getDb();
  const exam = await import('../../server/services/exam.js'), groups = await import('../../server/services/groups.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'Без связи', position: 'ts/01', students: 'Обрывов Тимур' });
  const s = await call('POST', '/api/teacher/sessions', { block: 'js', groupId: g.id });
  await groups.bindDevice(g.students[0].id, g.id, 'ui-off');
  const a = await exam.join({ code: s.code, device: 'ui-off' }), st = await exam.startAttempt(a.token);
  const at = await db.get('SELECT id FROM exam_attempts WHERE token = ?', [a.token]);
  await db.run('UPDATE exam_attempts SET deadline_at = ? WHERE id = ?', [Date.now() - 60_000, at.id]); // связь вернулась через минуту после срока
  await open('/exam/', { teacher: false });
  const answers = Object.fromEntries(st.items.slice(0, 5).map((q) => [q.id, 'x']));
  await evaluate(`localStorage.setItem("mlp_token", ${JSON.stringify(a.token)}); localStorage.setItem(${JSON.stringify('mlp_ans_' + a.token)}, ${JSON.stringify(JSON.stringify({ answers, rev: Date.now() }))})`);
  await open('/exam/test', { teacher: false });
  assert.ok(await waitFor('/не отправлено ответов: 5/.test(document.body.innerText)'), 'экран говорит правду');
  assert.ok(await evaluate(`!!localStorage.getItem(${JSON.stringify('mlp_ans_' + a.token)})`), 'копия ответов на месте');
  // исправлен уже отправленный ответ: число ответов то же, но правка не дошла
  await db.run('UPDATE exam_attempts SET answers = ?, answers_rev = 5 WHERE id = ?', [JSON.stringify(answers), at.id]);
  await open('/exam/test', { teacher: false });
  assert.ok(await waitFor('/не отправлены последние исправления/.test(document.body.innerText)'), 'исправление без связи тоже замечено');
  // продлили время: ответы ушли сами. Ответ сервера потерялся, учитель нажал ещё раз: 10 минут, а не 20
  const from = Number((await db.get('SELECT deadline_at FROM exam_attempts WHERE id = ?', [at.id])).deadline_at);
  await exam.teacherAction(at.id, 'extend', { minutes: 10, from });
  const once = Number((await db.get('SELECT deadline_at FROM exam_attempts WHERE id = ?', [at.id])).deadline_at);
  await exam.teacherAction(at.id, 'extend', { minutes: 10, from });
  assert.equal(Number((await db.get('SELECT deadline_at FROM exam_attempts WHERE id = ?', [at.id])).deadline_at), once, 'повтор не прибавляет');
  await open('/exam/test', { teacher: false });
  assert.ok(await waitFor('document.querySelector("#timer")'), 'тест снова идёт');
  let rev = 5; for (let i = 0; i < 20 && rev <= 5; i++) { await new Promise((r) => setTimeout(r, 300)); rev = Number((await db.get('SELECT answers_rev FROM exam_attempts WHERE id = ?', [at.id])).answers_rev); }
  assert.ok(rev > 5, 'после продления страница отправила свои ответы');

  await evaluate('localStorage.clear()');
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  assert.ok(await waitFor('document.querySelector("#editor").value.length > 0 && !localStorage.getItem("ml-practice:anon:js/16:joint:run")'), 'страница запустилась, пометка снята');
  await evaluate('localStorage.setItem("ml-practice:anon:js/16:joint", JSON.stringify({ files: { "script.js": "while (true) {}" }, at: 1 }))');
  await open('/me/', { teacher: false }); // пометка остаётся, только если страница умерла: ставим её с другой страницы
  await evaluate('localStorage.setItem("ml-practice:anon:js/16:joint:run", "1")');
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  assert.ok(await waitFor('/цикл без конца/.test(document.querySelector("#console").innerText)'), 'задание открылось, код не запущен');
  assert.equal(await evaluate('document.querySelector("#editor").value'), 'while (true) {}', 'код на месте');
  await evaluate('window.prompt = () => "обо мне.html"; document.querySelector("[data-add]").click()');
  assert.match(await evaluate('document.querySelector("#res").innerText'), /латинские буквы/, 'сказано, чем плохо имя');

  // свой пароль вместо 0000: ключ кабинета новый, черновик тот же
  await evaluate('localStorage.clear(); localStorage.setItem("mlp_me", "KEYONEKEYONEKEYONE"); localStorage.setItem("mlp_who", "0123456789abcdef"); localStorage.setItem("ml-practice:0123456789abcdef:js/16:joint", JSON.stringify({ files: { "script.js": "// моё" }, at: 1 })); localStorage.setItem("mlp_me", "KEYTWOKEYTWOKEYTWO")');
  await open('/practice/?l=js/16&p=joint', { teacher: false });
  assert.ok(await waitFor('document.querySelector("#editor").value === "// моё"'), 'черновик найден');
  await evaluate('localStorage.clear()');
  assert.deepEqual(errors(), []);
});

// 01.12 (Кирилл: «водяной знак… разработано microstudio… конечно не навязчиво», согласовано с компанией): тихая подпись
// на экране входа ученика и внизу бокового меню кабинета; ведёт в Instagram студии; на узком экране ничего не вылезает
ui('подпись разработчика: вход ученика на узком экране и боковое меню кабинета учителя', async () => {
  const URL = 'https://www.instagram.com/microstudio_official/';
  const seen = (sel) => `(() => { const a = document.querySelector('${sel}'); if (!a) return ''; const r = a.getBoundingClientRect(); return JSON.stringify({ href: a.href, text: a.textContent.trim(), target: a.target, rel: a.rel, shown: r.width > 0 && r.height > 0 && getComputedStyle(a).visibility === 'visible', right: Math.round(r.right), bottom: Math.round(r.bottom), icon: Math.round(a.querySelector('svg')?.getBoundingClientRect().width || 0), font: parseFloat(getComputedStyle(a).fontSize) }); })()`;
  const check = (a, where) => { assert.equal(a.href, URL, where + ': адрес'); assert.equal(a.text, 'Разработано MicroStudio', where + ': текст'); assert.equal(a.target, '_blank', where + ': в новой вкладке'); assert.match(a.rel, /noopener/, where); assert.ok(a.shown, where + ': видна'); assert.ok(a.icon >= 10 && a.icon <= a.font + 2, where + ': значок Instagram есть и не крупнее текста (' + a.icon + ' при шрифте ' + a.font + ')'); };
  const g = await call('POST', '/api/teacher/groups', { title: 'UI подпись', students: 'Подписев Тимур', position: 'js/14' });
  await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  let kept = null;
  try {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 370, height: 800, deviceScaleFactor: 2, mobile: true }); // окно просмотра Кирилла: 370
    await open('/me/', { teacher: false });
    kept = await evaluate("JSON.stringify([localStorage.getItem('mlp_me'), localStorage.getItem('mlp_device')])");
    await evaluate("localStorage.removeItem('mlp_me'); localStorage.removeItem('mlp_device')");
    await open('/me/', { teacher: false });
    assert.ok(await waitFor("document.querySelector('.en-by a.credit') && document.querySelector('#enForm [name=login]')"), 'экран входа с подписью');
    const a = JSON.parse(await evaluate(seen('.en-by a.credit')));
    check(a, 'вход ученика');
    assert.ok(a.right <= 370, 'подпись не шире экрана');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'страница не шире экрана');
    assert.ok(await evaluate("document.querySelector('.en-by').getBoundingClientRect().top >= document.getElementById('enBox').getBoundingClientRect().bottom"), 'подпись ниже формы входа, поверх неё не ложится');
    // кабинет ученика: на главной подписи нет (одна сцена, ничего лишнего), она в «Профиле»
    const link = await call('POST', `/api/teacher/students/${g.students[0].id}/report-link`, {}); // вход по почте проверяет свой тест; здесь — личная ссылка
    await open(link.path, { teacher: false });
    assert.ok(await waitFor("/Подписев/.test(document.title) && !!document.querySelector('.me-in')"), 'ученик вошёл в кабинет');
    assert.equal(await evaluate("document.querySelectorAll('a.credit').length"), 0, 'на главной кабинета подписи нет');
    await evaluate("location.hash = '#/profile'");
    assert.ok(await waitFor("document.querySelector('.me-by a.credit') && document.querySelector('#meOutSlot #meOut')"), 'в «Профиле» подпись есть');
    check(JSON.parse(await evaluate(seen('.me-by a.credit'))), 'профиль ученика');
    assert.ok(await evaluate("document.querySelector('.me-by').getBoundingClientRect().top >= document.querySelector('#meOutSlot').getBoundingClientRect().bottom"), 'подпись ниже «Выйти на этом устройстве»');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'профиль не шире экрана');
  } finally {
    if (kept) await evaluate(`(() => { const [me, dev] = ${kept}; for (const [k, v] of [['mlp_me', me], ['mlp_device', dev]]) { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } })()`);
    await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });
  }
  await open('/teacher/');
  assert.ok(await waitFor("document.querySelector('.shell .shell-by a.credit')"), 'кабинет: подпись в боковом меню');
  const b = JSON.parse(await evaluate(seen('.shell .shell-by a.credit')));
  check(b, 'кабинет учителя');
  assert.ok(b.bottom <= 900, 'подпись внизу бокового меню, в пределах экрана');
  assert.ok(await evaluate("document.querySelector('.shell-by').getBoundingClientRect().top >= document.querySelector('.shell nav').getBoundingClientRect().bottom"), 'подпись ниже пунктов меню');
  assert.deepEqual(errors(), [], 'ошибок на странице нет');
});

// 01.12 (Кирилл: «А на презентациях?» — «В меню»): подпись разработчика в меню презентации последней строкой. На слайде её нет.
// На широком экране она стояла в нижней полосе и пропала 15.11 вместе с ней («чистый слайд»); на телефоне осталась под слайдом
ui('презентация: подпись разработчика в меню последней строкой, на слайде её нет; на телефоне под слайдом', async () => {
  const URL = 'https://www.instagram.com/microstudio_official/';
  const seen = (sel) => `(() => { const a = document.querySelector('${sel}'); if (!a) return ''; const r = a.getBoundingClientRect(); const s = a.querySelector('svg'); return JSON.stringify({ href: a.href, text: a.textContent.trim(), target: a.target, shown: r.width > 0 && r.height > 0, bottom: Math.round(r.bottom), icon: Math.round(s ? s.getBoundingClientRect().width : 0), font: parseFloat(getComputedStyle(a).fontSize) }); })()`;
  const check = (a, where) => { assert.equal(a.href, URL, where + ': адрес'); assert.equal(a.text, 'Разработано MicroStudio', where + ': текст'); assert.equal(a.target, '_blank', where); assert.ok(a.shown, where + ': видна'); assert.ok(a.icon >= 10 && a.icon <= a.font + 2, where + ': значок Instagram не крупнее текста (' + a.icon + ' при шрифте ' + a.font + ')'); };
  await open('/js/21/');
  assert.ok(await waitFor('document.querySelector("#menuBtn") && document.querySelector(".slide.active")'), 'урок открыт');
  assert.equal(await evaluate("document.querySelectorAll('.stage .ms-credit').length"), 0, 'на слайде подписи нет');
  await evaluate('document.getElementById("menuBtn").click()');
  assert.ok(await waitFor('!document.getElementById("menuOverlay").hidden'), 'меню открыто');
  const m = JSON.parse(await evaluate(seen('#menuOverlay .menu-panel a.mn-credit')));
  check(m, 'меню презентации');
  assert.ok(await evaluate("document.querySelector('.menu-panel').lastElementChild.classList.contains('mn-credit')"), 'последней строкой меню');
  // у учителя меню длиннее экрана: подпись закреплена у нижнего края панели и видна без прокрутки и на невысоком окне ноутбука
  for (const [w, h] of [[1280, 900], [1000, 560]]) {
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false });
    await sleep(200);
    const box = JSON.parse(await evaluate("(() => { const p = document.querySelector('.menu-panel'); p.scrollTop = 0; const a = p.querySelector('a.mn-credit').getBoundingClientRect(), r = p.getBoundingClientRect(); return JSON.stringify({ top: Math.round(a.top), bottom: Math.round(a.bottom), panelBottom: Math.round(r.bottom), h: innerHeight, scrolls: p.scrollHeight > p.clientHeight }); })()"));
    assert.ok(box.bottom <= box.panelBottom + 1 && box.bottom <= box.h, `окно ${w}×${h}: подпись видна без прокрутки меню (низ ${box.bottom}, панель до ${box.panelBottom})`);
    assert.equal(await evaluate("getComputedStyle(document.querySelector('.menu-panel a.mn-credit')).opacity"), '1', 'подпись непрозрачная: пункты меню под ней не просвечивают');
    const end = JSON.parse(await evaluate("(() => { const p = document.querySelector('.menu-panel'); p.scrollTop = p.scrollHeight; const a = p.querySelector('a.mn-credit').getBoundingClientRect(), f = p.querySelector('.mn-foot').getBoundingClientRect(); return JSON.stringify({ creditTop: Math.round(a.top), footBottom: Math.round(f.bottom) }); })()"));
    assert.ok(end.creditTop >= end.footBottom - 1, `окно ${w}×${h}: в конце меню подпись под подсказками клавиш, а не поверх них`);
  }
  await cdp('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  try {
    await open('/js/21/');
    await cdp('Page.reload');
    await sleep(600);
    assert.ok(await waitFor('document.body.classList.contains("m-flow") && document.querySelector(".m-credit a.ms-credit")'), 'телефонный вид');
    check(JSON.parse(await evaluate(seen('.m-credit a.ms-credit'))), 'телефон, под слайдом');
    assert.ok(await evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'), 'страница не шире экрана');
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 22.12, проход глазами ученика: на телефоне (375) на слайде «Что мы прошли» ряд кнопок «Тест урока · Делать в браузере ·
// Домашнее задание · Проверить работу · ТЗ домашки» шёл одной строкой по центру и вылезал за экран с обеих сторон:
// «Тест урока» обрезан слева, туда не прокрутить и не нажать
test('телефон: на итоговом слайде урока все кнопки ряда на экране, теста в презентации нет', { skip: !CHROME && 'нет Chrome' }, async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  try {
    await open('/html/05/'); // вид тот же, что у ученика по ссылке «сам» из кабинета
    await cdp('Page.reload');
    await sleep(600);
    assert.ok(await waitFor('document.body.classList.contains("m-flow") && document.querySelector(".slide.active")'), 'телефонный вид');
    for (let i = 0; i < 40 && !(await evaluate('!!document.querySelector(".slide.active .fin-bar .buttons")')); i++) {
      await cdp('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await cdp('Input.dispatchKeyEvent', { type: 'keyUp', key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 });
      await sleep(120);
    }
    assert.ok(await waitFor('document.querySelector(".slide.active .fin-bar .buttons")'), 'итоговый слайд с кнопками');
    await sleep(400);
    const out = JSON.parse(await evaluate(`JSON.stringify([...document.querySelectorAll('.slide.active .fin-bar .buttons > *')].map((e) => { const r = e.getBoundingClientRect(); return { t: e.textContent.trim(), l: Math.round(r.left), r: Math.round(r.right) }; }).filter((b) => b.l < 0 || b.r > innerWidth))`));
    assert.deepEqual(out, [], 'кнопки за краем экрана: ' + JSON.stringify(out));
    // 27.12: тест урока только в кабинете, перед домашним заданием
    assert.deepEqual(await evaluate('[...document.querySelectorAll(".fin-bar .buttons > *")].map((e) => e.textContent.trim()).filter((x) => /тест/i.test(x))'), []);
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 24.12: на телефоне круглая кнопка темы (#themeFloat) стоит поверх слайда; длинный заголовок «без кода» TypeScript #1 и строки
// вверху других слайдов уходили под неё (журнал 2026-12-23-uroki-ponyatno.md)
test('телефон: заголовок и строки вверху слайда не заходят под кнопку темы', { skip: !CHROME && 'нет Chrome' }, async () => {
  await cdp('Emulation.setDeviceMetricsOverride', { width: 375, height: 812, deviceScaleFactor: 2, mobile: true });
  try {
    await open('/ts/01/');
    await cdp('Page.reload');
    await sleep(600);
    assert.ok(await waitFor('document.body.classList.contains("m-flow") && document.querySelector(".slide.active")'), 'телефонный вид');
    const n = lessonSlides('ts/01').length, bad = [];
    for (let i = 1; i <= n; i++) {
      await evaluate(`scrollTo(0, 0); location.hash = '#${i}'`);
      await waitFor(`document.querySelector('.slide.active') && location.hash === '#${i}'`);
      await sleep(150);
      const hit = await evaluate(`(() => { const f = document.getElementById('themeFloat').getBoundingClientRect();
        const t = [...document.querySelectorAll('.slide.active :is(h1, h2, p, .tag, .overline span)')].find((e) => { if (!e.offsetWidth) return false;
          const g = document.createRange(); g.selectNodeContents(e);
          return [...g.getClientRects()].some((r) => r.width && r.right > f.left && r.left < f.right && r.bottom > f.top && r.top < f.bottom); });
        return t ? t.textContent.trim().slice(0, 50) : ''; })()`);
      if (hit) bad.push(i + ': ' + hit);
    }
    assert.ok(n > 10 && !bad.length, 'под кнопкой темы: ' + bad.join(' · '));
  } finally { await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false }); }
});

// 25.12 (Кирилл по снимку списка групп: «надо фокус убрать и сделать кастомным выпадающие данные везде»; docs/UX.md §5и4):
// на месте <select class="input"> кнопка и свой список (web/app/select.js); сам select скрыт, но значение и change у него,
// как раньше. Фокус поля — тонкая рамка без кольца. Проверка на образце набора /ui/: там же светлая и тёмная тема
ui('свой выпадающий список: мышь, клавиатура, значение у формы, фокус без кольца', async () => {
  const key = async (k, code = k) => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: k, code, windowsVirtualKeyCode: { ArrowDown: 40, Enter: 13, Escape: 27 }[k] || 0 }); };
  await open('/ui/', { teacher: false });
  assert.ok(await waitFor('document.querySelectorAll(".sel-btn").length === 2 && document.querySelectorAll("select.sel-native").length === 2'), 'оба списка образца подменены');
  assert.equal(await evaluate('getComputedStyle(document.querySelector("select.sel-native")).display'), 'none', 'системный список скрыт');
  await evaluate('window._ch = 0; document.querySelector("select.sel-native").addEventListener("change", () => window._ch++)');
  // мышью: раскрыть, выбрать третий вариант
  await tap('.sel-btn');
  assert.ok(await waitFor('document.querySelectorAll(".sel-list [role=option]").length === 5'), 'список раскрыт, все варианты');
  assert.equal(await evaluate('document.querySelector(".sel-btn").getAttribute("aria-expanded")'), 'true');
  assert.equal(await evaluate('document.querySelector(".sel-list [aria-selected=true]").textContent'), 'Fullstack-15', 'выбранный отмечен');
  await tap('.sel-list [data-i="2"]');
  assert.ok(await waitFor('!document.querySelector(".sel-list")'), 'после выбора список закрыт');
  assert.deepEqual(JSON.parse(await evaluate('JSON.stringify([document.querySelector("select.sel-native").value, document.querySelector(".sel-btn").innerText, window._ch, document.activeElement === document.querySelector(".sel-btn")])')), ['Fullstack-16', 'Fullstack-16', 1, true], 'значение у формы, подпись, одно событие change, фокус на кнопке');
  // фокус: только рамка цвета компании, без обводки и кольца
  assert.deepEqual(JSON.parse(await evaluate('(() => { const c = getComputedStyle(document.querySelector(".sel-btn")); return JSON.stringify([c.outlineStyle, c.boxShadow]); })()')), ['none', 'none'], 'фокус без толстой рамки');
  // клавиатурой: стрелка открывает, недоступный вариант пропускается, Enter выбирает
  await key('ArrowDown');
  assert.ok(await waitFor('!!document.querySelector(".sel-list")'), 'стрелка вниз раскрывает');
  await key('ArrowDown'); await key('ArrowDown'); await key('Enter');
  assert.ok(await waitFor('document.querySelector("select.sel-native").value === "Fullstack-17"'), 'недоступный «в архиве» пропущен');
  // Esc закрывает только список
  await key('ArrowDown'); await key('Escape');
  assert.ok(await waitFor('!document.querySelector(".sel-list")'), 'Esc закрывает список');
  // значение из кода страницы видно на кнопке
  await evaluate('document.querySelector("select.sel-native").value = "Fullstack-14"');
  assert.equal(await evaluate('document.querySelector(".sel-btn").innerText'), 'Fullstack-14');
  assert.deepEqual(errors(), []);
});

// 27.12: любая чужая страница могла открыть урок у преподавателя и прислать «строку консоли» со своим HTML — он выполнялся с его входом
ui('слайд с живой страницей: сообщение с чужого адреса в консоль слайда не попадает, своё попадает', async () => {
  await open('/ts/06/#' + slideNo('ts/06', (s) => s.type === 'play'));
  assert.ok(await waitFor("document.querySelector('#playConsole')"), 'слайд с консолью');
  await evaluate(`(() => { const f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts');
    f.srcdoc = '<script>parent.postMessage({ __ml: 1, text: "CHUZHOE", kind: "x\\\\"><img src=x onerror=window.HACK=1>" }, "*")<' + '/script>'; document.body.append(f); })()`);
  await evaluate(`(() => { const s = document.createElement('iframe'); s.srcdoc = '<script>parent.postMessage({ __ml: 1, text: "SVOE", kind: "string" }, "*")<' + '/script>'; document.body.append(s); })()`);
  assert.ok(await waitFor("document.querySelector('#playConsole').textContent.includes('SVOE')"), 'свой код пишет в консоль');
  await sleep(700);
  assert.equal(await evaluate('window.HACK === 1'), false, 'чужой HTML выполнился');
  assert.equal(await evaluate("document.querySelector('#playConsole').textContent.includes('CHUZHOE')"), false);
});

// 27.12: QR на весь экран закрывал слайд, а стрелка листала его под QR, и у учеников тоже
ui('открыт QR: стрелка не листает слайд под ним, закрыли — листает', async () => {
  await open(`/js/14/?live=${seed.code}`);
  assert.ok(await waitFor("getComputedStyle(document.getElementById('qrBtn')).display !== 'none'"), 'кнопка QR');
  const n = () => evaluate("document.getElementById('slideCounter').textContent");
  const press = async () => { for (const type of ['keyDown', 'keyUp']) await cdp('Input.dispatchKeyEvent', { type, key: 'ArrowRight', code: 'ArrowRight', windowsVirtualKeyCode: 39 }); await sleep(400); };
  await sleep(1500); // урок встаёт на слайд с сервера
  const was = await n();
  await evaluate("document.getElementById('qrBtn').click()");
  assert.ok(await waitFor("document.querySelector('.mlqr')"), 'QR открыт');
  await press();
  assert.equal(await n(), was, 'под QR слайд на месте');
  await evaluate("document.querySelector('.mlqr .x').click()");
  await press();
  assert.notEqual(await n(), was, 'QR закрыт: стрелка листает');
});

// ───────── 27.12, проверка перед уроками: разминка, голосование, вторая отметка
// группа, у которой по JS #14 были ошибки: у следующего урока есть разминка по ошибкам
async function warmGroup(title) {
  const { loadBank } = await import('../../engine/lessons.js');
  const { getDb } = await import('../../server/db.js');
  const g = await call('POST', '/api/teacher/groups', { title, students: 'Асанова Алина\nБеков Тимур', position: 'js/15' });
  const at = Date.now() - 3 * 864e5, result = JSON.stringify({ items: loadBank().byId['js/14'].questions.map((q) => ({ id: q.id, correct: false })) });
  for (const s of g.students) await (await getDb()).run("INSERT INTO quiz_attempts (id, lesson_id, token, full_name, name_key, status, created_at, finished_at, layout, answers, result, student_id) VALUES (?, 'js/14', ?, 'x', 'x', 'done', ?, ?, '{}', '{}', ?, ?)", ['wg' + s.id, 'twg' + s.id, at, at, result, s.id]);
  const room = await call('POST', '/api/live/create', { lesson: 'js/15', group: g.id });
  return { g, code: room.code };
}
ui('разминка: вопрос убрали, когда презентация уже открыта, — после «Начать урок» у учителя те же слайды, что у учеников', async () => {
  const { g, code } = await warmGroup('UI разминка');
  await open(`/js/15/?live=${code}`);
  assert.ok(await waitFor("typeof L === 'object' && L.warmupKey && document.querySelector('#liveReadyGo')"), 'презентация с разминкой открыта, урок не начат');
  const before = await evaluate('slides.length');
  await evaluate('for (let i = 1; i < 6; i++) go(i); go(0);'); // учитель пролистал урок заранее
  const w = await call('GET', `/api/teacher/lessons/js/15/warmup?group=${g.id}`);
  await call('POST', '/api/teacher/lessons/js/15/warmup', { group: g.id, action: 'remove', qid: w.picks[0].lesson + ':' + w.picks[0].qid });
  await evaluate("document.querySelector('#liveReadyGo').click()");
  assert.ok(await waitFor(`liveMode === 'live' && liveRoom === '${code}' && slides.length === ${before - 1}`), 'у учителя слайдов столько же, сколько у учеников');
  await sleep(1500);
  const st = (await call('GET', `/api/live/${code}`)).state;
  assert.equal(st.wk, await evaluate("L.warmupKey || ''"));
  // порядок вариантов из прежнего набора не достался другим вопросам
  assert.equal(await evaluate("slides.every((s) => s.type !== 'quiz' || !QUIZ_ORDER.has(s) || QUIZ_ORDER.get(s).length === s.choices.length)"), true);
  await open(`/js/15/?live=${code}`, { teacher: false });
  assert.equal(await evaluate('slides.length'), before - 1, 'у ученика тот же урок');
  assert.deepEqual(errors(), []);
});
ui('страница урока: «другой вопрос» закончились — разминка остаётся на месте, её можно убрать', async () => {
  const { g } = await warmGroup('UI разминка 2');
  await open(`/teacher/l/js/15?g=${g.id}&tab=lesson`);
  assert.ok(await waitFor("document.querySelector('#lpWarm [data-wu=replace]')"));
  await evaluate("(() => { const f = window.fetch; window.fetch = (u, o) => (/\\/warmup$/.test(String(u)) && o?.method === 'POST' ? Promise.resolve(new Response(JSON.stringify({ error: 'Другого вопроса сейчас нет: этот можно оставить или убрать' }), { status: 409, headers: { 'Content-Type': 'application/json' } })) : f(u, o)); })()");
  await evaluate("document.querySelector('#lpWarm [data-wu=replace]').click()");
  assert.ok(await waitFor("/Другого вопроса сейчас нет/.test(document.body.innerText)"), 'причина видна');
  assert.ok(await evaluate("!!document.querySelector('#lpWarm [data-wu=remove]')"), '«убрать» на месте');
});
ui('голосование: ушли со слайда и сразу вернулись — итог виден, а не вечное «Голосование идёт»', async () => {
  const { lessonPlan } = await import('../../server/services/pace.js');
  const q = lessonPlan('js/02').slides.filter((s) => s.type === 'quiz').map((s) => s.i).slice(-1)[0];
  const { g } = await js02Room();
  const g2 = await call('POST', '/api/teacher/groups', { title: 'UI возврат', students: 'Асанова Алина', position: 'js/02' });
  const { code } = await call('POST', '/api/live/create', { lesson: 'js/02', group: g2.id });
  assert.ok(g);
  await call('POST', `/api/live/${code}/go`, { state: { slide: q } });
  await open(`/js/02/?live=${code}#${q + 1}`);
  assert.ok(await waitFor("document.querySelector('[data-action=\"poll-start\"]')"));
  await tap('[data-action="poll-start"]');
  assert.ok(await waitFor("document.querySelector('.poll-card.on')"));
  await call('POST', `/api/live/${code}/beat`, { device: 'back-d', pin: g2.students[0].pin, visible: true });
  await call('POST', `/api/live/${code}/poll/answer`, { device: 'back-d', slide: q, choice: 0 });
  assert.ok(await waitFor(`(POLL.status[${q}] || {}).answered === 1`));
  // ответ сервера о закрытии идёт полсекунды, как на сайте; учитель за это время вернулся
  await evaluate("(() => { const f = window.fetch; window.fetch = (u, o) => (/poll\\/close/.test(String(u)) ? new Promise((r) => setTimeout(r, 700)).then(() => f(u, o)) : f(u, o)); })()");
  await evaluate(`go(${q + 1}); setTimeout(() => go(${q}), 200)`);
  await sleep(2500);
  assert.match(await evaluate("document.querySelector('.poll-card').className"), /done/, 'на экране учителя итог');
  assert.equal((await call('GET', `/api/live/${code}`)).state.st.poll.closed, true, 'и у учеников голосование закрыто');
  assert.deepEqual(errors(), []);
});
// вторая отметка: занятие идёт 20 минут, ученик отметился в начале, учитель нажал «Начать вторую отметку»
async function check2Room(title, students) {
  const { getDb } = await import('../../server/db.js');
  const att = await import('../../server/services/attendance.js');
  const g = await call('POST', '/api/teacher/groups', { title, ...(students ? { students } : {}), position: 'js/14' });
  const { code } = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
  const cc = () => att.classCode(code, Math.floor(Date.now() / att.QR_STEP_MS));
  const start = async () => { await (await getDb()).run('UPDATE class_meetings SET started_at = ? WHERE room_code = ?', [Date.now() - 20 * 60_000, code]); await att.startCheck2(code); };
  return { g, code, att, cc, start };
}
const again = () => evaluate("document.dispatchEvent(new Event('visibilitychange'))"); // «я здесь» сразу, не ждать 30 секунд
ui('вторая отметка: «Позже» не возвращает окно каждые 30 секунд; отметился по QR — окно закрывается само', async () => {
  const { g, code, att, cc, start } = await check2Room('UI вторая', 'Асанова Алина');
  await open(`/js/14/?live=${code}`, { teacher: false });
  await evaluate("localStorage.removeItem('mlp_device')");
  await open(`/js/14/?live=${code}`, { teacher: false });
  await bindByPin(code, g.students[0].pin);
  assert.ok(await waitFor("document.querySelector('.att-chip.on')"));
  const dev = await evaluate("localStorage.getItem('mlp_device')");
  await att.checkin(code, { cc: cc(), device: dev }, null);
  await start();
  await again();
  assert.ok(await waitFor("document.querySelector('#attLater')"), 'окно второй отметки');
  await evaluate("document.querySelector('#attLater').click()");
  await again(); await sleep(1200);
  assert.equal(await evaluate("!!document.querySelector('.att-ov')"), false, 'нажал «Позже»: следующий сигнал окно не возвращает');
  await evaluate("document.querySelector('[data-a=c2]').click()");
  assert.ok(await waitFor("document.querySelector('#attCc')"), '02.01: к коду возвращает плашка');
  // перезагрузил страницу — спросит снова; отсканировал QR камерой — окно не ждёт кода
  await cdp('Page.reload'); await sleep(600);
  assert.ok(await waitFor("document.querySelector('#attLater')"), 'после F5 спрашивает снова');
  await att.checkin(code, { cc: cc(), device: dev }, null);
  await again();
  assert.ok(await waitFor("!document.querySelector('.att-ov')"), 'отмечен по QR: окно закрылось');
  assert.deepEqual(errors(), []);
});
// 02.01 (ученики): часы телефона спешат на 4 минуты, и перерыв с таймером кончались на 4 минуты раньше; телефон боком: плашка на заголовке;
// до урока и в паузе нет «не вы?», а пропавший учитель выглядел как «Урок скоро начнётся»
ui('урок с телефона: перерыв по часам сервера, боком заголовок виден, «не вы?» всегда, учитель пропал: «Урок прервался»', async () => {
  const { getDb } = await import('../../server/db.js');
  const g = await call('POST', '/api/teacher/groups', { title: 'UI часы', students: 'Асанова Алина', position: 'js/14' });
  const { code } = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  const chip = 'document.querySelector(".att-chip")?.innerText || ""';
  const { identifier } = await cdp('Page.addScriptToEvaluateOnNewDocument', { source: 'const __now = Date.now.bind(Date); Date.now = () => __now() + 240000;' });
  try {
    await cdp('Emulation.setDeviceMetricsOverride', { width: 740, height: 360, deviceScaleFactor: 1, mobile: true });
    await open(`/js/14/?live=${code}`, { teacher: false });
    await evaluate("localStorage.removeItem('mlp_device')");
    await open(`/js/14/?live=${code}`, { teacher: false });
    await bindByPin(code, g.students[0].pin);
    assert.ok(await waitFor(`/Урок скоро начнётся[\\s\\S]*Не смогу быть[\\s\\S]*не вы\\?/.test(${chip})`), 'до урока: ' + await evaluate(chip));
    await call('POST', `/api/live/${code}/go`, { state: { seq: Date.now(), at: Date.now(), mode: 'live', slide: 4, st: {}, brk: { left: 600, run: true } } });
    assert.ok(await waitFor('!document.getElementById("breakOverlay").hidden && /^09:5/.test(document.getElementById("breakTime").textContent)', 12000), 'перерыв как у учителя: ' + await evaluate('document.getElementById("breakTime").textContent'));
    await call('PUT', `/api/live/${code}`, { state: { seq: Date.now(), at: Date.now(), mode: 'live', slide: 4, st: {}, brk: null } });
    assert.ok(await waitFor('document.getElementById("breakOverlay").hidden && document.querySelector(".att-chip.on")', 12000));
    assert.ok(await evaluate(`(() => { const c = document.querySelector('.att-chip').getBoundingClientRect(), h = document.querySelector('.slide h2').getBoundingClientRect(), d = document.querySelector('.dock').getBoundingClientRect(); return c.top >= h.bottom && c.bottom <= innerHeight && c.left >= d.right; })()`), 'плашка под слайдом и рядом с таблеткой');
    // пульт молчит 6 минут
    await (await getDb()).run('UPDATE class_meetings SET last_teacher_at = ? WHERE room_code = ?', [Date.now() - 6 * 60_000, code]);
    await evaluate("document.dispatchEvent(new Event('visibilitychange'))");
    assert.ok(await waitFor(`/Урок прервался/.test(${chip}) && !/Не смогу/.test(${chip}) && /не вы\\?/.test(${chip})`), 'учитель пропал: ' + await evaluate(chip));
    assert.deepEqual(errors(), []);
  } finally { await cdp('Page.removeScriptToEvaluateOnNewDocument', { identifier }); await wide(); }
});
ui('вторая отметка в группе без списка: код с экрана принимается', async () => {
  const { code, att, cc, start } = await check2Room('UI вторая без списка');
  await open(`/js/14/?live=${code}`, { teacher: false });
  assert.ok(await waitFor("document.querySelector('#attName')"));
  await evaluate("document.querySelector('#attName').value = 'Орозова Айпери'; document.querySelector('#attOk').click()");
  assert.ok(await waitFor("document.querySelector('.att-chip.on')"));
  await att.checkin(code, { cc: cc(), device: await evaluate("localStorage.getItem('mlp_device')"), name: 'Орозова Айпери' }, null);
  await start();
  await again();
  assert.ok(await waitFor("document.querySelector('#attCc')"), 'окно второй отметки');
  await evaluate(`document.querySelector('#attCc').value = '${cc()}'; document.querySelector('#attCcOk').click()`);
  assert.ok(await waitFor("!document.querySelector('.att-ov')"), 'код принят: ' + await evaluate("document.querySelector('#attErr')?.textContent"));
});
ui('вторая отметка раньше 10 минут: причина отказа остаётся на экране QR', async () => {
  const g = await call('POST', '/api/teacher/groups', { title: 'UI рано', students: 'Асанова Алина', position: 'js/14' });
  const { code } = await call('POST', '/api/live/create', { lesson: 'js/14', group: g.id });
  await call('POST', `/api/live/${code}/go`, { state: { slide: 0 } });
  await open(`/js/14/?live=${code}`);
  assert.ok(await waitFor("!document.getElementById('qrBtn').hidden"));
  await evaluate("document.getElementById('qrBtn').click()");
  assert.ok(await waitFor("/^\\d{4}$/.test(document.querySelector('.mlqr .cc b')?.textContent || '')"));
  await evaluate("window.__n = 0; new MutationObserver(() => { window.__n++; }).observe(document.querySelector('.mlqr .box'), { childList: true })");
  assert.ok(await waitFor('window.__n > 0', 7000)); await sleep(3000); // до следующего обновления счётчика около 2 секунд
  await evaluate("document.querySelector('.mlqr .two').click()");
  assert.ok(await waitFor("/не раньше чем через 10 минут/.test(document.querySelector('.mlqr .err').textContent)"));
  await sleep(3000);
  assert.match(await evaluate("document.querySelector('.mlqr .err').textContent"), /не раньше чем через 10 минут/, 'через 3 секунды причина ещё видна');
});
