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
  const run = (src, ms = 300) => vm.runInContext(src, ctx, { timeout: ms });
  const errorText = (e) => {
    ctx.__lastErr = e;
    try { return String(run('(e => (e && e.name ? e.name + ": " : "") + String(e && e.message || e))(globalThis.__lastErr)', 100)).slice(0, 300); } catch { return 'ошибка'; }
  };
  // микрозадачи общие с процессом: даём им выполниться, затем прокручиваем виртуальные таймеры
  const settle = async () => {
    for (let i = 0; i < 400; i++) {
      await new Promise((r) => setImmediate(r));
      let more = false;
      try { more = run('__tick()', 300) === true; } catch { more = false; }
      if (!more) { await new Promise((r) => setImmediate(r)); if (run('__tick()', 300) !== true) break; }
    }
  };

  run(job.prelude, 2000);
  if (job.page != null) run(`__setPage(${JSON.stringify(job.page)})`, 1000);
  if (job.fetch) run(`__setFetch(${JSON.stringify(JSON.stringify(job.fetch))})`, 300);

  let error = null;
  try { run(job.code, job.timeout || 1000); } catch (e) { error = errorText(e); }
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
  // снимок страницы после запуска — для кнопки «Запустить» у ученика
  if (job.snapshot) { try { res.html = String(run('globalThis.document ? document.body.innerHTML : null', 500) ?? ''); } catch { res.html = null; } }
  return { ...res, error };
}
