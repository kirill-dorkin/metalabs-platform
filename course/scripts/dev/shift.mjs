// Проверка «при нажатии ничего не двигается» в headless Chrome.
// Запуск: node scripts/dev/shift.mjs js/09 js/10 …   (нужен сервер: python3 -m http.server 3180 в course/)
// Для каждого слайда нажимает интерактивные элементы (ответы, шаги, карточки, выбор вариантов)
// и печатает блоки, которые сдвинулись или изменили размер больше чем на 2px. Пусто — значит всё стоит на месте.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const PORT = Number(process.env.PORT || 9333);
const probe = fs.readFileSync(path.join(path.dirname(new URL(import.meta.url).pathname), 'shift-probe.js'), 'utf8');
const lessons = process.argv.slice(2);
const theme = process.env.THEME || 'light';

const chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--window-size=2400,1200',
  `--remote-debugging-port=${PORT}`, '--user-data-dir=/tmp/ml-shift-profile-' + PORT, 'about:blank'], { stdio: 'ignore' });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let ws;
try {
  let targets;
  for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json(); break; } catch { await sleep(200); } }
  const page = targets.find((t) => t.type === 'page');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = new Map();
  ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id && wait.has(d.id)) { wait.get(d.id)(d); wait.delete(d.id); } };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; wait.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  await send('Page.navigate', { url: 'http://localhost:3180/' });
  await sleep(1500);
  await send('Runtime.evaluate', { expression: probe });
  let total = 0;
  for (const l of lessons) {
    const r = await send('Runtime.evaluate', { expression: `window.__shift(${JSON.stringify(l)}, 1, 40, ${JSON.stringify(theme)})`, awaitPromise: true, returnByValue: true, timeout: 600000 });
    const res = r.result?.result?.value ?? [`ошибка: ${JSON.stringify(r.result?.exceptionDetails?.exception?.description || r)}`];
    total += res.length;
    console.log(`${res.length ? '✗' : '✓'} ${l}${res.length ? '' : ' — ничего не двигается'}`);
    for (const line of res) console.log('   ' + line);
  }
  console.log(`\nвсего сдвигов: ${total}`);
} finally {
  ws?.close();
  chrome.kill();
}
