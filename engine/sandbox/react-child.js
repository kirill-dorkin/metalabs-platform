// Процесс проверки практики React: те же ограничения, что у child.js (пустое окружение, нет доступа к файлам, предел памяти и времени).
// Код ученика выполняется в отдельном контексте vm без объектов этого процесса, связь — только строки. Строже, чем в child.js:
// в контексте нельзя выполнить строку как код (eval, new Function), поэтому динамический import не написать и до процесса не дойти.
// Вход (stdin): { page: [тексты dom.js и page.js], title, body, id, C, scripts: [{ name, code }], task, total };
// scripts[0] — react-frame.js. Код ученика не знает id и не видит, куда уходит ответ, поэтому «всё сделано» сам не отправит.
// Выход (stdout): { at, state, late } — последнее сообщение сценария (web/app/react-frame.js), late — не дошёл до конца.
const vm = require('node:vm');

let input = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (d) => { input += d; });
process.stdin.on('end', () => { main(JSON.parse(input)).then((out) => process.stdout.write(JSON.stringify(out), () => process.exit(0)), (e) => { process.stderr.write(String((e && e.message) || e) + String(e && e.stack).slice(-300)); process.exit(1); }); });

async function main(job) {
  const end = Date.now() + job.total, js = (x) => JSON.stringify(x);
  const compile = (code, filename) => { try { return new vm.Script(code, { filename }); } catch (e) { return e; } };
  const page = job.page.map((code) => compile(code, 'page.js')), scripts = job.scripts.map((s) => compile(s.code, s.name));
  let ctx = null, last = { at: 0, state: null }, loops = 0;
  const run = (src, ms = job.task) => (typeof src === 'string' ? vm.runInContext(src, ctx, { timeout: ms }) : src.runInContext(ctx, { timeout: ms }));
  const timedOut = (e) => e && e.code === 'ERR_SCRIPT_EXECUTION_TIMEOUT';
  const report = (how, e) => { if (timedOut(e)) { loops++; return; } try { ctx.__lastErr = e; run(how + '(globalThis.__lastErr)', 200); } catch { /* ошибка в самой ошибке */ } };
  process.on('unhandledRejection', (e) => report('__reject', e));
  const done = (late) => ({ ...last, late, ...(loops ? { loop: true } : {}) });

  for (;;) { // один проход — одна загрузка страницы («F5» в сценарии начинает новый)
    // microtaskMode: промисы ученика выполняются внутри run и под тем же пределом времени
    ctx = vm.createContext(vm.constants.DONT_CONTEXTIFY, { microtaskMode: 'afterEvaluate', codeGeneration: { strings: false, wasm: false } });
    for (const s of page) run(s, 5000);
    run(`document.title = ${js(job.title)}; document.body.innerHTML = ${js(job.body)}; window.__C = ${js({ ...job.C, ...last, id: job.id, guard: 1500 })};`);
    run(scripts[0], 5000);
    run('window.parent = window.top = {};'); // не само окно: React тогда читает его адрес
    for (const s of scripts.slice(1)) { if (s instanceof vm.Script) { try { run(s, 5000); } catch (e) { report('reportError', e); } } else { report('reportError', String(s.message)); } }
    let reload = false;
    while (!reload) {
      if (Date.now() > end || loops > 3) {
        // время вышло, и почти всё оно ушло на код: он крутится без конца (эффект без массива зависимостей). Иначе занят сервер, это не оценка
        const { user, system } = process.cpuUsage();
        if ((user + system) / 1000 > job.total * 0.6) loops++;
        return done(true);
      }
      let r;
      // не дольше остатка времени: иначе процесс убьют снаружи раньше, чем он скажет, что код крутится без конца. Оборвали по остатку: решит расход процессора выше
      try { r = run('__pump()', Math.max(50, Math.min(job.task, end - Date.now()))); } catch (e) { if (!timedOut(e) || Date.now() < end) report('reportError', e); continue; }
      await new Promise((next) => setImmediate(next)); // здесь процесс сообщает о непойманных промисах
      if (r === false) return done(true);
      if (typeof r !== 'string') continue;
      const m = JSON.parse(r);
      if (m.mlReact !== job.id) continue;
      last = { at: m.at, state: m.state };
      if (m.t === 'done') return done(false);
      reload = m.t === 'reload';
    }
  }
}
