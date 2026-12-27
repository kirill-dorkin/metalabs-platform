// Песочница не блокирует сервер: пока выполняется код ученика, остальные запросы обслуживаются.
import test from 'node:test';
import assert from 'node:assert/strict';
import { runSandbox, runSandboxAsync } from '../../engine/sandbox/index.js';

test('песочница: асинхронный запуск даёт тот же результат, что и синхронный', async () => {
  const job = { key: 't-same', lang: 'ts', code: 'const n: number = 2 + 3; console.log(n);', checks: [{ id: 'ok', expr: 'n === 5' }] };
  const a = await runSandboxAsync(job);
  assert.equal(a.r.ok, true);
  assert.deepEqual(a.logs, ['5']);
  assert.deepEqual(runSandbox({ ...job, key: 't-same-sync' }).r, a.r);
});

test('песочница: бесконечный цикл ученика не останавливает сервер', async () => {
  let ticks = 0;
  const timer = setInterval(() => ticks++, 20);
  const t0 = Date.now();
  const out = await runSandboxAsync({ key: 't-loop', lang: 'js', code: 'while (true) {}', checks: [] });
  clearInterval(timer);
  assert.ok(out.error, 'ошибка про долгий код');
  assert.ok(ticks > (Date.now() - t0) / 20 / 3, `таймеры сервера шли во время запуска (тиков: ${ticks})`);
});

test('песочница: одинаковые задачи одновременно — один запуск, остальные ждут его', async () => {
  const job = { key: 't-dup', lang: 'js', code: 'globalThis.x = Math.random();', checks: [{ id: 'ok', expr: 'typeof x === "number"' }] };
  const [a, b] = await Promise.all([runSandboxAsync(job), runSandboxAsync(job)]);
  assert.equal(a, b);
  assert.equal(a.r.ok, true);
});

// 27.12: ошибка от import() приходит из самого Node, и через её constructor.constructor код ученика доставал process и настоящий fetch
test('песочница: через ошибку import() не выйти к процессу и сети, а eval у ученика работает', async () => {
  for (const lang of ['js', 'ts']) {
    const code = `import('x').catch((e) => { console.log(typeof e.constructor.constructor('return process')()); }).catch(() => console.log('закрыто')); console.log(eval('1 + 1'), new Function('return 3')());`;
    assert.deepEqual((await runSandboxAsync({ key: 't-escape', lang, code, checks: [] })).logs, ['2 3', 'закрыто']);
  }
});
