// Процесс-исполнитель кода ученика. Запускается sandbox/index.js с пустым окружением (нет секретов),
// без доступа к файлам (режим разрешений Node), с лимитом памяти и времени.
// Код ученика выполняется в отдельном контексте vm без объектов этого процесса; связь — только JSON-строки.
// Вход (stdin): { prelude, page, fetch, code, checks: [{ id, expr }], timeout, snapshot }. Выход (stdout): { r, err, logs, error, html? }.
const vm = require('node:vm');

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { input += d; });
process.stdin.on('end', () => { main(JSON.parse(input)).then((out) => process.stdout.write(JSON.stringify(out))); });

async function main(job) {
  const ctx = vm.createContext(vm.constants.DONT_CONTEXTIFY);
  const run = (src, ms = 300, filename = 'evalmachine') => vm.runInContext(src, ctx, { timeout: ms, filename });
  const errorText = (e) => {
    ctx.__lastErr = e;
    try { return String(run('__errText(globalThis.__lastErr)', 100)).slice(0, 400); } catch { return 'ошибка'; }
  };
  const timedOut = (e) => e && e.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT';
  const fail = (e) => { late.set({}, errorText(e)); };
  // микрозадачи общие с процессом: даём им выполниться, затем прокручиваем виртуальные таймеры
  const settle = async () => {
    for (let i = 0; i < 400; i++) {
      await new Promise((r) => setImmediate(r));
      let more = false;
      try { more = run('__tick()', 300) === true; } catch (e) { fail(e); more = !timedOut(e); }
      if (!more) { await new Promise((r) => setImmediate(r)); try { if (run('__tick()', 300) !== true) break; } catch (e) { fail(e); if (timedOut(e)) break; } }
    }
  };

  // ошибка в таймере или непойманный Promise — ошибка кода ученика, а не конец проверки (27.12): остальное выполняется
  const late = new Map();
  process.on('unhandledRejection', (e, p) => { late.set(p, errorText(e)); });
  process.on('rejectionHandled', (p) => { late.delete(p); });
  run(job.prelude, 2000);
  if (job.sources) run('globalThis.__lines = true');
  if (job.page != null) run(`__setPage(${JSON.stringify(job.page)})`, 1000);
  if (job.fetch) run(`__setFetch(${JSON.stringify(JSON.stringify(job.fetch))})`, 300);

  let error = null;
  try { run(job.code, job.timeout || 1000, 'script.js'); } catch (e) { error = errorText(e); }
  // страница загрузилась: обработчики DOMContentLoaded и load (проверка практики вызывает их сама, до действий на странице)
  try { run('globalThis.__ready && __ready()', job.timeout || 1000); } catch (e) { fail(e); }
  await settle();

  for (const { id, expr } of job.checks) {
    const k = JSON.stringify(id);
    try {
      run(`(() => { try { const v = (0, eval)(${JSON.stringify(expr)});
        if (v && typeof v.then === 'function') { __r[${k}] = false; v.then((x) => { __r[${k}] = x === true; }, (e) => { __rerr[${k}] = String(e && e.message || e).slice(0, 200); }); }
        else __r[${k}] = v === true;
      } catch (e) { __r[${k}] = false; __rerr[${k}] = String(e && e.message || e).slice(0, 200); } })()`, 500);
    } catch (e) { /* бесконечный цикл в критерии — не засчитан */ }
    await settle();
  }
  const res = JSON.parse(run('JSON.stringify({ r: __r, err: __rerr, logs: __logs.slice(0, ' + (Number(job.maxLogs) || 50) + ') })', 500));
  try { if (run('globalThis.__reloaded === true', 100)) res.reloaded = true; } catch { /* нет */ }
  // снимок страницы после запуска — для кнопки «Запустить» у ученика
  if (job.snapshot) { try { res.html = String(run('globalThis.document ? document.body.innerHTML : null', 500) ?? ''); } catch { res.html = null; } }
  if (!error) { try { const e = JSON.parse(run('JSON.stringify(__errs[0] || null)', 100)); if (e) late.set({}, e); } catch { /* нет */ } }
  // синтаксическая ошибка: eval не говорит где, поэтому файлы ученика ещё раз разбираются (не выполняются) по одному
  if (job.sources && /SyntaxError/.test([error, ...res.logs.filter((l) => l.startsWith('\u0000ERR'))].join())) {
    for (const f of job.sources) {
      try { new vm.Script(f.src, { filename: 'file' }); } catch (e) {
        const at = String(e.stack).match(/^file:(\d+)/);
        if (at) { res.syntaxAt = f.name + ':' + at[1]; break; }
      }
    }
  }
  const after = error ? null : late.values().next().value || null; // ошибка позже: остальной код выполнился
  return { ...res, error: error || after, ...(after ? { late: true } : {}) };
}
