// Проверка всех слайдов в браузере (SPEC.md, модуль 8): каждый урок × ширины 1440 / 1024 / 390 — самопроверка движка ?scan
// (все слайды и шаги, светлая и тёмная тема: что-то вылезает за слайд или обрезано) + ошибки JavaScript на странице.
// Нужен запущенный сервер платформы и Chrome. Запуск:
//   node scripts/scan-slides.mjs http://localhost:3311 [html/13 js/16 …]   (пароль преподавателя — TEACHER_PASSWORD или «teacher»)
// Отчёт — в консоль и в scan-report.json рядом (в git не идёт).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const [base = 'http://localhost:3311', ...only] = process.argv.slice(2);
const ALL = [[1440, 900], [1024, 768], [390, 844]];
const onlyW = process.env.SCAN_WIDTHS ? process.env.SCAN_WIDTHS.split(',').map(Number) : null; // SCAN_WIDTHS=390 — только телефон
const WIDTHS = onlyW ? ALL.filter(([w]) => onlyW.includes(w)) : ALL;
const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find((p) => p && fs.existsSync(p));
if (!CHROME) { console.error('Нет Chrome (CHROME_PATH)'); process.exit(2); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const course = JSON.parse(fs.readFileSync(path.join(ROOT, 'engine', 'course.json'), 'utf8'));
const lessons = course.tracks.flatMap((t) => t.lessons.map((l) => t.id + '/' + String(l.n).padStart(2, '0'))).filter((id) => !only.length || only.includes(id));

const login = await fetch(base + '/api/teacher/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ password: process.env.TEACHER_PASSWORD || 'teacher' }) });
const cookie = (login.headers.get('set-cookie') || '').split(';')[0];
if (!cookie) { console.error('Не вошли как преподаватель'); process.exit(2); }

const PORT = 9400 + Math.floor(Math.random() * 300);
const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'ml-scan-'));
const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--remote-debugging-port=${PORT}`, `--user-data-dir=${dir}`, 'about:blank'], { stdio: 'ignore' });
let page;
for (let i = 0; i < 60 && !page; i++) { try { page = await (await fetch(`http://127.0.0.1:${PORT}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(200); } }
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((r) => ws.addEventListener('open', r, { once: true }));
let id = 0; const wait = new Map(); const errors = [];
ws.addEventListener('message', (e) => {
  const m = JSON.parse(e.data);
  if (m.id && wait.has(m.id)) { wait.get(m.id)(m); wait.delete(m.id); }
  if (m.method === 'Runtime.exceptionThrown') errors.push(m.params.exceptionDetails.exception?.description?.split('\n')[0] || m.params.exceptionDetails.text);
  if (m.method === 'Runtime.consoleAPICalled' && m.params.type === 'error') errors.push('console.error: ' + m.params.args.map((a) => a.value ?? a.description ?? '').join(' ').slice(0, 200));
});
const cdp = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
await cdp('Page.enable'); await cdp('Runtime.enable');
const [n, v] = cookie.split('=');
await cdp('Network.setCookie', { name: n, value: v, url: base });

const report = [];
let bad = 0;
for (const lesson of lessons) {
  for (const [w, h] of WIDTHS) {
    errors.length = 0;
    await cdp('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: w < 600 });
    await cdp('Page.navigate', { url: `${base}/${lesson}/?scan` });
    let res = null;
    for (let i = 0; i < 240 && !res; i++) {
      await sleep(250);
      const r = await cdp('Runtime.evaluate', { expression: 'document.body && document.body.dataset.scan || ""', returnByValue: true });
      if (r.result?.result?.value) res = JSON.parse(r.result.result.value);
    }
    const row = { lesson, width: w, problems: res ? res.problems : ['самопроверка не закончилась за 60 с'], warnings: res ? res.warnings.length : 0, errors: [...new Set(errors)] };
    report.push(row);
    const fail = row.problems.length || row.errors.length;
    if (fail) bad++;
    console.log((fail ? '✗ ' : '✓ ') + lesson + ' ' + w + (row.problems.length ? ' — ' + row.problems.length + ' проблем: ' + row.problems.slice(0, 3).join('; ') : '') + (row.errors.length ? ' — ошибки JS: ' + row.errors.slice(0, 2).join('; ') : ''));
  }
}
ws.close(); chrome.kill();
await sleep(800);
try { fs.rmSync(dir, { recursive: true, force: true }); } catch { /* Chrome ещё дописывает профиль — временная папка */ }
fs.writeFileSync(path.join(ROOT, 'scan-report.json'), JSON.stringify(report, null, 1));
console.log(`\n${report.length - bad} из ${report.length} без проблем · отчёт: scan-report.json`);
process.exit(bad ? 1 : 0);
