// Запуск кода ученика (JS / TS) в отдельном процессе — см. child.js.
// Синхронно: проверка встроена в общий подсчёт баллов. Одинаковый код одного задания проверяется один раз (кэш).
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as nodeModule from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const PRELUDE = fs.readFileSync(path.join(HERE, 'prelude.js'), 'utf8');
const CHILD = fs.readFileSync(path.join(HERE, 'child.js'), 'utf8');
const PERMISSION = ['--permission', '--experimental-permission'].find((f) => process.allowedNodeEnvironmentFlags.has(f));
const FLAGS = [...(PERMISSION ? [PERMISSION] : []), '--max-old-space-size=64', '--stack-size=900', '--no-warnings'];

const cache = new Map();
const CACHE_MAX = 400;

// TypeScript → JavaScript: Node убирает типы (проверки типов нет — её заменяют критерии задания)
export function toJs(code, lang) {
  if (lang !== 'ts') return { js: code };
  if (!nodeModule.stripTypeScriptTypes) return { js: '', error: 'TypeScript на сервере недоступен (нужен Node 22.13+).' };
  try { return { js: nodeModule.stripTypeScriptTypes(code) }; } catch (e) { return { js: '', error: 'TypeScript: ' + String(e.message || e).split('\n')[0] }; }
}

// job: { code, lang, page?, fetch?, checks: [{ id, expr }], key?, snapshot? } → { r: {id: bool}, err, logs, error, html? }
export function runSandbox(job) {
  const key = crypto.createHash('sha1').update(JSON.stringify([job.key, job.lang, job.code, !!job.snapshot])).digest('hex');
  if (cache.has(key)) return cache.get(key);
  const { js, error: tsError } = toJs(job.code, job.lang);
  let out;
  if (tsError) out = { r: {}, err: {}, logs: [], error: tsError };
  else {
    const res = spawnSync(process.execPath, [...FLAGS, '-e', CHILD], {
      input: JSON.stringify({ prelude: PRELUDE, page: job.page ?? null, fetch: job.fetch ?? null, code: js, checks: job.checks, timeout: 1000, snapshot: !!job.snapshot }),
      env: {}, encoding: 'utf8', timeout: 6000, maxBuffer: 1 << 20, windowsHide: true,
    });
    try { out = JSON.parse(res.stdout); } catch {
      out = { r: {}, err: {}, logs: [], error: res.error?.code === 'ETIMEDOUT' ? 'Код выполнялся слишком долго (возможно, бесконечный цикл).' : 'Код не удалось выполнить: слишком долго или слишком много памяти.' };
    }
  }
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value);
  cache.set(key, out);
  return out;
}
