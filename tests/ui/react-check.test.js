// Живая проверка практики React в настоящем Chrome (web/app/react-check.js). Те же случаи, что у песочницы сервера (tests/react-cases.js):
// обе проверки обязаны решать одинаково. Плюс защита страницы и живая работа ученика. Без сервера платформы и базы.
// Один урок: REACT_ONLY=react/05 node --test tests/ui/react-check.test.js
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { prepare } from '../../server/services/react-check.js';
import { cases, solution, states, swap } from '../react-cases.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CHROME = [process.env.CHROME_PATH, '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/google-chrome-stable', '/usr/bin/chromium', '/usr/bin/chromium-browser']
  .find((p) => p && fs.existsSync(p));
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'mlp-react-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let server, chrome, ws, seq = 0;
const waiters = new Map();
const cdp = (method, params = {}) => new Promise((resolve, reject) => {
  const id = ++seq;
  waiters.set(id, (m) => (m.error ? reject(new Error(method + ': ' + m.error.message)) : resolve(m.result)));
  ws.send(JSON.stringify({ id, method, params }));
});
const evaluate = async (expression) => {
  const r = await cdp('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
  if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description || r.exceptionDetails.text);
  return r.result.value;
};

before(async () => {
  if (!CHROME) return;
  // страница и файлы платформы как на сайте: /app/…
  server = http.createServer((req, res) => {
    const f = path.join(ROOT, 'web', path.normalize(req.url.split('?')[0]));
    if (req.url === '/') return res.setHeader('Content-Type', 'text/html; charset=utf-8').end('<!doctype html><title>проверка</title><div id="live" style="width:600px;height:400px"></div>');
    if (!f.startsWith(path.join(ROOT, 'web', 'app')) || !fs.existsSync(f)) return res.writeHead(404).end();
    res.setHeader('Content-Type', 'text/javascript; charset=utf-8').end(fs.readFileSync(f));
  }).listen(0);
  await new Promise((ok) => server.once('listening', ok));
  const port = 9900 + Math.floor(Math.random() * 90);
  chrome = spawn(CHROME, ['--headless=new', '--disable-gpu', '--no-sandbox', `--remote-debugging-port=${port}`, `--user-data-dir=${path.join(TMP, 'chrome')}`, 'about:blank'], { stdio: 'ignore' });
  let page;
  for (let i = 0; i < 300 && !page; i++) {
    try { page = await (await fetch(`http://127.0.0.1:${port}/json/new?about:blank`, { method: 'PUT' })).json(); } catch { await sleep(200); }
  }
  assert.ok(page && page.webSocketDebuggerUrl, 'Chrome не ответил на порту отладки за минуту');
  ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener('open', r, { once: true }));
  ws.addEventListener('message', (e) => { const m = JSON.parse(e.data); if (m.id && waiters.has(m.id)) { waiters.get(m.id)(m); waiters.delete(m.id); } });
  await cdp('Page.enable'); await cdp('Runtime.enable');
  await cdp('Page.navigate', { url: `http://localhost:${server.address().port}/` });
  await sleep(500);
});
after(async () => {
  try { ws?.close(); } catch { /* */ }
  if (chrome && chrome.exitCode === null) await new Promise((r) => { chrome.once('exit', r); chrome.kill(); setTimeout(r, 3000); });
  server?.close();
  try { fs.rmSync(TMP, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }); } catch { /* временная папка */ }
});
const ui = (name, fn) => test(name, { skip: !CHROME && 'нет Chrome (CHROME_PATH)', timeout: 90_000 }, fn);

async function run(id, part, files, { mount = false } = {}) {
  const p = await prepare(id, part, files);
  return evaluate(`import('/app/react-check.js').then((m) => { const p = ${JSON.stringify(p)}; return m.checkReact({ files: p, spec: p.spec, mount: ${mount ? "document.getElementById('live')" : 'null'} }); })`);
}

cases(ui, run);

if (!process.env.REACT_ONLY) {
  ui('бесконечный цикл останавливается, страница жива; ошибка одного шага не роняет остальные', async () => {
    const f = solution('react/03', 'homework');
    const t0 = Date.now();
    const loop = await run('react/03', 'homework', swap(f, 'src/App.tsx', 'const total', 'while (qty > 0) { PRICE; }\n  const total'));
    assert.ok(Date.now() - t0 < 25_000);
    assert.deepEqual(states(loop, 'ok'), []);
    assert.match(loop.notes.join(' '), /Бесконечный цикл/);
    // цепочка промисов без конца не отпускает браузер так же, как цикл
    const chain = await run('react/03', 'homework', swap(f, 'src/App.tsx', 'setColor(color === "синяя" ? "белая" : "синяя")', '(async function f() { await 1; f(); })()'));
    assert.ok(states(chain, 'bad').includes(3) && states(chain, 'ok').includes(1), JSON.stringify(chain));
    // клик роняет приложение: шаг 7 не сделан, шаги до и после проверены, шаг 9 не сделан, пока не сделан 7
    const crash = await run('react/03', 'homework', swap(f, 'src/App.tsx', 'setCart(cart.filter((l) => l.color !== "синяя"))', 'setCart(null as never)'));
    assert.deepEqual(states(crash, 'bad'), [7], JSON.stringify(crash));
    assert.deepEqual([states(crash, 'ok').length, states(crash, 'skip')], [7, [9]]);
  });

  ui('код ученика не достаёт до сайта и сети; синтаксическая ошибка — файл и строка; живая страница для саппорта', async () => {
    const f = solution('react/03', 'homework');
    await evaluate("localStorage.setItem('secret', 'x')");
    const spy = `(() => { const out: string[] = [];
      for (const [k, get] of Object.entries({ parent: () => (window.parent as any).document.title, store: () => localStorage.getItem("secret") ?? "нет", cookie: () => document.cookie })) { try { out.push(k + "=" + get()); } catch { out.push(k + "=закрыто"); } }
      const x = new XMLHttpRequest(); x.onerror = () => console.log("сеть закрыта"); x.onload = () => console.log("сеть открыта"); x.open("GET", "http://localhost:${server.address().port}/app/core.js"); x.send();
      return out.join(" "); })()`;
    const r = await run('react/03', 'homework', swap(f, 'src/App.tsx', 'Количество: {qty}', `Количество: {useState(() => ${spy})[0]} {qty}`));
    assert.match(r.first.mine.join(' '), /parent=закрыто store=нет cookie=закрыто/);
    // вывод консоли ученика виден в «mine» шага, у которого не сошёлся вывод: портим шаг 4 и зовём сеть по тому же клику
    const net = await run('react/03', 'homework', swap(f, 'src/App.tsx', 'console.log("Добавлено: "', `${spy}; console.log("-"`));
    assert.match(net.first.mine.join(' '), /сеть закрыта/);
    assert.doesNotMatch(net.first.mine.join(' '), /сеть открыта/);

    const bad = await run('react/03', 'homework', swap(f, 'src/App.tsx', '</main>', ''));
    assert.match(bad.notes[0], /^src\/App\.tsx, строка \d+: /);
    assert.equal(bad.done, 0);

    const live = await run('react/03', 'homework', f, { mount: true });
    assert.equal(live.done, live.total);
    await sleep(500);
    const at = await evaluate("(() => { const el = document.querySelector('#live iframe'); const b = el.getBoundingClientRect(); return { n: document.querySelectorAll('iframe').length, sandbox: el.getAttribute('sandbox'), events: el.style.pointerEvents, x: b.x, y: b.y }; })()");
    assert.deepEqual([at.n, at.sandbox, at.events], [1, 'allow-scripts allow-forms', '']);
  });
}
