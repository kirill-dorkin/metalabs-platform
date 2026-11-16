// 16.11: в уроке JS #22 «лента времени» и «номерок» показывают, в какой момент (мс) появляется каждая строка консоли.
// Данные слайда пишутся руками — здесь код каждого сценария запускается на «ускоренных часах» (подменённые таймеры),
// и время и текст строк сверяются с тем, что нарисовано на слайде. Плюс шаги ленты не противоречат сами себе.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const FILE = path.join(import.meta.dirname, '..', '..', 'course', 'js', '22', 'lesson.js');
const WAIT = 'const wait = (ms) => new Promise((r) => setTimeout(r, ms));';
const load = () => { const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(FILE, 'utf8'), ctx); return ctx.window.LESSON; };

// Запуск кода с подменённым временем: таймеры срабатывают по порядку, между ними — все обещания (микрозадачи).
async function runTimed(code) {
  let now = 0, seq = 0;
  const timers = new Map(), out = [];
  const add = (fn, ms, every) => { const id = ++seq; timers.set(id, { fn, at: now + (ms || 0), every, n: id }); return id; };
  const ctx = {
    console: { log: (...a) => out.push([now, a.join(' ')]) },
    setTimeout: (fn, ms) => add(fn, ms, 0), setInterval: (fn, ms) => add(fn, ms, ms),
    clearTimeout: (id) => timers.delete(id), clearInterval: (id) => timers.delete(id),
  };
  const tick = () => new Promise((r) => setImmediate(r));
  vm.runInNewContext((/\bwait\(/.test(code) && !/const wait\b/.test(code) ? WAIT + '\n' : '') + code, ctx);
  await tick();
  for (let guard = 0; timers.size && guard < 100; guard++) {
    const [id, t] = [...timers].sort((a, b) => a[1].at - b[1].at || a[1].n - b[1].n)[0];
    now = t.at;
    if (t.every) t.at += t.every; else timers.delete(id);
    t.fn();
    await tick();
  }
  return out;
}

test('JS #22: лента времени — строки консоли и их время совпадают с настоящим запуском кода', async () => {
  const L = load();
  assert.ok(L.timeline, 'в уроке есть данные ленты времени');
  for (const [demo, D] of Object.entries(L.timeline)) {
    for (const V of D.variants || [D]) {
      const where = demo + (V.label ? ' / ' + V.label : '');
      assert.deepEqual(await runTimed(V.code), JSON.parse(JSON.stringify(V.logs)), where + ': вывод на слайде ≠ настоящий запуск');
      let prevN = 0, prevT = 0;
      V.steps.forEach((t, k) => {
        assert.ok(t.t >= prevT && t.n >= prevN, `${where}, шаг ${k + 1}: время и консоль не идут назад`);
        assert.ok(t.t <= V.total, `${where}, шаг ${k + 1}: время за краем оси`);
        V.logs.slice(0, t.n).forEach(([ms, text]) => assert.ok(ms <= t.t, `${where}, шаг ${k + 1}: «${text}» (${ms} мс) показан раньше времени (${t.t} мс)`));
        if (t.n < V.logs.length) assert.ok(V.logs[t.n][0] >= t.t, `${where}, шаг ${k + 1}: «${V.logs[t.n][1]}» уже должен быть в консоли`);
        prevN = t.n; prevT = t.t;
      });
      const slide = L.slides.find((s) => s.type === 'timeline' && s.demo === demo);
      assert.ok(slide, demo + ': есть слайд');
      assert.equal(slide.steps, V.steps.length, where + ': slide.steps = числу шагов (Пробел листает шаги)');
    }
  }
});

test('JS #22: номерок — «кофе есть» → then, «молока нет» → catch, через 1000 мс', async () => {
  const L = load();
  for (const V of [L.ticket.ok, L.ticket.fail]) assert.deepEqual(await runTimed(V.code), [[1000, V.log]]);
  assert.equal(L.slides.find((s) => s.type === 'ticket').steps, L.ticket.steps);
});
