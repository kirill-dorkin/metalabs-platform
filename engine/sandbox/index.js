// Запуск кода ученика (JS / TS) в отдельном процессе — см. child.js.
// Синхронно: проверка встроена в общий подсчёт баллов. Одинаковый код одного задания проверяется один раз (кэш).
import { spawn, spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as nodeModule from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PRELUDE = fs.readFileSync(path.join(HERE, 'prelude.js'), 'utf8');
const CHILD = fs.readFileSync(path.join(HERE, 'child.js'), 'utf8');
const PERMISSION = ['--permission', '--experimental-permission'].find((f) => process.allowedNodeEnvironmentFlags.has(f));
// --disallow-code-generation-from-strings — вне контекста ученика (27.12): ошибка от import() приходит из самого Node, и через её
// constructor.constructor('…') код доставал process и fetch. eval внутри контекста ученика работает, как работал
const FLAGS = [...(PERMISSION ? [PERMISSION] : []), '--disallow-code-generation-from-strings', '--max-old-space-size=64', '--stack-size=900', '--no-warnings'];

const cache = new Map();
const CACHE_MAX = 400;

// TypeScript → JavaScript: Node убирает типы (проверки типов нет — её заменяют критерии задания)
export function toJs(code, lang) {
  if (lang !== 'ts') return { js: code };
  if (!nodeModule.stripTypeScriptTypes) return { js: '', error: 'TypeScript на сервере недоступен (нужен Node 22.13+).' };
  try { return { js: nodeModule.stripTypeScriptTypes(code) }; } catch (e) {
    // constructor(private orders: Order[]), enum: стиранием типов не обойтись, а режим transform есть не в каждом Node (на Vercel нет)
    if (e.code === 'ERR_UNSUPPORTED_TYPESCRIPT_SYNTAX') {
      const ts = nodeModule.createRequire(import.meta.url)('typescript');
      return { js: ts.transpileModule(code, { compilerOptions: { target: 'ESNext', module: 'ESNext' } }).outputText };
    }
    return { js: '', error: 'TypeScript: ' + String(e.message || e).split('\n')[0] };
  }
}

// Одна задача песочницы: ключ кэша и вход для процесса (или готовый ответ, если TypeScript не разобрался)
function prepare(job) {
  const key = crypto.createHash('sha1').update(JSON.stringify([job.key, job.lang, job.code, !!job.snapshot])).digest('hex');
  const { js, error } = toJs(job.code, job.lang);
  if (error) return { key, done: { r: {}, err: {}, logs: [], error } };
  return { key, input: JSON.stringify({ prelude: PRELUDE, page: job.page ?? null, fetch: job.fetch ?? null, code: js, checks: job.checks, timeout: 1000, snapshot: !!job.snapshot, sources: job.sources, maxLogs: job.maxLogs ?? null }) };
}

const TIMEOUT_MS = 6000;
const MAX_OUT = 1 << 20;
const timeoutResult = () => ({ r: {}, err: {}, logs: [], error: 'Код выполнялся слишком долго (возможно, бесконечный цикл).' });
// crashed — процесс не ответил (сбой сервера или код съел всю память): не ответ о коде, в кэш не кладём (27.12)
const failedResult = () => ({ crashed: true, r: {}, err: {}, logs: [], error: 'Код не удалось выполнить: слишком долго или слишком много памяти.' });
// Node останавливает себя сам, когда код занял всю отведённую память: виноват код (бесконечный цикл), а не сервер (тот убивает SIGKILL)
const ABORT = ['SIGABRT', 'SIGTRAP', 'SIGILL'];
const memoryResult = () => ({ r: {}, err: {}, logs: [], loop: true, late: true, error: 'Код занял всю память: похоже, цикл не заканчивается.' });
function parseOut(stdout, timedOut, signal) {
  if (ABORT.includes(signal)) return memoryResult();
  try { return JSON.parse(stdout); } catch { return timedOut ? timeoutResult() : failedResult(); }
}
function remember(key, out) {
  if (out.crashed) return out;
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, out);
  return out;
}

// job: { code, lang, page?, fetch?, checks: [{ id, expr }], key?, snapshot? } → { r: {id: bool}, err, logs, error, html? }
// Синхронный запуск — запасной путь (тесты, промах кэша). Сервер сначала вызывает runSandboxAsync, и оценка берёт результат из кэша.
export function runSandbox(job) {
  const p = prepare(job);
  if (cache.has(p.key)) return cache.get(p.key);
  if (p.done) return remember(p.key, p.done);
  const res = spawnSync(process.execPath, [...FLAGS, '-e', CHILD], { input: p.input, env: {}, encoding: 'utf8', timeout: TIMEOUT_MS, maxBuffer: MAX_OUT, windowsHide: true });
  return remember(p.key, parseOut(res.stdout, res.error?.code === 'ETIMEDOUT', res.signal));
}

// Не блокирует сервер: пока код одного ученика выполняется, остальные запросы обслуживаются.
// Одновременно — не больше MAX_PARALLEL процессов; одинаковые задачи не запускаются дважды.
const MAX_PARALLEL = 4;
let running = 0;
const queue = [];
const inflight = new Map();
const acquire = () => (running < MAX_PARALLEL ? (running++, Promise.resolve()) : new Promise((r) => queue.push(r)));
const release = () => { const next = queue.shift(); if (next) next(); else running--; };

function spawnChild(input, code = CHILD, flags = FLAGS) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [...flags, '-e', code], { env: {}, windowsHide: true, stdio: ['pipe', 'pipe', 'ignore'] });
    let out = '', timedOut = false, tooBig = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, TIMEOUT_MS);
    child.stdout.setEncoding('utf8');
    child.stdout.on('data', (d) => { out += d; if (out.length > MAX_OUT) { tooBig = true; child.kill('SIGKILL'); } });
    child.stdin.on('error', () => {}); // процесс мог завершиться раньше, чем прочитал вход
    child.on('error', () => { clearTimeout(timer); resolve(failedResult()); });
    child.on('close', (status, signal) => { clearTimeout(timer); resolve(tooBig ? failedResult() : parseOut(out, timedOut, signal)); });
    child.stdin.end(input);
  });
}

export async function runSandboxAsync(job) {
  const p = prepare(job);
  if (cache.has(p.key)) return cache.get(p.key);
  if (p.done) return remember(p.key, p.done);
  if (!inflight.has(p.key)) {
    inflight.set(p.key, (async () => {
      await acquire();
      try { return remember(p.key, await spawnChild(p.input)); } finally { release(); inflight.delete(p.key); }
    })());
  }
  return inflight.get(p.key);
}

// Практика React (server/services/react-check.js): страница ученика целиком — библиотеки, linkedom, сценарий с щелчками. Пределы те же
// (128 МБ: библиотеки больше; 6 секунд, пустое окружение, нет доступа к файлам): время в сценарии виртуальное, проверка занимает доли секунды.
// job: { title, body, C, scripts: [{ name, code }] } → { at, state, late, loop? }; late !== false — до конца не дошло
let reactCode = null;
export async function runReact(job) {
  reactCode ??= ['react-child.js', 'dom.js', 'page.js'].map((f) => fs.readFileSync(path.join(HERE, f), 'utf8'));
  const [child, ...page] = reactCode;
  await acquire();
  try { return await spawnChild(JSON.stringify({ ...job, page, id: crypto.randomUUID(), total: TIMEOUT_MS - 1000, task: 2500 }), child, FLAGS.map((f) => f.replace('=64', '=128'))); } finally { release(); }
}
