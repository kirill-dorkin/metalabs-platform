/* JavaScript #22. Асинхронность: setTimeout, Promise, async/await */
(() => {
  const LOOP_CODE = 'console.log("1. Заказ принят");\n\nsetTimeout(() => {\n  console.log("3. Кофе готов");\n}, 2000);\n\nconsole.log("2. Ждём…");';
  const LOOP = [
    { line: 1, stack: ['console.log("1. …")'], api: [], queue: [], logs: ['1. Заказ принят'], say: 'Обычная строка — выполняется сразу.' },
    { line: [3, 4, 5], stack: ['setTimeout(…)'], api: ['⏱ 2000 мс → кофе'], queue: [], logs: ['1. Заказ принят'], say: '`setTimeout` НЕ ждёт. Он отдаёт функцию браузеру с таймером и сразу идёт дальше.', term: 'Web API — таймеры браузера' },
    { line: 7, stack: ['console.log("2. …")'], api: ['⏱ идёт…'], queue: [], logs: ['1. Заказ принят', '2. Ждём…'], say: 'Пока таймер тикает, код продолжает работать.', term: 'non-blocking — не блокирует' },
    { line: [], stack: [], api: ['⏱ 2000 мс прошло'], queue: ['() => кофе'], logs: ['1. Заказ принят', '2. Ждём…'], say: 'Таймер вышел — функция встаёт в ОЧЕРЕДЬ. Ждёт, пока стек освободится.', term: 'callback queue — очередь задач' },
    { line: 4, stack: ['() => кофе'], api: [], queue: [], logs: ['1. Заказ принят', '2. Ждём…', '3. Кофе готов'], say: 'Стек пуст — цикл событий берёт функцию из очереди и выполняет.', term: 'event loop — цикл событий' },
  ];
  const WAIT = 'const wait = (ms) => new Promise((r) => setTimeout(r, ms));';

  // Лента времени: полоса — ожидание (таймер, await), точка — мгновенное действие; logs — [мс, строка], n — сколько строк уже в консоли
  const TL = {
    interval: {
      code: 'let n = 3;\n\nconst id = setInterval(() => {\n  console.log(n);\n  n--;\n  if (n === 0) clearInterval(id);\n}, 1000);\n\nconsole.log("Отсчёт пошёл");',
      total: 4000,
      tracks: [
        { name: 'код', bars: [{ from: 0, to: 0, label: 'сразу' }] },
        { name: 'интервал', bars: [{ from: 0, to: 1000, label: 'тик 1' }, { from: 1000, to: 2000, label: 'тик 2' }, { from: 2000, to: 3000, label: 'тик 3' }] },
      ],
      logs: [[0, 'Отсчёт пошёл'], [1000, '3'], [2000, '2'], [3000, '1']],
      steps: [
        { t: 0, line: [3, 7], n: 0, say: '0 мс. Интервал запущен: браузер будет вызывать функцию каждые 1000 мс. Код не ждёт.', term: 'setInterval — повторять' },
        { t: 0, line: 9, n: 1, say: 'Всё ещё 0 мс: «Отсчёт пошёл» выводится сразу — раньше, чем первый тик.' },
        { t: 1000, line: [4, 5], n: 2, say: '1000 мс — первый тик: вывели 3, `n` стало 2.' },
        { t: 2000, line: [4, 5], n: 3, say: '2000 мс — второй тик: вывели 2, `n` стало 1.' },
        { t: 3000, line: 6, n: 4, say: '3000 мс — третий тик: вывели 1, `n` стало 0 — `clearInterval(id)` остановил интервал.', term: 'clearInterval — остановить' },
        { t: 4000, line: [], n: 4, say: '4000 мс — тишина: интервал остановлен. Без `clearInterval` тики шли бы вечно: 0, -1, -2…' },
      ],
    },
    await: {
      code: WAIT + '\n\nasync function serve() {\n  console.log("Готовим…");\n  await wait(2000);\n  console.log("Подано!");\n}\n\nserve();\nconsole.log("Можно занять столик");',
      total: 2500, tick: 500,
      tracks: [
        { name: 'serve()', bars: [{ from: 0, to: 2000, label: 'пауза: await wait(2000)' }] },
        { name: 'код снаружи', bars: [{ from: 0, to: 0, label: 'сразу' }] },
      ],
      logs: [[0, 'Готовим…'], [0, 'Можно занять столик'], [2000, 'Подано!']],
      steps: [
        { t: 0, line: [9, 4], n: 1, say: '0 мс. Вызвали `serve()` — функция начинает работать: «Готовим…».' },
        { t: 0, line: 5, n: 1, say: '`await wait(2000)` — пауза. Но на паузе только `serve`: она выходит и ждёт.', term: 'await — дождаться' },
        { t: 0, line: 10, n: 2, say: 'Всё ещё 0 мс: код снаружи идёт дальше — «Можно занять столик».', term: 'non-blocking — не блокирует' },
        { t: 1000, line: 5, n: 2, say: '1000 мс. `serve` ждёт, остальной код давно закончился.' },
        { t: 2000, line: 6, n: 3, say: '2000 мс. Обещание выполнилось — `serve` продолжает со следующей строки: «Подано!».' },
      ],
    },
    all: {
      variants: [
        {
          label: 'по очереди: await, await',
          code: 'const cook = (name, ms) => wait(ms).then(() => name);\n\nasync function lunch() {\n  const plov = await cook("Плов", 3000);\n  const tea = await cook("Чай", 1000);\n  console.log(plov + " + " + tea);\n}\nlunch();',
          total: 4500,
          tracks: [{ name: 'Плов', bars: [{ from: 0, to: 3000, label: '3 с' }] }, { name: 'Чай', bars: [{ from: 3000, to: 4000, label: '1 с' }] }],
          logs: [[4000, 'Плов + Чай']],
          steps: [
            { t: 0, line: 4, n: 0, say: '0 мс. Ставим плов и ждём его через `await`. Чай даже не начинали.' },
            { t: 3000, line: 5, n: 0, say: '3000 мс. Плов готов — только теперь начали чай.' },
            { t: 4000, line: 6, n: 1, say: '4000 мс. Чай готов: «Плов + Чай».' },
            { t: 4500, line: [], n: 1, say: 'По очереди время СКЛАДЫВАЕТСЯ: 3 с + 1 с = 4 с. Нажмите «Promise.all» сверху.' },
          ],
        },
        {
          label: 'вместе: Promise.all',
          code: 'const cook = (name, ms) => wait(ms).then(() => name);\n\nasync function lunch() {\n  const [plov, tea] = await Promise.all([\n    cook("Плов", 3000),\n    cook("Чай", 1000),\n  ]);\n  console.log(plov + " + " + tea);\n}\nlunch();',
          total: 4500,
          tracks: [{ name: 'Плов', bars: [{ from: 0, to: 3000, label: '3 с' }] }, { name: 'Чай', bars: [{ from: 0, to: 1000, label: '1 с' }] }],
          logs: [[3000, 'Плов + Чай']],
          steps: [
            { t: 0, line: [4, 7], n: 0, say: '0 мс. `Promise.all` запускает плов и чай ОДНОВРЕМЕННО.', term: 'parallel — параллельно' },
            { t: 1000, line: 6, n: 0, say: '1000 мс. Чай готов, но `Promise.all` ждёт всех.' },
            { t: 3000, line: 8, n: 1, say: '3000 мс. Плов готов — готовы все: «Плов + Чай». Результаты в том же порядке, что в массиве.' },
            { t: 4500, line: [], n: 1, say: 'Вместе время — как у самого долгого: 3 с, а не 4. Так загружают профиль и ленту сразу.', term: 'Promise.all — все сразу' },
          ],
        },
      ],
    },
  };

  // Номерок: одно обещание, два исхода
  const TICKET_CODE = (ok) => 'const ok = ' + ok + ';\n\nconst order = new Promise((resolve, reject) => {\n  setTimeout(() => {\n    if (ok) resolve("Латте");\n    else reject(new Error("Молоко кончилось"));\n  }, 1000);\n});\n\norder\n  .then((drink) => console.log("Получили: " + drink))\n  .catch((err) => console.log("Ошибка: " + err.message));';
  const TICKET = {
    steps: 3,
    terms: ['pending — ожидание', 'fulfilled — выполнено', 'rejected — отклонено'],
    ok: { code: TICKET_CODE(true), lines: [[3, 8], 5, 11], log: 'Получили: Латте',
      say: ['Заказали кофе — получили номерок. Обещание создано, но результата ещё нет: «ожидание». `then` и `catch` записаны и ждут.', 'Прошла 1 с, `ok` = true — `resolve("Латте")`: обещание выполнено.', 'Выполнено — срабатывает `then`, он получает «Латте». `catch` пропущен.'] },
    fail: { code: TICKET_CODE(false), lines: [[3, 8], 6, 12], log: 'Ошибка: Молоко кончилось',
      say: ['Тот же номерок: обещание ждёт. Пока неизвестно, будет кофе или нет.', 'Прошла 1 с, `ok` = false — `reject(new Error(…))`: обещание отклонено.', 'Отклонено — `then` пропущен, срабатывает `catch`: «Ошибка: Молоко кончилось».'] },
  };

  window.LESSON = {
    track: 'js', n: 22, title: 'Асинхронность: setTimeout, Promise, async/await', standard: 2,
    timeline: TL, ticket: TICKET, // данные лент времени и номерка — для views и теста tests/lesson/async-timeline.test.js
    methods: ['setTimeout', 'setInterval', 'Promise', 'then', 'catch', 'async', 'await'],
    materials: {
      joint: { title: 'Вместе: заказ в кафе с ожиданием', files: ['script.js', 'index.html'] },
      solo: { title: 'Самостоятельно: запуск ракеты', files: ['script.js', 'index.html'] },
      homework: { title: 'Домашнее задание: имитация загрузки', files: ['script.js', 'index.html'] },
    },
    platform: {
      homework: `«Имитация загрузки»

Имитируем загрузку страницы, как в настоящем приложении: баннер по таймеру, прогресс-бар, загрузка пользователя и ленты с ошибкой сервера, спиннер, параллельная загрузка через Promise.all.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. В script.js 10 шагов. В каждом шаге:
   «Что:» — что сделать и что вывести;
   «Проверка:» — что должно появиться в консоли. «Проверка через 2 с» — строка появится позже, после всех обычных.
   В шагах 1–5 есть «Как:» — заготовка, вместо ___ впишите своё.
   В шагах 6–10 заготовки нет, только подсказка — пишете сами.
4. Код пишите под каждым шагом. После шага: Ctrl+S → F5 → сверьте с «Проверкой».

Что потренируете:
• setTimeout и порядок выполнения;
• setInterval и clearInterval — прогресс;
• свой Promise: resolve и reject;
• then и catch;
• async/await, try / catch / finally;
• Promise.all — параллельная загрузка.

В конце файла письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Код, который<br><span>умеет ждать</span>',
      sub: 'Таймеры, загрузка с сервера, ожидание ответа. JavaScript не стоит на месте — он ставит задачу в очередь и идёт дальше.',
      goals: [
        ['Отложить действие через `setTimeout` и объяснить, почему код ниже выполнится раньше', 'timeout'],
        ['Повторять через `setInterval` и вовремя остановить `clearInterval`', 'interval'],
        ['Сделать Promise с `resolve` и `reject` и получить результат через `then` и `catch`', 'promise'],
        ['Дождаться результата через `async` и `await`', 'await'],
        ['Поймать ошибку через `try` / `catch` и ждать несколько дел сразу через `Promise.all`', 'errors'],
      ],
    },
    end: {
      next: 'fetch, API и JSON — настоящие данные с сервера через те же await и try/catch.',
    },

    views: {
      // Цикл событий: стек, таймеры браузера, очередь, консоль
      loop(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, LOOP.length - 1)), t = LOOP[i];
        const box = (title, sub, items, cls) => '<div class="el-box ' + cls + '"><div class="el-head"><b>' + title + '</b><span>' + sub + '</span></div><div class="el-items">' + (items.length ? items.map((x) => '<div class="el-item">' + h.hlJS(x) + '</div>').join('') : '<div class="el-empty">пусто</div>') + '</div></div>';
        return '<div class="pair el-pair"><div class="pane left"><div class="pane-heading"><span>script.js</span><span>ШАГ ' + (i + 1) + ' / ' + LOOP.length + '</span></div>' + h.codeWindow(LOOP_CODE, { active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, LOOP.length) + '</div>'
          + '<div class="pane right"><div class="el-grid">' + box('Стек', 'выполняется сейчас', t.stack, 'stack') + box('Браузер', 'таймеры, сеть', t.api, 'api') + box('Очередь', 'ждут своей очереди', t.queue, 'queue')
          + '<div class="el-box con"><div class="el-head"><b>Console</b><span>F12</span></div><div class="el-items">' + t.logs.map((l) => '<div class="log"><span class="log-string">' + h.esc(l) + '</span></div>').join('') + '</div></div></div></div></div>';
      },

      // Лента времени: слева код, справа часы, ось времени и полосы ожидания; строки консоли — в свой момент
      timeline(s, st, h) {
        const D = TL[s.demo], vs = D.variants || [D], vi = Math.max(0, Math.min(st.pick || 0, vs.length - 1)), V = vs[vi];
        const i = Math.max(0, Math.min(st.step || 0, V.steps.length - 1)), t = V.steps[i], now = t.t;
        const pct = (ms) => Math.min(100, (ms / V.total) * 100);
        const ticks = []; for (let ms = 0; ms <= V.total; ms += V.tick || 1000) ticks.push('<span style="left:' + pct(ms) + '%">' + (ms / 1000).toLocaleString('ru-RU') + ' с</span>');
        const bar = (b) => {
          const state = now >= b.to && b.to > b.from ? 'done' : now >= b.from && b.to > b.from ? 'wait' : b.to === b.from && now >= b.from ? 'done' : 'future';
          const fill = b.to > b.from ? Math.max(0, Math.min(1, (now - b.from) / (b.to - b.from))) : 1;
          return '<div class="tl-bar ' + state + (b.to === b.from ? ' dot' : '') + '" style="left:' + pct(b.from) + '%;width:' + (b.to === b.from ? 0 : pct(b.to - b.from)) + '%"><i style="width:' + Math.round(fill * 100) + '%"></i><b>' + h.esc(b.label) + '</b></div>';
        };
        const names = V.tracks.map((tr) => '<div class="tl-name">' + h.esc(tr.name) + '</div>').join('');
        const lanes = V.tracks.map((tr) => '<div class="tl-lane">' + tr.bars.map(bar).join('') + '</div>').join('');
        const logs = V.logs.slice(0, t.n).map(([ms, text]) => '<div class="tl-log"><span>' + ms + ' мс</span><code>' + h.esc(text) + '</code></div>').join('') || '<div class="tl-log empty">пока пусто</div>';
        const picks = vs.length > 1 ? '<div class="tl-picks">' + vs.map((v, k) => '<button class="conv-pick ' + (k === vi ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.esc(v.label) + '</button>').join('') + '</div>' : '';
        return '<div class="pair tl-pair"><div class="pane left"><div class="pane-heading"><span>script.js</span><span>ШАГ ' + (i + 1) + ' / ' + V.steps.length + '</span></div>' + picks + h.codeWindow(V.code, { active: [].concat(t.line || []) }) + h.stepButtons(i, V.steps.length) + '</div>'
          + '<div class="pane right"><div class="tl-clock"><span>прошло</span><b>' + now.toLocaleString('ru-RU') + ' мс</b></div>'
          + '<div class="tl-chart m-keep"><div class="tl-names"><div class="tl-axis-pad"></div>' + names + '</div><div class="tl-plot"><div class="tl-axis">' + ticks.join('') + '</div>' + lanes + '<div class="tl-now" style="left:' + pct(now) + '%"></div></div></div>'
          + '<div class="tl-console"><div class="caps">Console</div>' + logs + '</div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div></div></div>';
      },

      // Номерок: обещание ждёт → выполнено или отклонено → срабатывает then или catch
      ticket(s, st, h) {
        const ok = (st.pick || 0) === 0, V = ok ? TICKET.ok : TICKET.fail;
        const i = Math.max(0, Math.min(st.step || 0, TICKET.steps - 1));
        const state = i === 0 ? ['pending', 'ожидание', '⏳', 'результата ещё нет'] : ok ? ['fulfilled', 'выполнено', '✓', '"Латте"'] : ['rejected', 'отклонено', '✗', 'Error: Молоко кончилось'];
        const cls = i === 0 ? 'wait' : ok ? 'good' : 'bad';
        const handler = (name, on) => '<div class="tk-h ' + (i < 2 ? '' : on ? 'on' : 'off') + '"><code>.' + name + '(…)</code><span>' + (i < 2 ? 'ждёт' : on ? 'сработал' : 'пропущен') + '</span></div>';
        return '<div class="pair tk-pair"><div class="pane left"><div class="pane-heading"><span>script.js</span><span>ШАГ ' + (i + 1) + ' / ' + TICKET.steps + '</span></div>'
          + '<div class="tl-picks"><button class="conv-pick ' + (ok ? 'on' : '') + '" data-action="conv" data-value="0">☕ кофе есть</button><button class="conv-pick ' + (ok ? '' : 'on') + '" data-action="conv" data-value="1">🥛 молока нет</button></div>'
          + h.codeWindow(V.code, { active: [].concat(V.lines[i]) }) + h.stepButtons(i, TICKET.steps) + '</div>'
          + '<div class="pane right"><div class="tk-card ' + cls + '"><div class="caps">обещание · номерок</div><div class="tk-state"><i>' + state[2] + '</i><div><b>' + state[1] + '</b><span>' + state[0] + '</span></div></div><div class="tk-value">' + h.esc(state[3]) + '</div></div>'
          + '<div class="tk-hs">' + handler('then', ok) + handler('catch', !ok) + '</div>'
          + '<div class="tl-console"><div class="caps">Console</div>' + (i === 2 ? '<div class="tl-log"><span>1000 мс</span><code>' + h.esc(V.log) + '</code></div>' : '<div class="tl-log empty">пока пусто</div>') + '</div>'
          + '<div class="mem-step">' + h.rich(V.say[i]) + h.term(TICKET.terms[i === 0 ? 0 : ok ? 1 : 2]) + '</div></div></div>';
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос
      timeout: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['console.log("A");\nsetTimeout(() => console.log("B"), 1000);\nconsole.log("C");', 'A C B', 'string', 'В каком порядке?', '`setTimeout` не ждёт: C выводится сразу, а B — через секунду.'],
          ['setTimeout(() => console.log("1"), 2000);\nsetTimeout(() => console.log("2"), 500);', '2', 'string', 'Что выведется первым?', 'Раньше срабатывает таймер с меньшей задержкой: 500 мс раньше 2000.'],
          ['let x = 1;\nsetTimeout(() => x = 2, 1000);\nconsole.log(x);', '1', 'number', 'Что выведется?', '`console.log` выполнился сразу, а `x = 2` — только через секунду.'],
          ['setTimeout(console.log("Готово"), 1000);', 'сразу', 'string', 'Когда выведется «Готово»?', 'Скобки вызвали `console.log` сразу. В `setTimeout` передают функцию: `() => …`.'],
        ],
      },
      interval: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['setInterval(() => {\n  console.log("тик");\n}, 1000);', 'без конца', 'error', 'Сколько раз выведется «тик»?', 'Интервал повторяет функцию каждую секунду, пока его не остановят.'],
          ['const id = setInterval(() => {\n  console.log("тик");\n}, 1000);\nclearInterval(id);', '0', 'number', 'Сколько раз выведется «тик»?', '`clearInterval(id)` остановил интервал сразу — первая секунда не прошла.'],
          ['let n = 0;\nconst id = setInterval(() => {\n  n++;\n  if (n === 3) clearInterval(id);\n}, 500);', '3', 'number', 'Чему будет равно `n` в конце?', 'На третьем повторе `n` = 3 — интервал остановлен.'],
          ['const id = setInterval(() => {}, 1000);\nconsole.log(typeof id);', '"number"', 'string', 'Что выведется?', '`setInterval` возвращает номер таймера — по этому номеру его и останавливают.'],
        ],
      },
      promise: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['const p = new Promise((resolve) => {\n  resolve("Латте");\n});\np.then((x) => console.log(x));', 'Латте', 'string', 'Что выведется?', '`resolve("Латте")` выполнил обещание, `then` получил это значение.'],
          ['const p = new Promise((resolve) => {\n  setTimeout(() => resolve(5), 1000);\n});\nconsole.log(p);', 'Promise {<pending>}', 'object', 'Что выведется сразу?', 'Через секунду будет 5, а сейчас — само обещание в ожидании.'],
          ['const p = new Promise((resolve, reject) => {\n  reject(new Error("Нет молока"));\n});\np.catch((e) => console.log(e.message));', 'Нет молока', 'string', 'Что выведется?', '`reject` — это ошибка. Её ловит `catch`, `e.message` — текст ошибки.'],
          ['const p = new Promise((resolve, reject) => {\n  reject(new Error("Нет"));\n});\np.then((x) => console.log("ок"));', 'красная ошибка', 'error', 'Что будет?', 'Обещание отклонено, а `catch` нет — в консоли Uncaught (in promise).'],
        ],
      },
      await: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['async function go() {\n  console.log("1");\n  await wait(1000);\n  console.log("2");\n}\ngo();\nconsole.log("3");', '1 3 2', 'string', 'В каком порядке?', '`await` ставит на паузу только функцию `go`. Код снаружи идёт дальше — 3 раньше 2.'],
          ['async function f() {\n  return 5;\n}\nconsole.log(f());', 'Promise', 'object', 'Что выведется?', '`async`-функция всегда возвращает обещание, даже если внутри `return 5`.'],
          ['async function f() {\n  return 5;\n}\nasync function g() {\n  const x = await f();\n  console.log(x);\n}\ng();', '5', 'number', 'Что выведется?', '`await` дождался обещания и достал из него значение.'],
          ['function load() {\n  await wait(1000);\n}', 'SyntaxError', 'error', 'Что будет?', '`await` работает только внутри функции с `async`.'],
        ],
      },
      errors: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['try {\n  console.log("A");\n  throw new Error("B");\n  console.log("C");\n} catch (e) {\n  console.log(e.message);\n}', 'A B', 'string', 'Что выведется?', 'После `throw` код в `try` дальше не идёт — сразу в `catch`. C не выводится.'],
          ['try {\n  console.log("ок");\n} catch (e) {\n  console.log("ошибка");\n} finally {\n  console.log("конец");\n}', 'ок конец', 'string', 'Что выведется?', 'Ошибки не было — `catch` пропущен. `finally` выполняется всегда.'],
          ['async function f() {\n  throw new Error("Упс");\n}\nf().catch((e) => console.log(e.message));', 'Упс', 'string', 'Что выведется?', '`throw` внутри `async`-функции — это reject. Его ловит `catch`.'],
          ['Promise.all([wait(1000), wait(3000)])\n  .then(() => console.log("готово"));', '≈ 3 с', 'number', 'Через сколько «готово»?', '`wait(ms)` — пауза из темы «async / await». `Promise.all` ждёт всё сразу: время самого долгого, а не сумма.'],
        ],
      },
    },

    slides: [
      { self: "Тема урока — асинхронность: как JavaScript ждёт таймер или ответ сервера и при этом не останавливается.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'До сих пор код шёл строго сверху вниз. Но сеть и таймеры — это ожидание: если бы браузер стоял и ждал, страница бы зависала. Прочитайте вслух 5 пунктов «вы сможете» — в конце вернёмся к ним.' },
      { self: "Разминка по уроку 7: функцию можно передать в другую функцию как значение — та вызовет её сама.\n\nСегодня функцию будет вызывать браузер, но позже: через секунду или когда придёт ответ.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>стрелки</em>', lead: 'Урок 7: функция как значение.', minutes: 2,
        code: 'const greet = () => console.log("Привет");\nconst run = (fn) => fn();\nrun(greet);', question: 'Что выведется?', choices: ['ничего', 'Привет', 'undefined', 'ошибка'], correct: 1,
        explain: 'Передали функцию `greet` в `run` — та её вызвала. Сегодня функцию будет вызывать браузер, но позже.', notes: 'Голосование с устройств (кнопка на слайде). 30–70% верных — минута обсудить с соседом и переголосовать.' },
      { self: "Разминка по уроку 20: квадратные скобки слева от `=` распаковывают массив по порядку.\n\nСегодня `Promise.all` вернёт массив результатов — его распаковывают так же.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>распаковку</em>', lead: 'Урок 20. Сегодня пригодится в домашке.', minutes: 2,
        code: 'const [user, posts] = ["Айдай", ["пост 1", "пост 2"]];\nconsole.log(user, posts.length);', question: 'Что выведется?', choices: ['Айдай 2', 'Айдай undefined', 'undefined 2', 'ошибка'], correct: 0,
        explain: '`user` взял первый элемент, `posts` — второй, это массив из двух постов.', notes: 'Если много ошибок — напомните: у массива распаковка по порядку.' },

      // ── setTimeout
      { self: "Это новая запись — её ещё не объясняли. Подумайте, что получится, и только потом откройте карточку — под ответом будет объяснение. Ошибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'timeout', tag: 'как думаете', section: 'setTimeout', title: 'Как думаете: <em>что раньше?</em>', lead: 'setTimeout(функция, миллисекунды) ещё не объясняли. Скажите свой вариант — потом откроем ответ.', minutes: 2, notes: 'Пусть 2–3 человека скажут версии до открытия. Главный вопрос: «код ждёт таймер или идёт дальше?»' },
      { self: "`setTimeout(функция, задержка)` — выполнить функцию позже. Задержка в миллисекундах: 1000 мс = 1 секунда.\n\nГлавное: `setTimeout` не ждёт. Он отдаёт функцию браузеру и сразу идёт дальше — поэтому «Ждём…» выводится раньше, чем «Кофе готов».\n\nОтменить таймер можно так: `const id = setTimeout(…)`, потом `clearTimeout(id)`.", focus: [[3, 7], [5, 5], [9, 11]], id: 'timeout', type: 'theory', tag: 'setTimeout', section: 'setTimeout', title: 'setTimeout — <em>сделать позже</em>', lead: 'Функция + задержка в миллисекундах.', minutes: 3,
        code: 'console.log("Заказ принят");\n\nsetTimeout(() => {\n  console.log("Кофе готов");\n}, 2000);                // 2000 мс = 2 с\n\nconsole.log("Ждём…");\n\n// Заказ принят\n// Ждём…\n// (через 2 с) Кофе готов',
        items: [['Не ждёт', 'Код ниже `setTimeout` выполняется СРАЗУ. Функция сработает потом.', 'asynchronous — асинхронный'], ['Миллисекунды', '1000 мс = 1 секунда. 0 — «как только освободишься».', 'delay — задержка'], ['Порядок', 'Сначала весь обычный код, потом то, что из таймера.']],
        notes: 'Аналогия: заказали кофе, получили номерок и отошли. Не стоим у стойки — делаем другие дела.' },
      { self: "Как JavaScript ждёт и при этом не зависает. Ждёт не он, а браузер: функция из таймера встаёт в очередь и выполнится, только когда весь обычный код закончится.\n\nНажимайте «Дальше» и до нажатия угадывайте: где сейчас функция — в стеке, у браузера или в очереди?", type: 'loop', tag: 'цикл событий', section: 'setTimeout', title: 'Как JS <em>ждёт</em>', lead: 'Стек, браузер, очередь — и цикл событий между ними.', minutes: 3, steps: LOOP.length, notes: 'Ключевой слайд. Главное: JS однопоточный, ждёт не он, а браузер. Функция из таймера выполнится только когда стек пуст.' },
      { self: "Откройте VS Code и напишите сами. Слева данные — перепишите их в script.js. Справа: что сделать и заготовка, где вместо ___ впишите своё. Сверьте консоль с «Проверкой» (последняя строка появится через 1,5 с), только потом откройте решение.", type: 'try', tag: 'пропуски', section: 'setTimeout', title: 'Заполните пропуски: <em>кофе</em>', lead: 'Скажите, что вписать вместо каждого ___ и в каком порядке будет вывод. Потом откроем решение.', minutes: 2,
        code: 'console.log("Заказ принят");', task: 'Через 1500 мс выведите «Кофе готов». После таймера обычной строкой выведите «Ждём…».',
        how: 'setTimeout(() => {\n  console.log(___);\n}, ___);\nconsole.log(___);', answer: 'setTimeout(() => {\n  console.log("Кофе готов");\n}, 1500);\nconsole.log("Ждём…");', expect: ['Заказ принят', 'Ждём…', 'Кофе готов'], lines: [['setTimeout(() => {…}, 1500)', 'отдаёт функцию браузеру — сработает через 1,5 с.'], ['console.log("Ждём…")', 'выполняется сразу — раньше кофе.'], ['«Кофе готов»', 'появляется последней, хотя в коде выше.']], notes: 'Спросите: «почему «Ждём…» раньше, хотя написано ниже?» Частая ошибка: `setTimeout(console.log("Кофе готов"), 1500)` — выведется сразу.' },
      { self: "Проверьте себя: задержка 0 миллисекунд. Это «сразу» или нет?", type: 'quiz', vote: true, tag: 'проверка', section: 'setTimeout', title: 'Ноль <em>миллисекунд</em>', lead: 'Задержка 0 — это сразу?', minutes: 2,
        code: 'console.log("A");\nsetTimeout(() => console.log("B"), 0);\nconsole.log("C");', question: 'В каком порядке?', choices: ['A B C', 'A C B', 'B A C', 'C A B'], correct: 1,
        explain: '0 мс — не «сразу», а «когда освободишься». Сначала весь обычный код (A, C), потом очередь (B).', notes: 'Голосование с устройств. Если разброс — вернитесь на слайд «Как JS ждёт».' },

      // ── setInterval
      { self: "Новое: `setInterval` — повторять функцию снова и снова. Подумайте, что получится, и только потом откройте карточку.", type: 'guess', demo: 'interval', tag: 'как думаете', section: 'setInterval', title: 'Как думаете: <em>повторять</em>', lead: 'setInterval похож на setTimeout, но повторяет. Сначала свой вариант, потом ответ.', minutes: 2, notes: 'Ключевой вопрос: «а когда он остановится сам?» — никогда.' },
      { self: "`setInterval(функция, промежуток)` вызывает функцию снова и снова через равные промежутки.\n\nСам он не остановится. Поэтому номер интервала сохраняют в переменную `id` и, когда нужно, вызывают `clearInterval(id)`.\n\nЗдесь: каждую секунду выводим «Осталось n» и уменьшаем `n`. На нуле — стоп.", focus: [[3, 9], [3, 3], [6, 8]], id: 'interval', type: 'theory', tag: 'setInterval', section: 'setInterval', title: 'setInterval — <em>повторять</em>', lead: 'Каждые N миллисекунд, пока не остановим.', minutes: 2,
        code: 'let n = 3;\n\nconst id = setInterval(() => {\n  console.log("Осталось " + n);\n  n--;\n  if (n === 0) {\n    clearInterval(id);    // стоп!\n  }\n}, 1000);',
        items: [['Повтор', 'Функция вызывается снова и снова через 1000 мс.', 'setInterval — интервал'], ['id', '`setInterval` возвращает номер — по нему останавливаем.', 'timer id — номер таймера'], ['Остановить', 'Без `clearInterval(id)` интервал работает вечно.', 'clearInterval — остановить']],
        notes: 'Часы, обратный отсчёт, слайдер — всё это setInterval.' },
      { self: "Тот же отсчёт на ленте времени. Справа — часы и ось времени: полоса заполняется, пока идёт ожидание, а строка появляется в консоли ровно в свой момент.\n\nНажимайте «Дальше» и до нажатия угадывайте: что появится в консоли и когда?", type: 'timeline', demo: 'interval', steps: 6, tag: 'лента времени', section: 'setInterval', title: 'setInterval — <em>на ленте времени</em>', lead: 'Когда появляется каждая строка? Смотрите на часы.', minutes: 2, notes: 'Главное: «Отсчёт пошёл» — в 0 мс, раньше первого тика, хотя в коде ниже. Спросите перед шагом 6: «что было бы без clearInterval?»' },
      { self: "Напишите сами в VS Code: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой» — строки появятся раз в секунду. Потом откройте решение.", type: 'try', tag: 'пропуски', section: 'setInterval', title: 'Заполните пропуски: <em>отсчёт</em>', lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: 'let n = 3;', task: 'Каждые 1000 мс выводите `n` и уменьшайте его. Когда `n` станет 0 — остановите интервал.',
        how: 'const id = setInterval(() => {\n  console.log(n);\n  n--;\n  if (n === 0) ___(___);\n}, ___);', answer: 'const id = setInterval(() => {\n  console.log(n);\n  n--;\n  if (n === 0) clearInterval(id);\n}, 1000);', expect: ['3', '2', '1'], lines: [['const id = setInterval(…)', 'запоминаем номер интервала.'], ['n--', 'каждую секунду: 3, 2, 1.'], ['clearInterval(id)', 'на нуле — стоп, «0» уже не выводится.']], notes: 'Спросите: «что будет без clearInterval?» → 0, -1, -2… без конца.' },

      // ── Promise
      { self: "Новое: `Promise` — обещание результата. Запись ещё не объясняли: подумайте, что получится, и только потом откройте карточку.", type: 'guess', demo: 'promise', tag: 'как думаете', section: 'Promise', title: 'Как думаете: <em>обещание</em>', lead: 'resolve — «готово», reject — «не вышло». Сначала свой вариант, потом ответ.', minutes: 2, notes: 'Аналогия перед открытием: номерок в кафе — кофе ещё нет, но его обещали.' },
      { self: "`Promise` — объект, в котором результат появится потом. Или ошибка.\n\nВнутри обещания два выхода: `resolve(значение)` — «готово, вот результат», `reject(ошибка)` — «не вышло».\n\nСнаружи: `.then(…)` — что сделать с результатом, `.catch(…)` — что сделать с ошибкой. Пока ничего не случилось, обещание в состоянии «ожидание» (pending).", focus: [[1, 7], [3, 6], [9, 11]], id: 'promise', type: 'theory', tag: 'Promise', section: 'Promise', title: 'Promise — <em>обещание</em>', lead: 'Объект, в котором результат появится потом. Или ошибка.', minutes: 3,
        code: 'const order = new Promise((resolve, reject) => {\n  const ok = true;\n  setTimeout(() => {\n    if (ok) resolve("Латте");\n    else reject(new Error("Молоко кончилось"));\n  }, 1000);\n});\n\norder\n  .then((drink) => console.log("Получили: " + drink))\n  .catch((err) => console.log("Ошибка: " + err.message));',
        items: [['3 состояния', 'pending — ждём, fulfilled — выполнено, rejected — ошибка.', 'Promise states — состояния'], ['resolve / reject', 'Внутри обещания: «готово, вот результат» или «не вышло».', 'resolve · reject'], ['then / catch', 'Снаружи: что делать с результатом и что — с ошибкой.', 'then · catch']],
        notes: 'Аналогия: номерок в кафе. Либо выдадут кофе (resolve), либо скажут «закончилось» (reject).' },
      { self: "Обещание — как номерок в кафе: кофе ещё нет, но его обещали. Через секунду будет одно из двух: выполнено (`resolve`) или отклонено (`reject`).\n\nПереключайте сверху «кофе есть» и «молока нет», нажимайте «Дальше» и до нажатия угадывайте: что сработает — `then` или `catch`?", type: 'ticket', steps: 3, tag: 'номерок', section: 'Promise', title: 'Promise — <em>номерок</em>', lead: 'Одно обещание, два исхода. Что сработает — then или catch?', minutes: 3, notes: 'Пройдите оба варианта. Перед последним шагом спрашивайте: «then или catch?» Потом спросите: «а что выведет console.log(order) в первую секунду?» → Promise {<pending>}.' },
      { self: "Напишите сами в VS Code: перепишите функцию, заполните заготовку и сверьте консоль с «Проверкой» (строка появится через секунду). Потом откройте решение.", type: 'try', tag: 'пропуски', section: 'Promise', title: 'Заполните пропуски: <em>чай</em>', lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: 'function makeTea() {\n  return new Promise((resolve) => {\n    setTimeout(() => resolve("Чай"), 1000);\n  });\n}', task: 'Вызовите `makeTea()` и, когда обещание выполнится, выведите «Получили: Чай».',
        how: 'makeTea().___((drink) => {\n  console.log("Получили: " + ___);\n});', answer: 'makeTea().then((drink) => {\n  console.log("Получили: " + drink);\n});', expect: ['Получили: Чай'], lines: [['makeTea()', 'возвращает обещание — чая ещё нет.'], ['.then((drink) => …)', 'когда `resolve("Чай")` сработает, `drink` = «Чай».'], ['console.log(…)', 'через секунду: «Получили: Чай».']], notes: 'Спросите: «а если написать `console.log(makeTea())`?» → Promise {<pending>}.' },

      // ── async / await
      { self: "Новое: `async` и `await` — ждать обещание так, будто это обычный код сверху вниз. Подумайте, что получится, и только потом откройте карточку.", type: 'guess', demo: 'await', tag: 'как думаете', section: 'async / await', title: 'Как думаете: <em>await</em>', lead: 'await — «дождись». Кого он заставляет ждать? Сначала свой вариант, потом ответ.', minutes: 2, notes: 'Первая карточка — главная: ждёт только функция, код снаружи идёт дальше.' },
      { self: "`async` перед функцией разрешает внутри писать `await`. `await обещание` — пауза внутри функции, пока обещание не выполнится, и сразу его значение.\n\n`wait(ms)` — помощник: обещание, которое выполнится через `ms` миллисекунд.\n\nЖдёт только сама функция: код снаружи не стоит, поэтому «Можно занять столик» выводится раньше, чем «Подано!».", focus: [[3, 7], [5, 5], [9, 14]], id: 'await', type: 'theory', tag: 'async / await', section: 'async / await', title: 'async / await — <em>ждём красиво</em>', lead: 'То же самое, но читается сверху вниз, как обычный код.', minutes: 3,
        code: WAIT + '\n\nasync function serve() {\n  console.log("Готовим…");\n  await wait(2000);           // пауза ВНУТРИ функции\n  console.log("Подано!");\n}\n\nserve();\nconsole.log("Можно занять столик");\n\n// Готовим…\n// Можно занять столик\n// (через 2 с) Подано!',
        items: [['async', 'Перед функцией. Такая функция всегда возвращает Promise.', 'async function — асинхронная функция'], ['await', 'Ждёт Promise и отдаёт его результат. Только внутри `async`.', 'await — дождаться'], ['Ждёт только функция', 'Код снаружи не стоит — «Можно занять столик» выводится сразу.', 'non-blocking — не блокирует']],
        notes: 'await — это «.then», записанный по-человечески. Функция wait — стандартный помощник, пусть запомнят.' },
      { self: "`serve` на ленте времени. Две дорожки: сама функция и код снаружи. Смотрите: пока `serve` стоит на паузе, код снаружи уже выполнился.\n\nНажимайте «Дальше» и угадывайте: какая строка появится следующей?", type: 'timeline', demo: 'await', steps: 5, tag: 'пауза await', section: 'async / await', title: 'await — <em>кто ждёт?</em>', lead: 'На паузе только функция. Код снаружи идёт дальше.', minutes: 2, notes: 'Покажите пальцем: полоса — только у serve(). Код снаружи — точка в 0 мс.' },
      { self: "Напишите сами в VS Code: перепишите `wait`, заполните заготовку и сверьте консоль с «Проверкой». Потом откройте решение.", type: 'try', tag: 'пропуски', section: 'async / await', title: 'Заполните пропуски: <em>подача</em>', lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: WAIT, task: 'Функция `serve` выводит «Готовим…», ждёт 2000 мс и выводит «Подано!». Вызовите её.',
        how: '___ function serve() {\n  console.log("Готовим…");\n  ___ wait(___);\n  console.log("Подано!");\n}\nserve();', answer: 'async function serve() {\n  console.log("Готовим…");\n  await wait(2000);\n  console.log("Подано!");\n}\nserve();', expect: ['Готовим…', 'Подано!'], lines: [['async function serve()', 'без `async` нельзя писать `await` — будет SyntaxError.'], ['await wait(2000)', 'пауза внутри функции на 2 секунды.'], ['«Подано!»', 'появляется через 2 с после «Готовим…».']], notes: 'Спросите: «что будет без await?» → «Подано!» сразу.' },
      { self: "Проверьте себя: обычные строки и `async`-функция с `await`. Что выведется сразу, а что — после паузы?", type: 'quiz', vote: true, tag: 'проверка', section: 'async / await', title: 'Кто <em>ждёт</em>?', lead: 'Пауза даже на 0 мс — всё равно пауза.', minutes: 2,
        code: WAIT + '\nasync function f() {\n  console.log("B");\n  await wait(0);\n  console.log("D");\n}\nconsole.log("A");\nf();\nconsole.log("C");', question: 'В каком порядке?', choices: ['A B C D', 'A B D C', 'A C B D', 'B D A C'], correct: 0,
        explain: 'A — обычная строка. `f()` сразу выводит B и на `await` встаёт на паузу. Снаружи код идёт дальше — C. После паузы — D.', notes: 'Голосование с устройств. Если разброс — проговорите: до `await` функция идёт как обычно.' },

      // ── ошибки и Promise.all
      { self: "Последнее: как ловить ошибки и как ждать несколько дел сразу. Подумайте, что получится, и только потом откройте карточку.", type: 'guess', demo: 'errors', tag: 'как думаете', section: 'Ошибки и all', title: 'Как думаете: <em>ошибки</em>', lead: 'try — попробовать, catch — поймать ошибку. Сначала свой вариант, потом ответ.', minutes: 2, notes: 'Подсказка: «после ошибки код в try продолжается?» — нет.' },
      { self: "С `await` ошибки ловят как в обычном коде: `try { … } catch (err) { … }`.\n\nЕсли внутри `try` случилась ошибка или обещание отклонено (`reject`, `throw`), код сразу прыгает в `catch`, а в `err.message` — текст ошибки.\n\n`finally` выполняется в любом случае — и при успехе, и при ошибке: например, спрятать спиннер загрузки.", focus: [[3, 11], [12, 13], [14, 16]], id: 'errors', type: 'theory', tag: 'ошибки', section: 'Ошибки и all', title: 'try / catch — <em>ловим ошибки</em>', lead: 'С await ошибки ловим как в обычном коде.', minutes: 3,
        code: WAIT + '\n\nasync function pay(sum) {\n  await wait(500);\n  if (sum < 250) throw new Error("Не хватает денег");\n  return "Оплачено";\n}\n\nasync function checkout() {\n  try {\n    console.log(await pay(100));\n  } catch (err) {\n    console.log("Ошибка: " + err.message);\n  } finally {\n    console.log("Касса свободна");\n  }\n}\ncheckout();',
        rules: { allow: ['code'], why: 'try, catch и finally — одна конструкция, делить нельзя' },
        items: [['try', 'Пробуем. `throw` внутри `pay` — это reject: сразу прыгаем в `catch`.', 'try — попытка'], ['catch', 'Получает ошибку. `err.message` — её текст.', 'catch — поймать'], ['finally', 'Выполнится в любом случае: спрятать спиннер, освободить кнопку.', 'finally — в конце']],
        notes: 'throw внутри async-функции = reject обещания.' },
      { self: "Два способа приготовить обед. Сверху переключатель: «по очереди» — два `await` подряд, «вместе» — `Promise.all`.\n\nПройдите оба и сравните часы в конце: по очереди время складывается, вместе — равно самому долгому.", type: 'timeline', demo: 'all', steps: 4, tag: 'Promise.all', section: 'Ошибки и all', title: 'Promise.all — <em>всё сразу</em>', lead: 'По очереди — 4 секунды. Вместе — 3. Почему?', minutes: 3, notes: 'Сначала «по очереди» до конца, потом «Promise.all». Спросите до переключения: «а сколько будет вместе?»' },
      { self: "Напишите сами в VS Code: перепишите `pay`, заполните заготовку и сверьте консоль с «Проверкой». Потом откройте решение.", type: 'try', tag: 'пропуски', section: 'Ошибки и all', title: 'Заполните пропуски: <em>оплата</em>', lead: 'Скажите, что вписать вместо каждого ___ и что выведет консоль. Потом откроем решение.', minutes: 2,
        code: 'function pay(sum) {\n  return new Promise((resolve, reject) => {\n    if (sum < 250) reject(new Error("Мало денег"));\n    else resolve("Оплачено");\n  });\n}', task: 'В `checkout` дождитесь `pay(100)`. Ошибку выведите как «Ошибка: …», а «Касса свободна» — в любом случае.',
        how: 'async function checkout() {\n  ___ {\n    console.log(await pay(100));\n  } ___ (err) {\n    console.log("Ошибка: " + err.___);\n  } ___ {\n    console.log("Касса свободна");\n  }\n}\ncheckout();', answer: 'async function checkout() {\n  try {\n    console.log(await pay(100));\n  } catch (err) {\n    console.log("Ошибка: " + err.message);\n  } finally {\n    console.log("Касса свободна");\n  }\n}\ncheckout();', expect: ['Ошибка: Мало денег', 'Касса свободна'], lines: [['try { … await pay(100) }', '100 меньше 250 — обещание отклонено.'], ['catch (err)', 'ловит ошибку: «Ошибка: Мало денег».'], ['finally', 'выполняется всегда: «Касса свободна».']], notes: 'Спросите: «а что выведется при pay(300)?» → Оплачено, Касса свободна.' },

      { self: "Шесть типичных ошибок с ожиданием. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { self: "В классе этот код пишет преподаватель на экране, а группа подсказывает. Сделайте его сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. В `script.js` есть только задание в комментариях: код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сравните вывод с «Проверкой». «Проверка через 2 с» — строка появится позже, после всех обычных.", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>заказ с ожиданием</em>', lead: 'Пишет преподаватель, вы подсказываете: что писать и когда появится строка — сразу или позже.', minutes: 15, notes: 'Пишете вы, группа смотрит. Перед каждым шагом: «что пишем?» и «строка появится сразу или потом?» — потом F5. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. Потом тест урока (5 минут) — по его ошибкам соберите разминку следующего урока. Дальше — самостоятельная до конца урока. Домашка: имитация загрузки.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Самостоятельная практика: запуск ракеты — отсчёт, проверки систем и старт. Перед каждым шагом спросите себя: эта строка появится сразу или потом?\n\nПодсказки «Как:» есть только в первых шагах — дальше пишите сами. После каждого шага сравнивайте вывод в консоли со строками «Проверка».", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>запуск ракеты</em>', lead: 'Отсчёт, проверки систем и старт.', minutes: 12, notes: 'После теста — до конца урока. Спрашивайте: «эта строка появится сразу или потом?» Не успели — доделывают дома.' },
    ],

    bugs: [
      { title: 'Напиток — undefined', problem: 'Хотели через секунду вывести «Латте», а сразу вывелось undefined.', ask: 'Когда выполнилась строка с console.log?', task: 'Через секунду вывести «Латте».', got: 'Сразу undefined.', bad: 'let drink;\nsetTimeout(() => drink = "Латте", 1000);\nconsole.log(drink);\n// undefined', good: 'setTimeout(() => {\n  const drink = "Латте";\n  console.log(drink);\n}, 1000);', why: 'Код после setTimeout выполняется сразу — значения ещё нет. Работаем с ним внутри функции (или через await).' },
      { title: '«Готово» сразу', problem: 'Хотели вывести «Готово» через секунду, а оно вывелось сразу.', ask: 'Что передали в setTimeout?', task: '«Готово» через секунду.', got: '«Готово» вывелось сразу.', bad: 'setTimeout(console.log("Готово"), 1000);\n// выводит сразу', good: 'setTimeout(() => console.log("Готово"), 1000);', why: 'Нужно передать ФУНКЦИЮ. `console.log(…)` со скобками выполнился сразу, а в setTimeout ушёл undefined.' },
      { title: 'Код не запускается', problem: 'Хотели подождать секунду внутри функции, а код не запустился: SyntaxError.', ask: 'Чего не хватает функции?', task: 'Подождать секунду внутри функции.', got: 'SyntaxError.', bad: WAIT + '\nfunction load() {\n  await wait(1000);\n}\n// SyntaxError', good: WAIT + '\nasync function load() {\n  await wait(1000);\n}', why: '`await` работает только внутри функции с `async`.' },
      { title: 'Имя — undefined', problem: 'Хотели загрузить пользователя и вывести имя, а вывелось undefined.', ask: 'Что лежит в user без await?', task: 'Загрузить пользователя и вывести имя.', got: 'undefined.', bad: 'const loadUser = () => new Promise((r) => r({ name: "Айдай" }));\nasync function show() {\n  const user = loadUser();\n  console.log(user.name);\n}\nshow();\n// undefined', good: 'const loadUser = () => new Promise((r) => r({ name: "Айдай" }));\nasync function show() {\n  const user = await loadUser();\n  console.log(user.name);\n}\nshow();\n// Айдай', why: 'Без await в переменной Promise, а не данные. У Promise нет name.' },
      { title: 'Счёт ушёл в минус', problem: 'Хотели обратный отсчёт до нуля, а пошло -1, -2, -3… без конца.', ask: 'Как остановить интервал?', task: 'Обратный отсчёт до нуля и стоп.', got: '-1, -2, -3… без конца.', bad: 'let n = 3;\nsetInterval(() => {\n  n--;\n  console.log(n);\n}, 1000);\n// 2, 1, 0, -1, -2…', good: 'let n = 3;\nconst id = setInterval(() => {\n  n--;\n  console.log(n);\n  if (n === 0) clearInterval(id);\n}, 1000);\n// 2, 1, 0', why: 'Интервал работает вечно, пока не вызовем `clearInterval(id)`.' },
      { title: 'Красная ошибка', problem: 'Если загрузка не удалась, хотели показать сообщение, а в консоли красная «Uncaught (in promise) Error».', ask: 'Где ловят ошибку Promise?', task: 'Если загрузка не удалась — показать сообщение.', got: 'Uncaught (in promise) Error.', bad: 'const loadPosts = () => new Promise((resolve, reject) => {\n  reject(new Error("Сервер недоступен"));\n});\nloadPosts();\n// Uncaught (in promise) Error', good: 'const loadPosts = () => new Promise((resolve, reject) => {\n  reject(new Error("Сервер недоступен"));\n});\nasync function show() {\n  try {\n    await loadPosts();\n  } catch (e) {\n    console.log(e.message);\n  }\n}\nshow();', why: 'Отклонённый Promise без catch — красная ошибка. Ловим `.catch` или `try/catch`.' },
    ],

    practice: {
      joint: {
        title: 'Заказ в кафе с ожиданием', files: 'index.html · script.js',
        tasks: [
          ['Кофе позже', 'setTimeout', 'НОВОЕ'],
          ['Ноль секунд', 'setTimeout(fn, 0)', 'порядок'],
          ['Отсчёт', 'setInterval + clear', 'НОВОЕ'],
          ['Обещание', 'new Promise + then', 'НОВОЕ'],
          ['Отказ', 'reject + catch', 'НОВОЕ'],
          ['Подача', 'async / await', 'НОВОЕ'],
          ['Оплата', 'try / catch', 'НОВОЕ'],
          ['Обед', 'Promise.all', 'параллельно'],
        ],
      },
      solo: {
        title: 'Запуск ракеты', files: 'index.html · script.js',
        tasks: [
          ['Старт', 'setTimeout', 'позже'],
          ['Отсчёт', 'setInterval', 'повтор'],
          ['Топливо', 'Promise + then', 'resolve'],
          ['Погода', 'reject + catch', 'ошибка'],
          ['Полёт', 'async / await', 'пауза'],
          ['Перенос', 'try / catch', 'ошибка'],
          ['Системы', 'Promise.all', 'параллельно'],
          ['Ступени', 'await подряд', 'последовательно'],
        ],
      },
    },

    glossary: [
      ['Асинхронный', 'asynchronous', '«асинхронный», «асинк»', 'setTimeout'],
      ['Задержка', 'delay', '«задержка», «таймаут»', 'setTimeout(fn, 1000)'],
      ['Интервал', 'interval', '«интервал»', 'setInterval(fn, 500)'],
      ['Цикл событий', 'event loop', '«ивент луп»', 'стек → очередь'],
      ['Стек вызовов', 'call stack', '«колл стек»', 'что выполняется'],
      ['Очередь задач', 'callback queue', '«очередь»', 'ждут стек'],
      ['Обещание', 'Promise', '«промис»', 'new Promise(…)'],
      ['Выполнить', 'resolve', '«резолв»', 'resolve("Латте")'],
      ['Отклонить', 'reject', '«реджект»', 'reject(new Error())'],
      ['В ожидании', 'pending', '«пендинг»', 'Promise {<pending>}'],
      ['Асинхронная функция', 'async function', '«асинк функция»', 'async function f()'],
      ['Дождаться', 'await', '«эвейт»', 'await wait(1000)'],
      ['Обработка ошибок', 'try / catch', '«трай кэтч»', 'catch (err)'],
      ['Все сразу', 'Promise.all', '«промис ол»', 'Promise.all([…])'],
    ],

    summary: [
      ['setTimeout', 'позже', ['`setTimeout(() => …, 1000)` — через 1 с.', 'Код ниже выполняется сразу.', '`clearTimeout(id)` — отменить.']],
      ['setInterval', 'повторять', ['`const id = setInterval(fn, 500)`.', 'Каждые 500 мс, пока не остановим.', '`clearInterval(id)`.']],
      ['Цикл событий', 'event loop', ['JS выполняет весь обычный код.', 'Готовые таймеры ждут в очереди.', 'Стек пуст → берём из очереди.']],
      ['Promise', 'обещание', ['`new Promise((resolve, reject) => …)`.', '`.then(значение => …)`.', '`.catch(ошибка => …)`.']],
      ['async / await', 'ждать', ['`async function f()` — возвращает Promise.', '`await p` — результат Promise.', 'await — только внутри async.']],
      ['Ошибки и все сразу', 'try · all', ['`try { await … } catch (e) { e.message }`.', '`finally` — в любом случае.', '`Promise.all([...])` — ждёт самого долгого.']],
    ],
    exceptions: [
      'Асинхронный вывод всегда идёт ПОСЛЕ всего обычного кода.',
      '`setTimeout(fn, 0)` — не «сразу», а «после текущего кода».',
      'В setTimeout передаём функцию, а не результат вызова.',
      'Без `clearInterval` интервал не остановится никогда.',
      '`await` вне `async`-функции — SyntaxError.',
      'Забыли `await` — в переменной Promise, а не данные.',
      'async-функция всегда возвращает Promise, даже `return 5`.',
      'Reject без `catch` — Uncaught (in promise).',
      '`throw` внутри async = reject.',
      '`Promise.all` падает, если упал хотя бы один.',
    ],
  };
})();
