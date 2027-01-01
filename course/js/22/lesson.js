/* JavaScript #22. Асинхронность: setTimeout, Promise, async/await */
(() => {
  const LOOP_CODE = 'console.log("1. Заказ принят");\n\nsetTimeout(() => {\n  console.log("3. Кофе готов");\n}, 2000);\n\nconsole.log("2. Ждём…");';
  const LOOP = [
    { line: 1, stack: ['console.log("1. …")'], api: [], queue: [], logs: ['1. Заказ принят'], say: 'Обычная строка выполняется сразу: «1. Заказ принят».' },
    { line: [3, 4, 5], stack: ['setTimeout(…)'], api: ['⏱ 2000 мс → кофе'], queue: [], logs: ['1. Заказ принят'], say: '`setTimeout` сам не ждёт. Он отдаёт функцию браузеру со словами «напомни через 2 секунды» и сразу идёт дальше.', term: 'timer — таймер браузера' },
    { line: 7, stack: ['console.log("2. …")'], api: ['⏱ идёт…'], queue: [], logs: ['1. Заказ принят', '2. Ждём…'], say: 'Пока браузер считает время, обычный код идёт дальше: «2. Ждём…».', term: 'non-blocking — не замирает' },
    { line: [], stack: [], api: ['⏱ 2000 мс прошло'], queue: ['() => кофе'], logs: ['1. Заказ принят', '2. Ждём…'], say: 'Прошло 2 секунды. Функция встаёт в очередь: она выполнится, когда обычный код закончится.', term: 'queue — очередь' },
    { line: 4, stack: ['() => кофе'], api: [], queue: [], logs: ['1. Заказ принят', '2. Ждём…', '3. Кофе готов'], say: 'Обычный код закончился, и функция из очереди выполняется: «3. Кофе готов».', term: 'event loop — цикл событий: берёт функцию из очереди, когда код свободен' },
  ];
  const WAIT = 'const wait = (ms) =>\n  new Promise((resolve) => setTimeout(resolve, ms));'; // две строки: одной длинной код в окне мельчал

  // Лента времени: полоса — ожидание (таймер, await), точка — мгновенное действие; logs — [мс, строка], n — сколько строк уже в консоли
  const TL = {
    interval: {
      code: 'let count = 3;\n\nconst timer = setInterval(() => {\n  console.log(count);\n  count--;\n  if (count === 0) clearInterval(timer);\n}, 1000);\n\nconsole.log("Отсчёт пошёл");',
      total: 4000,
      tracks: [
        { name: 'обычный код', bars: [{ from: 0, to: 0, label: 'сразу' }] },
        { name: 'интервал', bars: [{ from: 0, to: 1000, label: 'повтор 1' }, { from: 1000, to: 2000, label: 'повтор 2' }, { from: 2000, to: 3000, label: 'повтор 3' }] },
      ],
      logs: [[0, 'Отсчёт пошёл'], [1000, '3'], [2000, '2'], [3000, '1']],
      steps: [
        { t: 0, line: [3, 7], n: 0, say: '0 мс. Запустили интервал: браузер будет вызывать функцию каждую секунду. Обычный код не ждёт.', term: 'setInterval — повторять' },
        { t: 0, line: 9, n: 1, say: 'Всё ещё 0 мс: «Отсчёт пошёл» выводится сразу. В коде эта строка ниже, а в консоли раньше всех.' },
        { t: 1000, line: [4, 5], n: 2, say: '1 секунда, первый повтор: вывели 3, `count` стало 2.' },
        { t: 2000, line: [4, 5], n: 3, say: '2 секунды, второй повтор: вывели 2, `count` стало 1.' },
        { t: 3000, line: 6, n: 4, say: '3 секунды, третий повтор: вывели 1, `count` стало 0, и `clearInterval(timer)` остановил повторы.', term: 'clearInterval — остановить' },
        { t: 4000, line: [], n: 4, say: '4 секунды, тишина: интервал остановлен. Без `clearInterval` счёт шёл бы дальше: 0, -1, -2…' },
      ],
    },
    await: {
      code: WAIT + '\n\nasync function serve() {\n  console.log("Готовим…");\n  await wait(2000);\n  console.log("Подано!");\n}\n\nserve();\nconsole.log("Можно занять столик");',
      total: 2500, tick: 500,
      tracks: [
        { name: 'serve()', bars: [{ from: 0, to: 2000, label: 'пауза 2 с: await' }] },
        { name: 'обычный код', bars: [{ from: 0, to: 0, label: 'сразу' }] },
      ],
      logs: [[0, 'Готовим…'], [0, 'Можно занять столик'], [2000, 'Подано!']],
      steps: [
        { t: 0, line: [10, 5], n: 1, say: '0 мс. Вызвали `serve()`, и она начинает работать: «Готовим…».' },
        { t: 0, line: 6, n: 1, say: '`await wait(2000)` ставит паузу на 2 секунды. Но на паузе только `serve`, остальной код не ждёт.', term: 'await — дождаться' },
        { t: 0, line: 11, n: 2, say: 'Всё ещё 0 мс: строка после `serve()` выполняется сразу, «Можно занять столик».', term: 'non-blocking — не замирает' },
        { t: 1000, line: 6, n: 2, say: '1 секунда. `serve` на паузе, а весь обычный код уже закончился.' },
        { t: 2000, line: 7, n: 3, say: '2 секунды. Пауза закончилась, и `serve` продолжает со следующей строки: «Подано!».' },
      ],
    },
    all: {
      variants: [
        {
          label: 'по очереди: два await',
          code: 'const cook = (name, ms) => wait(ms).then(() => name);\n\nasync function lunch() {\n  const plov = await cook("Плов", 3000);\n  const tea = await cook("Чай", 1000);\n  console.log(plov + " + " + tea);\n}\nlunch();',
          total: 4500,
          tracks: [{ name: 'Плов', bars: [{ from: 0, to: 3000, label: '3 с' }] }, { name: 'Чай', bars: [{ from: 3000, to: 4000, label: '1 с' }] }],
          logs: [[4000, 'Плов + Чай']],
          steps: [
            { t: 0, line: 4, n: 0, say: '0 мс. Ставим плов и ждём его (`await`). Чай пока даже не начали.' },
            { t: 3000, line: 5, n: 0, say: '3 секунды. Плов готов, и только теперь ставим чай.' },
            { t: 4000, line: 6, n: 1, say: '4 секунды. Чай готов: «Плов + Чай».' },
            { t: 4500, line: [], n: 1, say: 'По очереди время складывается: 3 + 1 = 4 секунды. Теперь нажмите сверху «вместе».' },
          ],
        },
        {
          label: 'вместе: Promise.all',
          code: 'const cook = (name, ms) => wait(ms).then(() => name);\n\nasync function lunch() {\n  const [plov, tea] = await Promise.all([\n    cook("Плов", 3000),\n    cook("Чай", 1000),\n  ]);\n  console.log(plov + " + " + tea);\n}\nlunch();',
          total: 4500,
          tracks: [{ name: 'Плов', bars: [{ from: 0, to: 3000, label: '3 с' }] }, { name: 'Чай', bars: [{ from: 0, to: 1000, label: '1 с' }] }],
          logs: [[3000, 'Плов + Чай']],
          steps: [
            { t: 0, line: [4, 7], n: 0, say: '0 мс. `Promise.all` ставит плов и чай одновременно.', term: 'parallel — параллельно, одновременно' },
            { t: 1000, line: 6, n: 0, say: '1 секунда. Чай готов, но `Promise.all` ждёт, пока будет готово всё.' },
            { t: 3000, line: 8, n: 1, say: '3 секунды. Плов готов, значит готово всё: «Плов + Чай». Результаты идут в том же порядке, что в скобках.' },
            { t: 4500, line: [], n: 1, say: 'Вместе выходит столько, сколько самое долгое: 3 секунды, а не 4. Так сайт грузит профиль и ленту одновременно.', term: 'Promise.all — ждать всех сразу' },
          ],
        },
      ],
    },
  };


  // Номерок: одно обещание, два исхода
  const TICKET_CODE = (ok) => 'const ok = ' + ok + ';\n\nconst order = new Promise((resolve, reject) => {\n  setTimeout(() => {\n    if (ok) resolve("Латте");\n    else reject(new Error("Молоко кончилось"));\n  }, 1000);\n});\n\norder\n  .then((drink) => console.log("Получили: " + drink))\n  .catch((error) => console.log("Ошибка: " + error.message));';
  const TICKET = {
    steps: 3,
    terms: ['pending — ожидание', 'resolve — выполнить обещание', 'reject — отклонить обещание'],
    ok: { code: TICKET_CODE(true), lines: [[3, 8], 5, 11], log: 'Получили: Латте',
      say: ['Заказали кофе и получили номерок. Это и есть обещание: кофе пока нет. `then` и `catch` записаны и ждут ответа.', 'Прошла 1 секунда, кофе есть (`ok` = true), вызвали `resolve("Латте")`: обещание выполнено.', 'Обещание выполнено, поэтому срабатывает `then` и получает «Латте». `catch` пропущен.'] },
    fail: { code: TICKET_CODE(false), lines: [[3, 8], 6, 12], log: 'Ошибка: Молоко кончилось',
      say: ['Тот же номерок: ждём. Пока неизвестно, будет кофе или нет.', 'Прошла 1 секунда, молока нет (`ok` = false), вызвали `reject(…)`: обещание отклонено.', 'Обещание отклонено, поэтому `then` пропущен и срабатывает `catch`: «Ошибка: Молоко кончилось».'] },
  };

  window.LESSON = {
    track: 'js', n: 22, title: 'Асинхронность: setTimeout, Promise, async/await', standard: 2,
    timeline: TL, ticket: TICKET, // данные лент времени и номерка — для views и теста tests/lesson/async-timeline.test.js
    methods: ['setTimeout', 'setInterval', 'Promise', 'then', 'catch', 'async', 'await'],
    materials: {
      joint: { title: 'Практика: заказ в кафе с ожиданием', files: ['script.js', 'index.html'] },
      solo: { title: 'Дополнительно: запуск ракеты', files: ['script.js', 'index.html'] },
      homework: { title: 'Домашнее задание: имитация загрузки', files: ['script.js', 'index.html'] },
    },
    platform: {
      homework: `«Имитация загрузки»

Вы делаете то, что происходит в приложении, пока оно загружается: баннер, полоска прогресса, ответы сервера, отправка фото и понятные сообщения вместо красных ошибок. Сервер ненастоящий, вместо него таймеры.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html в браузере. Консоль: F12 → Console.
3. В script.js 9 шагов и один бонус. В каждом шаге:
   «Что:» что сделать и что вывести;
   «Проверка:» что должно появиться в консоли. «Проверка через 2 с» значит, что строка появится позже, после всех обычных.
   В шагах 1, 3, 4, 6 и 8 тема новая, там есть «Как:»: заготовка, вместо ___ впишите своё.
   В остальных шагах заготовки нет: пишете сами.
4. Код пишите под заголовком шага. После шага: Ctrl+S → F5 → подождите 5 секунд → сверьте с «Проверкой».

Что нужно сделать (9 шагов):
• показать баннер через секунду и отменить ненужную подсказку: setTimeout и clearTimeout;
• полоска загрузки до 100% и вовремя остановиться: setInterval и clearInterval;
• функция load вместо сервера: своё обещание и then;
• отправить фото, а слишком большое отклонить: reject и catch;
• дождаться профиля: async и await;
• убрать спиннер при любом исходе: try / catch / finally;
• загрузить друзей и посты одновременно: Promise.all;
• посчитать популярные фото.

Бонус по желанию. В конце файла письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Асинхронность<br><span>в JavaScript</span>',
      sub: 'Асинхронно значит «не дожидаясь». Долгое дело (таймер, ответ сервера) идёт само, а программа тем временем делает остальное. Как в кафе: взяли номерок и сели за столик.',
      goals: [
        ['Отложить действие на пару секунд', 'timeout', "`setTimeout` выполнит функцию позже, остальной код не ждёт"],
        ['Повторять действие каждую секунду', 'interval', "`setInterval` повторяет, `clearInterval(timer)` останавливает"],
        ['Обработать успех и ошибку обещания', 'promise', "Обещание выполнено: сработает `then`, отклонено: `catch`"],
        ['Подождать результат внутри функции', 'await', "`await` достаёт результат обещания внутри `async` функции"],
        ['Поймать ошибку асинхронного кода', 'errors', "`try` / `catch` ловит ошибку, `finally` выполнится всегда"],
      ],
    },
    end: {
      next: 'запросы к серверу через fetch: те же await и try / catch, но с настоящими данными.',
    },

    views: {
      // Цикл событий: стек, таймеры браузера, очередь, консоль
      loop(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, LOOP.length - 1)), t = LOOP[i];
        const box = (title, sub, items, cls) => '<div class="el-box ' + cls + '"><div class="el-head"><b>' + title + '</b><span>' + sub + '</span></div><div class="el-items">' + (items.length ? items.map((x) => '<div class="el-item">' + h.hlJS(x) + '</div>').join('') : '<div class="el-empty">пусто</div>') + '</div></div>';
        return '<div class="pair el-pair"><div class="pane left"><div class="pane-heading"><span>script.js</span><span>Шаг ' + (i + 1) + ' / ' + LOOP.length + '</span></div>' + h.codeWindow(LOOP_CODE, { active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, LOOP.length) + '</div>'
          + '<div class="pane right"><div class="el-grid">' + box('Сейчас', 'выполняется', t.stack, 'stack') + box('Браузер', 'считает время', t.api, 'api') + box('Очередь', 'ждут, когда освободится', t.queue, 'queue')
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
        return '<div class="pair tl-pair"><div class="pane left"><div class="pane-heading"><span>script.js</span><span>Шаг ' + (i + 1) + ' / ' + V.steps.length + '</span></div>' + picks + h.codeWindow(V.code, { active: [].concat(t.line || []) }) + h.stepButtons(i, V.steps.length) + '</div>'
          + '<div class="pane right"><div class="tl-clock"><span>прошло</span><b>' + now.toLocaleString('ru-RU') + ' мс</b></div>'
          + '<div class="tl-chart m-keep"><div class="tl-names"><div class="tl-axis-pad"></div>' + names + '</div><div class="tl-plot"><div class="tl-axis">' + ticks.join('') + '</div>' + lanes + '<div class="tl-now" style="left:' + pct(now) + '%"></div></div></div>'
          + '<div class="tl-console"><div class="caps">Console</div>' + logs + '</div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div></div></div>';
      },


      // Номерок: обещание ждёт → выполнено или отклонено → срабатывает then или catch
      ticket(s, st, h) {
        const ok = (st.pick || 0) === 0, V = ok ? TICKET.ok : TICKET.fail;
        const i = Math.max(0, Math.min(st.step || 0, TICKET.steps - 1));
        const state = i === 0 ? ['pending', 'ожидание', '⏳', 'кофе пока нет'] : ok ? ['fulfilled', 'выполнено', '✓', '"Латте"'] : ['rejected', 'отклонено', '✗', 'Error: Молоко кончилось'];
        const cls = i === 0 ? 'wait' : ok ? 'good' : 'bad';
        const handler = (name, on) => '<div class="tk-h ' + (i < 2 ? '' : on ? 'on' : 'off') + '"><code>.' + name + '(…)</code><span>' + (i < 2 ? 'ждёт' : on ? 'сработал' : 'пропущен') + '</span></div>';
        return '<div class="pair tk-pair"><div class="pane left"><div class="pane-heading"><span>script.js</span><span>Шаг ' + (i + 1) + ' / ' + TICKET.steps + '</span></div>'
          + '<div class="tl-picks"><button class="conv-pick ' + (ok ? 'on' : '') + '" data-action="conv" data-value="0">☕ кофе есть</button><button class="conv-pick ' + (ok ? '' : 'on') + '" data-action="conv" data-value="1">🥛 молока нет</button></div>'
          + h.codeWindow(V.code, { active: [].concat(V.lines[i]) }) + h.stepButtons(i, TICKET.steps) + '</div>'
          + '<div class="pane right"><div class="tk-card ' + cls + '"><div class="caps">обещание · номерок</div><div class="tk-state"><i>' + state[2] + '</i><div><b>' + state[1] + '</b><span>' + state[0] + '</span></div></div><div class="tk-value">' + h.esc(state[3]) + '</div></div>'
          + '<div class="tk-hs">' + handler('then', ok) + handler('catch', !ok) + '</div>'
          + '<div class="tl-console"><div class="caps">Console</div>' + (i === 2 ? '<div class="tl-log"><span>1000 мс</span><code>' + h.esc(V.log) + '</code></div>' : '<div class="tl-log empty">пока пусто</div>') + '</div>'
          + '<div class="mem-step">' + h.rich(V.say[i]) + h.term(TICKET.terms[i === 0 ? 0 : ok ? 1 : 2]) + '</div></div></div>';
      },
    },

    guess: {
      // угадываем ДО объяснения: у каждой карточки свой вопрос; код — не длиннее 4 строк
      timeout: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['console.log("A");\nsetTimeout(() => console.log("B"), 1000);\nconsole.log("C");', 'A C B', 'string', 'В каком порядке?', '`setTimeout` не ждёт: C выводится сразу, а B только через секунду.'],
          ['setTimeout(() => console.log("чай"), 2000);\nsetTimeout(() => console.log("кофе"), 500);', 'кофе', 'string', 'Что появится первым?', 'Раньше срабатывает таймер с меньшей задержкой: 500 мс раньше 2000.'],
          ['let drink = "нет";\nsetTimeout(() => drink = "латте", 1000);\nconsole.log(drink);', 'нет', 'string', 'Что выведется?', '`console.log(drink)` выполнился сразу, а `drink = "латте"` только через секунду.'],
          ['setTimeout(console.log("Готово"), 1000);', 'сразу', 'string', 'Когда выведется «Готово»?', 'Скобки после `console.log` вызвали его сразу. В `setTimeout` нужно отдать функцию: `() => console.log(…)`.'],
        ],
      },
      interval: {
        prompt: 'что получится?', cols: 2,
        items: [
          ['setInterval(() => console.log("тик"), 1000);', 'без конца', 'error', 'Сколько раз выведется «тик»?', 'Интервал повторяет функцию каждую секунду, пока его не остановят.'],
          ['const timer = setInterval(() => {\n  console.log("тик");\n}, 1000);\nclearInterval(timer);', '0', 'number', 'Сколько раз выведется «тик»?', '`clearInterval(timer)` остановил повторы сразу: ни одной секунды не прошло.'],
          ['const timer = setInterval(() => {\n  console.log("тик");\n}, 1000);\nsetTimeout(() => clearInterval(timer), 3500);', '3 раза', 'number', 'Сколько раз выведется «тик»?', 'Повторы на 1, 2 и 3 секунде. На 3,5 секунды интервал остановили, четвёртого не будет.'],
          ['setTimeout(() => console.log("тик"), 1000);', '1 раз', 'number', 'А так сколько раз?', '`setTimeout` срабатывает один раз. Повторять снова и снова умеет только `setInterval`.'],
        ],
      },
      promise: {
        prompt: 'что получится?', cols: 1,
        items: [
          ['const order = new Promise((resolve) => {\n  resolve("Латте");\n});\norder.then((drink) => console.log(drink));', 'Латте', 'string', 'Что выведется?', '`resolve("Латте")` выполнил обещание, и `then` получил «Латте» в `drink`.'],
          ['const order = new Promise((resolve, reject) => {\n  reject(new Error("Нет молока"));\n});\norder.catch((error) => console.log(error.message));', 'Нет молока', 'string', 'Что выведется?', '`reject` значит «не получилось». Это ловит `catch`, а в `error.message` лежит текст ошибки.'],
        ],
      },
      promise2: {
        prompt: 'что получится?', cols: 1,
        items: [
          ['const order = new Promise((resolve) => {\n  setTimeout(() => resolve("Латте"), 1000);\n});\nconsole.log(order);', 'Promise {<pending>}', 'object', 'Что выведется сразу?', 'Через секунду там будет «Латте», а сейчас обещание ещё ждёт. Так его показывает консоль.'],
          ['const order = new Promise((resolve, reject) => {\n  reject(new Error("Нет молока"));\n});\norder.then((drink) => console.log(drink));', 'красная ошибка', 'error', 'Что будет?', 'Обещание отклонено, а `catch` нет: ошибку никто не поймал. Консоль пишет красным: Uncaught (in promise).'],
        ],
      },
      await: {
        prompt: 'что получится?', cols: 1,
        items: [
          ['// serve() ждёт 1 секунду (await),\n// потом выводит «Подано»\nserve();\nconsole.log("Можно сесть");', 'Можно сесть', 'string', 'Что появится первым?', '`await` ставит на паузу только `serve`. Обычный код идёт дальше, а «Подано» появится через секунду.'],
          ['async function getPrice() {\n  return 250;\n}\nconsole.log(getPrice());', 'Promise', 'object', 'Что выведется?', 'Функция с `async` всегда отдаёт обещание, даже если внутри `return 250`. Достать 250 можно через `await`.'],
        ],
      },
      await2: {
        prompt: 'что получится?', cols: 1,
        items: [
          ['async function showPrice() {\n  const price = await getPrice();\n  console.log(price);\n}', '250', 'number', 'Что выведет showPrice()?', '`await` дождался обещания из `getPrice()` и достал из него 250.'],
          ['function load() {\n  await wait(1000);\n}', 'SyntaxError', 'error', 'Что будет?', '`await` работает только внутри функции с `async`.'],
        ],
      },
      errors: {
        prompt: 'что получится?', cols: 1,
        items: [
          ['try {\n  throw new Error("Сломалось");\n  console.log("Дальше");\n} catch (error) { console.log(error.message); }', 'Сломалось', 'string', 'Что выведется?', '`throw` значит «бросить» ошибку. После него код в `try` дальше не идёт, а сразу прыгает в `catch`. «Дальше» не выводится.'],
          ['try { console.log("Оплачено"); }\ncatch (error) { console.log("Ошибка"); }\nfinally { console.log("Чек"); }', 'Оплачено Чек', 'string', 'Что выведется?', 'Ошибки не было, поэтому `catch` пропущен. `finally` выполняется всегда.'],
        ],
      },
      errors2: {
        prompt: 'что получится?', cols: 1,
        items: [
          ['async function pay() {\n  throw new Error("Мало денег");\n}\npay().catch((error) => console.log(error.message));', 'Мало денег', 'string', 'Что выведется?', '`throw` внутри функции с `async` отклоняет её обещание, как `reject`. Это ловит `catch`.'],
          ['Promise.all([wait(1000), wait(3000)])\n  .then(() => console.log("готово"));', '≈ 3 с', 'number', 'Через сколько «готово»?', '`wait(ms)` это пауза из темы про `await`. `Promise.all` ждёт всех сразу: столько, сколько самое долгое, а не сумму.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): переведён со своего вида 27.11.
    // 23.12: подписи совпадают с рисунками (табло, телефон, табло, редактор), заголовок называет предмет урока, а не Promise
    scene: { main: { steps: [
      { art: 'board', screen: true, title: 'ЗАКАЗЫ', rows: [['№ 12', 'готовится']], label: 'Заказ принят', say: 'Заказали кофе, его готовят 3 минуты. На табло появился наш номер 12, и мы отошли от стойки.' },
      { art: 'table', num: '12', cup: 'empty', text: 'Жду кофе', label: 'Пока ждём', say: 'Пока кофе готовят, сели за столик и ответили другу. Три минуты не пропали зря.' },
      { art: 'board', screen: true, title: 'ЗАКАЗЫ', rows: [['№ 12', 'готово ✓']], label: 'Номер готов', say: 'Кофе готов: табло показывает наш номер. Подошли и забрали, у стойки не стояли ни минуты.' },
      { art: 'editor', label: 'В JavaScript', ok: true, lines: ['setTimeout(coffee, 3000);', 'console.log("Жду");'], bad: [2, 0, 11], tip: 'сразу', say: 'В JavaScript так же: таймер или ответ сервера идут сами, а следующая строка выполняется сразу.' },
    ], sum: 'Долгое дело идёт само, а программа не ждёт его и работает дальше.', term: 'asynchronous — асинхронно, «не дожидаясь»' } },

    slides: [
      { self: "Тема урока: как JavaScript ждёт таймер или ответ сервера и почему страница при этом не зависает.\n\nНа обложке написано, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: 'Начните с вопроса: «что было бы, если бы страница замирала, пока грузится лента?» Ничего бы не нажималось. Сегодня разберём, как JS ждёт и не замирает. Прочитайте 5 пунктов «вы сможете», в конце вернёмся к ним.' },
      { self: "Разминка по уроку 7: функцию можно передать в другую функцию как значение, и та вызовет её сама.\n\nСегодня функцию будет вызывать браузер, но позже: через секунду или когда придёт ответ.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>стрелки</em>', lead: 'Урок 7: функцию можно передать как значение.', minutes: 2,
        code: 'const greet = () => console.log("Привет");\nconst run = (action) => action();\nrun(greet);', question: 'Что выведется?', choices: ['ничего', 'Привет', 'undefined', 'ошибка'], correct: 1,
        explain: 'Мы передали функцию `greet` в `run`, и `run` её вызвала. Сегодня так же: отдадим функцию браузеру, а он вызовет её позже.', notes: 'Голосование с устройств (кнопка на слайде). Если верных от 30 до 70%, дайте минуту обсудить с соседом и переголосуйте.' },
      { self: "Разминка по уроку 20: квадратные скобки слева от `=` распаковывают массив по порядку.\n\nСегодня `Promise.all` вернёт массив результатов, и его распакуют так же.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>распаковку</em>', lead: 'Урок 20, пригодится в домашке.', minutes: 2,
        code: 'const [user, posts] = ["Айдай", ["пост 1", "пост 2"]];\nconsole.log(user, posts.length);', question: 'Что выведется?', choices: ['Айдай 2', 'Айдай undefined', 'undefined 2', 'ошибка'], correct: 0,
        explain: '`user` взял первый элемент, `posts` второй: это массив из двух постов.', notes: 'Если много ошибок, напомните: массив распаковывают по порядку.' },

      // ── что такое асинхронность — без кода
      { self: "Прежде чем писать код, разберём, что значит «асинхронно». Пример из жизни: вы заказали кофе, его готовят 3 минуты.\n\nМожно стоять у стойки и ждать: пока кофе не готов, вы ничего не делаете. А можно сесть за столик и заняться своим, а кофе забрать, когда на табло появится ваш номер. Второй способ и есть «асинхронно».\n\nJavaScript всегда ждёт вторым способом: долгое дело идёт само, а программа делает остальное. Листайте шаги кнопкой «Следующий шаг».", type: 'scene', demo: 'main', steps: 4, id: 'life', tag: 'без кода', section: 'Что это', title: 'Асинхронно: <em>код не ждёт долгое дело</em>', lead: 'Вы в кафе. Кофе готовят 3 минуты. Чем заняться всё это время?', minutes: 3, notes: 'Без кода, 3 минуты. Спросите: «как вы ждёте заказ в кафе?» Потом пройдите шаги. Вопрос на весь урок: «эта строка выполнится сразу или потом?» Возвращайтесь к нему на каждой теме. Если бы страница ждала у стойки, пока грузится лента, нельзя было бы ни прокрутить её, ни нажать кнопку.' },

      // ── setTimeout
      { self: "Это новая запись, её ещё не объясняли. Подумайте, что получится, и только потом откройте карточку: под ответом будет объяснение. Ошибиться не страшно: свою догадку вы сравните с ответом, и так запомнится крепче.", type: 'guess', demo: 'timeout', tag: 'как думаете', section: 'setTimeout', title: 'Код подождёт <em>таймер</em>?', lead: 'Новая команда: setTimeout(функция, мс) выполняет функцию позже.', minutes: 2, notes: 'Пусть 2–3 человека скажут версии до открытия. Главный вопрос: «код ждёт таймер или идёт дальше?»' },
      { self: "До сих пор строки выполнялись строго сверху вниз. `setTimeout` меняет этот порядок.\n\n`setTimeout(функция, миллисекунды)` значит «выполни эту функцию позже». 1000 мс это 1 секунда.\n\nОбычный код таймер не ждёт: `setTimeout` отдаёт функцию браузеру и сразу идёт дальше. Поэтому «Ждём…» появляется раньше, чем «Кофе готов», хотя в коде стоит ниже.\n\nОтменить таймер: `const timer = setTimeout(…)`, потом `clearTimeout(timer)`.", focus: [[3, 5], [3, 7], [9, 11]], id: 'timeout', type: 'theory', tag: 'тема 1 из 5', section: 'setTimeout', title: 'setTimeout: <em>сделать позже</em>', lead: 'Поставили таймер на кухне и занялись своим.', minutes: 3,
        code: 'console.log("Заказ принят");\n\nsetTimeout(() => {\n  console.log("Кофе готов");\n}, 2000);                // 2000 мс = 2 с\n\nconsole.log("Ждём…");\n\n// Заказ принят\n// Ждём…\n// (через 2 с) Кофе готов',
        items: [['Как читать', '`setTimeout(функция, мс)`, 2000 мс = 2 с.', 'delay — задержка'], ['Не ждёт', 'Строка ниже выполняется сразу.', 'asynchronous — асинхронно'], ['Порядок', 'Сначала обычный код, потом таймеры.', 'callback — функция «на потом»']],
        notes: 'Аналогия на весь урок: кафе. Заказали, получили номерок, отошли от стойки. Не стоим и не ждём, а делаем другие дела. В работе так показывают баннер через секунду или подсказку через 5 секунд бездействия. Покажите отмену: `const timer = setTimeout(…)`, потом `clearTimeout(timer)`. Она нужна в домашнем, шаг 2.' },
      { optional: true, self: "Почему JavaScript не замирает, пока ждёт? Время считает не он, а браузер. Когда время вышло, функция встаёт в очередь и выполнится, только когда весь обычный код закончится.\n\nНажимайте «Следующий шаг» и до нажатия угадывайте: где сейчас функция? Выполняется, ждёт у браузера или стоит в очереди?", type: 'loop', tag: 'по шагам', section: 'setTimeout', title: 'Как JS <em>ждёт</em>', lead: 'Время считает браузер. Готовая функция встаёт в очередь.', minutes: 3, steps: LOOP.length, notes: 'Две мысли: 1) время считает браузер, а не наш код; 2) функция из таймера выполнится, только когда весь обычный код закончится. Слова «очередь» и «цикл событий» запоминать не обязательно, нужна картина.' },
      { self: "Откройте VS Code и напишите сами. Слева данные: перепишите их в script.js. Справа задача и заготовка, где вместо ___ нужно вписать своё. Сверьте консоль с «Проверкой» (последняя строка появится через 1,5 с), только потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'setTimeout', title: 'Кофе <em>через 1,5 секунды</em>', lead: 'Что вписать вместо ___ и какая строка появится первой?', minutes: 2,
        code: 'console.log("Заказ принят");', task: 'Через 1500 мс выведите «Кофе готов». А строкой ниже таймера выведите «Ждём…».',
        how: 'setTimeout(() => {\n  console.log(___);\n}, ___);\nconsole.log(___);', answer: 'setTimeout(() => {\n  console.log("Кофе готов");\n}, 1500);\nconsole.log("Ждём…");', expect: ['Заказ принят', 'Ждём…', 'Кофе готов'], lines: [['setTimeout(() => {…}, 1500)', 'отдаёт функцию браузеру, она сработает через 1,5 с.'], ['console.log("Ждём…")', 'выполняется сразу, раньше кофе.'], ['«Кофе готов»', 'появляется последней, хотя в коде выше.']], notes: 'Спросите: «почему «Ждём…» раньше, хотя написано ниже?» Частая ошибка: `setTimeout(console.log("Кофе готов"), 1500)` выводит сразу.' },
      { optional: true, self: "Проверьте себя: задержка 0 миллисекунд. Это «сразу» или нет?", type: 'quiz', vote: true, tag: 'проверка', section: 'setTimeout', title: 'Ноль <em>миллисекунд</em>', lead: 'Задержка 0 значит «сразу»?', minutes: 2,
        code: 'console.log("A");\nsetTimeout(() => console.log("B"), 0);\nconsole.log("C");', question: 'В каком порядке?', choices: ['A B C', 'A C B', 'B A C', 'C A B'], correct: 1,
        explain: '0 мс значит не «сразу», а «как только обычный код закончится». Сначала A и C, потом B из очереди.', notes: 'Голосование с устройств. Если ответы разошлись, вернитесь на слайд «Как JS ждёт».' },

      // ── setInterval
      { self: "Новое: `setInterval` повторяет функцию снова и снова. Подумайте, что получится, и только потом откройте карточку.", type: 'guess', demo: 'interval', tag: 'как думаете', section: 'setInterval', title: 'Когда он <em>остановится</em>?', lead: 'Новое: setInterval(функция, мс) повторяет функцию, clearInterval(timer) её прекращает.', minutes: 2, notes: 'Вопрос к классу: «а когда он остановится сам?» Ответ: никогда.' },
      { self: "`setInterval(функция, миллисекунды)` значит «повторяй каждые N миллисекунд». Так работают часы и обратный отсчёт.\n\nСам интервал не остановится никогда. Поэтому его кладут в переменную `timer`, а когда нужно, вызывают `clearInterval(timer)`.\n\nЗдесь каждую секунду выводим «Осталось …» и уменьшаем `count`. На нуле интервал останавливаем.", focus: [[3, 9], [3, 3], [6, 8]], id: 'interval', type: 'theory', tag: 'тема 2 из 5', section: 'setInterval', title: 'setInterval: <em>повторять</em>', lead: 'Как будильник, который звонит каждую минуту, пока его не выключат.', minutes: 2,
        code: 'let count = 3;\n\nconst timer = setInterval(() => {\n  console.log("Осталось " + count);\n  count--;\n  if (count === 0) {\n    clearInterval(timer);    // стоп!\n  }\n}, 1000);\n\n// Осталось 3\n// Осталось 2\n// Осталось 1',
        items: [['Как читать', '`setInterval(функция, мс)`: снова и снова.', 'interval — повтор'], ['timer', 'Интервал запомнили в `timer`, чтобы потом остановить.', 'timer — таймер'], ['Остановить', 'Без `clearInterval(timer)` повторы не закончатся.', 'clearInterval — остановить']],
        notes: 'Часы, обратный отсчёт, слайдер работают на setInterval. Спросите: «почему «Осталось 0» не вывелось?» На нуле интервал остановили до следующего повтора.' },
      { optional: true, self: "Тот же отсчёт на ленте времени. Справа часы и ось времени: полоса заполняется, пока идёт ожидание, а строка появляется в консоли ровно тогда, когда до неё дошло время.\n\nНажимайте «Следующий шаг» и до нажатия угадывайте: что появится в консоли и когда?", type: 'timeline', demo: 'interval', steps: 6, tag: 'лента времени', section: 'setInterval', title: 'Отсчёт <em>по секундам</em>', lead: 'Когда появится каждая строка? Следите за часами справа.', minutes: 2, notes: 'Покажите: «Отсчёт пошёл» выводится в 0 мс, раньше первого повтора, хотя в коде ниже. Перед шагом 6 спросите: «что было бы без clearInterval?»' },
      { self: "Напишите сами в VS Code: перепишите данные, заполните заготовку и сверьте консоль с «Проверкой» (строки появятся раз в секунду). Потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'setInterval', title: 'Отсчёт <em>3, 2, 1</em>', lead: 'Что вписать, чтобы на нуле повторы остановились?', minutes: 2,
        code: 'let count = 3;', task: 'Каждые 1000 мс выводите `count` и уменьшайте его. Когда `count` станет 0, остановите интервал.',
        how: 'const timer = setInterval(() => {\n  console.log(count);\n  count--;\n  if (count === 0) ___(___);\n}, ___);', answer: 'const timer = setInterval(() => {\n  console.log(count);\n  count--;\n  if (count === 0) clearInterval(timer);\n}, 1000);', expect: ['3', '2', '1'], lines: [['const timer = setInterval(…)', 'запоминаем интервал, чтобы потом остановить.'], ['count--', 'каждую секунду: 3, 2, 1.'], ['clearInterval(timer)', 'на нуле стоп, «0» уже не выводится.']], notes: 'Спросите: «что будет без clearInterval?» Ответ: 0, -1, -2… без конца.' },

      // ── Promise. 23.12: перед темой одна обязательная «Как думаете» (resolve и reject); вторая (pending, нет catch) — проверка после темы, если есть время
      { self: "Новое: обещание (`Promise`), то есть результат, который будет потом. Внутри него `resolve` значит «готово», `reject` значит «не получилось». Подумайте, что выведет каждый код, и только потом откройте карточку.", type: 'guess', demo: 'promise', tag: 'как думаете', section: 'Promise', title: 'Что выведет <em>обещание</em>?', lead: 'Новое: Promise. resolve значит «готово», reject значит «не получилось».', minutes: 1, notes: 'Аналогия перед открытием: номерок в кафе. Кофе ещё нет, но его обещали. К каждой карточке вопрос: «сработает then или catch?»' },
      { self: "Обещание (`Promise`) похоже на номерок в кафе: кофе ещё нет, но вам его обещали. Потом будет одно из двух: принесут кофе или скажут, что не получилось.\n\n`new Promise(…)` создаёт обещание. В скобках функция, и JavaScript сам передаёт ей `resolve` и `reject`. Внутри неё `resolve(значение)` значит «готово, вот результат», `reject(ошибка)` значит «не получилось».\n\nСнаружи: `.then(…)` говорит, что делать с результатом, `.catch(…)` говорит, что делать с ошибкой. Пока ответа нет, обещание ждёт (pending).", focus: [[1, 7], [3, 6], [9, 11]], id: 'promise', type: 'theory', tag: 'тема 3 из 5', section: 'Promise', title: 'Promise: <em>обещание</em>', lead: 'Номерок: кофе ещё нет, но его выдадут.', minutes: 3,
        code: 'const order = new Promise((resolve, reject) => {\n  const ok = true;\n  setTimeout(() => {\n    if (ok) resolve("Латте");\n    else reject(new Error("Молоко кончилось"));\n  }, 1000);\n});\n\norder\n  .then((drink) => console.log("Получили: " + drink))\n  .catch((error) => console.log("Ошибка: " + error.message));\n\n// (через 1 с) Получили: Латте',
        items: [['Три состояния', 'Ждёт, потом выполнено или отклонено.', 'pending · fulfilled · rejected'], ['resolve / reject', 'Внутри: «готово» или «не получилось».', 'resolve · reject'], ['then / catch', 'Снаружи: обработать результат или ошибку.', 'then · catch']],
        notes: 'Аналогия: номерок в кафе. Либо выдадут кофе (resolve), либо скажут «закончилось» (reject). Зачем это в работе: так приходит ответ сервера, на следующем уроке fetch вернёт именно обещание.' },
      { optional: true, self: "Обещание похоже на номерок в кафе: кофе ещё нет, но его обещали. Через секунду будет одно из двух: выполнено (`resolve`) или отклонено (`reject`).\n\nПереключайте сверху «кофе есть» и «молока нет», нажимайте «Следующий шаг» и до нажатия угадывайте: что сработает, `then` или `catch`?", type: 'ticket', steps: 3, id: 'ticket', tag: 'по шагам', section: 'Promise', title: 'Один номерок, <em>два исхода</em>', lead: 'Что сработает: then или catch?', minutes: 3, notes: 'Пройдите оба варианта. Перед последним шагом спрашивайте: «then или catch?» Потом спросите: «а что выведет console.log(order) в первую секунду?» Ответ: Promise {<pending>}.' },
      { optional: true, self: "Проверьте себя на двух случаях: обещание ещё не выполнилось, и обещание отклонено, а `catch` нет. Подумайте, что покажет консоль, и только потом откройте карточку.", type: 'guess', demo: 'promise2', tag: 'проверка', section: 'Promise', title: 'Что покажет <em>консоль</em>?', lead: 'Обещание ещё ждёт или его никто не поймал.', minutes: 1, notes: 'Первая карточка: пока ответа нет, в переменной само обещание, а не «Латте». Вторая: catch нет, ошибку никто не поймал.' },
      { self: "Напишите сами в VS Code: перепишите функцию, заполните заготовку и сверьте консоль с «Проверкой» (строка появится через секунду). Потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'Promise', title: 'Получить <em>чай</em>', lead: 'Что вписать, чтобы дождаться обещания и вывести результат?', minutes: 2,
        code: 'function makeTea() {\n  return new Promise((resolve) => {\n    setTimeout(() => resolve("Чай"), 1000);\n  });\n}', task: 'Вызовите `makeTea()` и, когда обещание выполнится, выведите «Получили: Чай».',
        how: 'makeTea().___((drink) => {\n  console.log("Получили: " + ___);\n});', answer: 'makeTea().then((drink) => {\n  console.log("Получили: " + drink);\n});', expect: ['Получили: Чай'], lines: [['makeTea()', 'возвращает обещание, чая ещё нет.'], ['.then((drink) => …)', 'когда сработает `resolve("Чай")`, в `drink` окажется «Чай».'], ['console.log(…)', 'через секунду: «Получили: Чай».']], notes: 'Спросите: «а если написать `console.log(makeTea())`?» Ответ: Promise {<pending>}.' },

      // ── async / await. 23.12: перед темой «Кто ждёт?»; «Как достать значение?» — проверка после темы, если есть время
      { self: "Новое: `async` и `await`. С ними обещания ждут прямо внутри функции, и код читается сверху вниз, как обычный. Подумайте, что получится, и только потом откройте карточку.", type: 'guess', demo: 'await', tag: 'как думаете', section: 'async / await', title: 'Кто <em>ждёт</em>?', lead: 'Новое слово: await, «дождись». Вся программа или только одна функция?', minutes: 1, notes: 'Первая карточка про то, кто ждёт: только функция, код снаружи идёт дальше.' },
      { self: "`await` значит «дождись обещания и дай результат». Его можно писать только в функции, перед которой стоит слово `async`.\n\n`wait(ms)` это маленькая функция-помощник: она возвращает обещание, которое выполнится через `ms` миллисекунд. Его пишут в начале файла.\n\nНа паузе только сама функция. Обычный код не ждёт, поэтому «Можно занять столик» появляется раньше, чем «Подано!».\n\nРаньше результат обещания доставали через `.then(…)`. `await` делает то же самое, только код читается сверху вниз.", focus: [[4, 8], [6, 6], [10, 14]], id: 'await', type: 'theory', tag: 'тема 4 из 5', section: 'async / await', title: 'async / await: <em>подождать в функции</em>', lead: 'Вы за столиком, а кафе работает дальше.', minutes: 3,
        code: WAIT + '\n\nasync function serve() {\n  console.log("Готовим…");\n  await wait(2000);           // пауза ВНУТРИ функции\n  console.log("Подано!");\n}\n\nserve();\nconsole.log("Можно занять столик");\n// Готовим…\n// Можно занять столик\n// (через 2 с) Подано!',
        items: [['async', 'Слово перед функцией: внутри можно писать `await`.', 'async function'], ['await', 'Пауза до результата обещания.', 'await — дождаться'], ['Ждёт функция', 'Обычный код идёт дальше.', 'non-blocking — не замирает']],
        notes: 'await делает то же, что .then, только читается сверху вниз. Функцию wait пусть перепишут себе: она будет во всей практике.' },
      { optional: true, self: "Проверьте себя: как достать значение из обещания и где можно писать `await`. Подумайте и только потом откройте карточку.", type: 'guess', demo: 'await2', tag: 'проверка', section: 'async / await', title: 'Как достать <em>значение</em>?', lead: 'Что вернёт await и где его можно писать?', minutes: 1, notes: 'getPrice это async-функция со слайда «Кто ждёт?»: она отдаёт обещание с 250.' },
      { optional: true, self: "Та же `serve` на ленте времени. Две дорожки: сама функция и обычный код. Смотрите: пока `serve` на паузе, обычный код уже закончился.\n\nНажимайте «Следующий шаг» и угадывайте: какая строка появится следующей?", type: 'timeline', demo: 'await', steps: 5, tag: 'лента времени', section: 'async / await', title: 'Пауза <em>только у функции</em>', lead: 'Обычный код при этом идёт дальше.', minutes: 2, notes: 'Покажите пальцем: полоса паузы есть только у serve(). Обычный код это точка в 0 мс.' },
      { self: "Напишите сами в VS Code: перепишите `wait`, заполните заготовку и сверьте консоль с «Проверкой». Потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'async / await', title: 'Подать <em>через 2 секунды</em>', lead: 'Какие два слова и какое число вписать?', minutes: 2,
        code: WAIT, task: 'Функция `serve` выводит «Готовим…», ждёт 2000 мс и выводит «Подано!». Вызовите её.',
        how: '___ function serve() {\n  console.log("Готовим…");\n  ___ wait(___);\n  console.log("Подано!");\n}\nserve();', answer: 'async function serve() {\n  console.log("Готовим…");\n  await wait(2000);\n  console.log("Подано!");\n}\nserve();', expect: ['Готовим…', 'Подано!'], lines: [['async function serve()', 'без `async` нельзя писать `await`: будет SyntaxError.'], ['await wait(2000)', 'пауза внутри функции на 2 секунды.'], ['«Подано!»', 'появляется через 2 с после «Готовим…».']], notes: 'Спросите: «что будет без await?» Ответ: «Подано!» выведется сразу.' },
      { optional: true, self: "Проверьте себя: обычные строки и `async`-функция с `await`. Что выведется сразу, а что после паузы?", type: 'quiz', vote: true, tag: 'проверка', section: 'async / await', title: 'Порядок <em>с await</em>', lead: 'Пауза даже на 0 мс всё равно пауза.', minutes: 2,
        code: WAIT + '\nasync function serve() {\n  console.log("B");\n  await wait(0);\n  console.log("D");\n}\nconsole.log("A");\nserve();\nconsole.log("C");', question: 'В каком порядке?', choices: ['A B C D', 'A B D C', 'A C B D', 'B D A C'], correct: 0,
        explain: 'A это обычная строка. `serve()` сразу выводит B и на `await` встаёт на паузу. Обычный код идёт дальше: C. После паузы D.', notes: 'Голосование с устройств. Если ответы разошлись, проговорите: до `await` функция идёт как обычно.' },

      // ── ошибки и Promise.all. 23.12: перед темой «Что будет после ошибки?»; ошибка в async и Promise.all — проверка после ленты, если есть время
      { self: "Последняя тема: что делать, если что-то пошло не так. Подумайте, что получится, и только потом откройте карточку.", type: 'guess', demo: 'errors', tag: 'как думаете', section: 'try/catch и all', title: 'Что будет <em>после ошибки</em>?', lead: 'Новые слова: try «попробуй», catch «поймай», throw «брось», finally «в конце».', minutes: 1, notes: 'Подсказка: «после ошибки код в try продолжается?» Нет.' },
      { self: "Если что-то пошло не так (сервер не ответил, денег не хватило), ошибку нужно поймать и показать понятное сообщение, а не красную ошибку в консоли.\n\n`try { … }` значит «попробуй». Если внутри случилась ошибка или обещание отклонено, код сразу прыгает в `catch (error) { … }`. В `error.message` лежит текст ошибки. `throw new Error(\"…\")` создаёт ошибку своими руками.\n\n`finally { … }` выполнится в любом случае: например, чтобы убрать значок загрузки.", focus: [[4, 12], [13, 14], [15, 17]], id: 'errors', type: 'theory', tag: 'тема 5 из 5', section: 'try/catch и all', title: 'try / catch: <em>поймать ошибку</em>', lead: 'Карта не прошла: кассир говорит, в чём дело.', minutes: 3,
        code: WAIT + '\n\nasync function pay(sum) {\n  await wait(500);\n  if (sum < 250) throw new Error("Не хватает денег");\n  return "Оплачено";\n}\n\nasync function checkout() {\n  try {\n    console.log(await pay(100));\n  } catch (error) {\n    console.log("Ошибка: " + error.message);\n  } finally {\n    console.log("Касса свободна");\n  }\n}\ncheckout();',
        rules: { allow: ['code'], why: 'try, catch и finally — одна конструкция, делить нельзя' },
        items: [['try', 'Пробуем. Случилась ошибка: прыгаем в `catch`.', 'try — попытка'], ['catch', 'Ловит ошибку, `error.message` хранит её текст.', 'catch — поймать'], ['finally', 'Выполнится всегда.', 'finally — в конце']],
        notes: 'throw внутри функции с async работает как reject обещания. Покажите pay(300): ошибки нет, catch пропущен, finally всё равно выполнился. В работе так ловят ошибки запросов к серверу, на следующем уроке это fetch.' },
      { self: "Два способа приготовить обед. Сверху переключатель: «по очереди» это два `await` подряд, «вместе» это `Promise.all`.\n\n`cook(name, ms)` это обещание, как `wait`, только через `ms` миллисекунд оно отдаёт `name`. `Promise.all([…])` ждёт все обещания из списка и отдаёт массив их результатов.\n\nПройдите оба и сравните часы в конце: по очереди время складывается, а вместе выходит столько, сколько самое долгое.", type: 'timeline', demo: 'all', steps: 4, id: 'all', tag: 'лента времени', section: 'try/catch и all', title: 'Promise.all: <em>всё сразу</em>', lead: 'По очереди 4 секунды, вместе 3. Почему?', minutes: 2, notes: 'Сначала пройдите «по очереди» до конца, потом «Promise.all». До переключения спросите: «а сколько будет вместе?» Распаковку [plov, tea] вспоминали на разминке.' },
      { optional: true, self: "Проверьте себя на двух случаях: ошибка внутри функции с `async` и ожидание нескольких дел сразу. Подумайте и только потом откройте карточку.", type: 'guess', demo: 'errors2', tag: 'проверка', section: 'try/catch и all', title: 'Ошибка в async и <em>Promise.all</em>', lead: 'Два случая: throw внутри асинхронной функции и ожидание нескольких дел.', minutes: 1, notes: 'wait(ms) это пауза из темы про await.' },
      { self: "Напишите сами в VS Code: перепишите `pay`, заполните заготовку и сверьте консоль с «Проверкой». Потом откройте решение.", type: 'try', tag: 'заполните пропуски', section: 'try/catch и all', title: 'Оплата <em>с ошибкой</em>', lead: 'Какие три слова вписать вместо ___?', minutes: 2,
        code: 'function pay(sum) {\n  return new Promise((resolve, reject) => {\n    if (sum < 250) reject(new Error("Мало денег"));\n    else resolve("Оплачено");\n  });\n}', task: 'В `checkout` дождитесь `pay(100)`. Ошибку выведите как «Ошибка: …», а «Касса свободна» в любом случае.',
        how: 'async function checkout() {\n  ___ {\n    console.log(await pay(100));\n  } ___ (error) {\n    console.log("Ошибка: " + error.___);\n  } ___ {\n    console.log("Касса свободна");\n  }\n}\ncheckout();', answer: 'async function checkout() {\n  try {\n    console.log(await pay(100));\n  } catch (error) {\n    console.log("Ошибка: " + error.message);\n  } finally {\n    console.log("Касса свободна");\n  }\n}\ncheckout();', expect: ['Ошибка: Мало денег', 'Касса свободна'], lines: [['try { … await pay(100) }', '100 меньше 250, обещание отклонено.'], ['catch (error)', 'ловит ошибку: «Ошибка: Мало денег».'], ['finally', 'выполняется всегда: «Касса свободна».']], notes: 'Спросите: «а что выведется при pay(300)?» Ответ: Оплачено, Касса свободна.' },

      { self: "Шесть типичных ошибок с ожиданием. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала причину словами, потом исправление.', minutes: 3, notes: 'Требуйте называть причину словами.' },
      { type: 'type', project: 'Игра на реакцию', tag: 'проект урока', section: 'Практика', title: 'Игра <em>на реакцию</em>', lead: 'Печатаете код, и стартовые огни оживают.', minutes: 10, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать и измерить реакцию друзей.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Загораются огни» спросите: «что будет, если убрать await?» Все пять огней загорятся сразу. В конце сравните рекорды: у кого меньше миллисекунд?' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Консоль: F12 → Console. В `script.js` есть только задание в комментариях: код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сравните вывод с «Проверкой». «Проверка через 2 с» — строка появится позже, после всех обычных.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Заказ <em>с ожиданием</em>', lead: 'Решите до шага: что писать и когда появится строка — сразу или позже.', minutes: 15, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите шаг на экране и спросите: «что пишем?» и «строка появится сразу или потом?» — потом F5. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.", type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 5 пунктов. По ошибкам теста, который ученики пройдут в кабинете перед домашним заданием, соберите разминку следующего урока. Дальше самостоятельная до конца урока. Домашка: имитация загрузки.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте, а покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание, запуск ракеты: посадка экипажа, проверки систем и старт. Перед каждым шагом спросите себя: эта строка появится сразу или потом?\n\nПодсказки «Как:» есть только в первых шагах, дальше пишите сами. После каждого шага сравнивайте вывод в консоли со строками «Проверка».", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Запуск <em>ракеты</em>', lead: 'Экипаж, проверка систем и старт.', minutes: 17, notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «эта строка появится сразу или потом?» Не успели — доделывают дома.' },
    ],

    bugs: [
      { title: 'Напиток: undefined', problem: 'Хотели через секунду вывести «Латте», а сразу вывелось undefined.', ask: 'Когда выполнилась строка с console.log?', task: 'Через секунду вывести «Латте».', got: 'Сразу undefined.', bad: 'let drink;\nsetTimeout(() => drink = "Латте", 1000);\nconsole.log(drink);\n// undefined', good: 'setTimeout(() => {\n  const drink = "Латте";\n  console.log(drink);\n}, 1000);', why: 'Строка после `setTimeout` выполняется сразу, а кофе ещё нет. Со значением работаем внутри функции таймера (или после `await`).' },
      { title: '«Готово» сразу', problem: 'Хотели вывести «Готово» через секунду, а оно вывелось сразу.', ask: 'Что передали в setTimeout?', task: '«Готово» через секунду.', got: '«Готово» вывелось сразу.', bad: 'setTimeout(console.log("Готово"), 1000);\n// выводит сразу', good: 'setTimeout(() => console.log("Готово"), 1000);', why: 'В `setTimeout` нужно отдать функцию. `console.log(…)` со скобками выполнился сразу, а в `setTimeout` ушёл undefined.' },
      { title: 'Код не запускается', problem: 'Хотели подождать секунду внутри функции, а код не запустился: SyntaxError.', ask: 'Чего не хватает функции?', task: 'Подождать секунду внутри функции.', got: 'SyntaxError.', bad: WAIT + '\nfunction load() {\n  await wait(1000);\n}\n// SyntaxError', good: WAIT + '\nasync function load() {\n  await wait(1000);\n}', why: '`await` работает только внутри функции с `async`.' },
      { title: 'Имя: undefined', problem: 'Хотели загрузить пользователя и вывести имя, а вывелось undefined.', ask: 'Что лежит в user без await?', task: 'Загрузить пользователя и вывести имя.', got: 'undefined.', bad: 'const loadUser = () => new Promise((resolve) => resolve({ name: "Айдай" }));\nasync function show() {\n  const user = loadUser();\n  console.log(user.name);\n}\nshow();\n// undefined', good: 'const loadUser = () => new Promise((resolve) => resolve({ name: "Айдай" }));\nasync function show() {\n  const user = await loadUser();\n  console.log(user.name);\n}\nshow();\n// Айдай', why: 'Без `await` в переменной лежит обещание, а не пользователь. У обещания нет `name`.' },
      { title: 'Счёт ушёл в минус', problem: 'Хотели обратный отсчёт до нуля, а пошло -1, -2, -3… без конца.', ask: 'Как остановить интервал?', task: 'Обратный отсчёт до нуля и стоп.', got: '-1, -2, -3… без конца.', bad: 'let count = 3;\nsetInterval(() => {\n  count--;\n  console.log(count);\n}, 1000);\n// 2, 1, 0, -1, -2…', good: 'let count = 3;\nconst timer = setInterval(() => {\n  count--;\n  console.log(count);\n  if (count === 0) clearInterval(timer);\n}, 1000);\n// 2, 1, 0', why: 'Интервал сам не остановится. Нужно запомнить его в `timer` и вызвать `clearInterval(timer)`.' },
      { title: 'Красная ошибка', problem: 'Если загрузка не удалась, хотели показать сообщение, а в консоли красная «Uncaught (in promise) Error».', ask: 'Кто поймал ошибку обещания?', task: 'Если загрузка не удалась, показать сообщение.', got: 'Uncaught (in promise) Error.', bad: 'const loadPosts = () => new Promise((resolve, reject) => {\n  reject(new Error("Сервер недоступен"));\n});\nloadPosts();\n// Uncaught (in promise) Error', good: 'const loadPosts = () => new Promise((resolve, reject) => {\n  reject(new Error("Сервер недоступен"));\n});\nasync function show() {\n  try {\n    await loadPosts();\n  } catch (error) {\n    console.log(error.message);\n  }\n}\nshow();', why: 'Отклонённое обещание никто не поймал, и консоль пишет красным. Ловим через `try / catch` или `.catch`.' },
    ],

    practice: {
      joint: {
        title: 'Заказ в кафе с ожиданием', files: 'index.html · script.js',
        tasks: [
          ['Кофе позже', 'setTimeout', 'новое'],
          ['Ноль секунд', 'setTimeout(…, 0)', 'порядок'],
          ['Отсчёт', 'setInterval + clear', 'новое'],
          ['Обещание', 'new Promise + then', 'новое'],
          ['Отказ', 'reject + catch', 'новое'],
          ['Подача', 'async / await', 'новое'],
          ['Оплата', 'try / catch', 'новое'],
          ['Обед', 'Promise.all', 'параллельно'],
        ],
      },
      solo: {
        title: 'Запуск ракеты', files: 'index.html · script.js',
        tasks: [
          ['Старт', 'setTimeout', 'позже'],
          ['Экипаж', 'setInterval', 'повтор'],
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
      ['Асинхронно', 'asynchronous', '«асинхронный»', 'setTimeout'],
      ['Задержка', 'delay', '«задержка», «таймаут»', 'setTimeout(…, 1000)'],
      ['Повтор', 'interval', '«интервал»', 'setInterval(…, 1000)'],
      ['Таймер', 'timer', '«таймер»', 'clearInterval(timer)'],
      ['Очередь', 'queue', '«очередь»', 'ждут, когда освободится'],
      ['Цикл событий', 'event loop', '«ивент луп»', 'берёт из очереди'],
      ['Обещание', 'Promise', '«промис»', 'new Promise(…)'],
      ['Ожидание', 'pending', '«пендинг»', 'Promise {<pending>}'],
      ['Выполнить', 'resolve', '«резолв»', 'resolve("Латте")'],
      ['Отклонить', 'reject', '«реджект»', 'reject(new Error(…))'],
      ['Асинхронная функция', 'async function', '«асинк-функция»', 'async function f()'],
      ['Дождаться', 'await', '«эвейт»', 'await wait(1000)'],
      ['Поймать ошибку', 'try / catch', '«трай-кэтч»', 'catch (error)'],
      ['Бросить ошибку', 'throw', '«троу»', 'throw new Error("…")'],
      ['В любом случае', 'finally', '«файнали»', 'finally { … }'],
      ['Все сразу', 'Promise.all', '«промис-ол»', 'Promise.all([…])'],
    ],

    summary: [
      ['setTimeout', 'сделать позже', ['`setTimeout(() => …, 1000)` выполнит функцию через 1 секунду.', 'Строка ниже выполнится сразу, не дожидаясь.', '`clearTimeout(timer)` отменит таймер.']],
      ['setInterval', 'повторять', ['`const timer = setInterval(() => …, 1000)` повторяет каждую секунду.', 'Сам не остановится.', '`clearInterval(timer)` останавливает повторы.']],
      ['Порядок', 'кто раньше', ['Сначала весь обычный код.', 'Потом функции из таймеров, по времени.', 'Даже 0 мс выполнится после обычного кода.']],
      ['Promise', 'обещание', ['Результат будет потом, или будет ошибка.', '`resolve(значение)`: готово, `reject(ошибка)`: не получилось.', '`.then(…)` получает результат, `.catch(…)` получает ошибку.']],
      ['async / await', 'дождаться', ['`await` ставит паузу до результата обещания.', 'Только внутри `async function`.', 'Ждёт только функция, обычный код идёт дальше.']],
      ['Ошибки и «все сразу»', 'try · Promise.all', ['`try { await … } catch (error) { error.message }`.', '`finally` выполнится в любом случае.', '`Promise.all([…])` ждёт всех вместе: столько, сколько самое долгое.']],
    ],
    exceptions: [
      'Строки «потом» всегда идут после всего обычного кода.',
      '`setTimeout(…, 0)` срабатывает не «сразу», а «когда обычный код закончится».',
      'В `setTimeout` отдают функцию `() => console.log(…)`, а не вызов `console.log(…)`.',
      'Без `clearInterval` повторы не закончатся.',
      '`await` в функции без `async` даёт SyntaxError.',
      'Забыли `await`: в переменной обещание, а не данные.',
      'Функция с `async` всегда отдаёт обещание, даже при `return 5`.',
      'Ошибку обещания никто не поймал: красная «Uncaught (in promise)».',
      '`throw` внутри функции с `async` работает как `reject`.',
      '`Promise.all` отклоняется, если не получилось хотя бы одно дело.',
    ],
  };
})();
