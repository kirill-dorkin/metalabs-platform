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

  window.LESSON = {
    track: 'js', n: 22, title: 'Асинхронность: setTimeout, Promise, async/await',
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
3. В script.js только задание в комментариях. Код пишите под каждым шагом.
4. После каждого шага: Ctrl+S → F5 → сверьте вывод с «Проверкой». «Проверка через 2 с» — строка появится позже, после всех обычных.

Что нужно сделать (10 шагов):
• setTimeout и порядок выполнения;
• setInterval и clearInterval — прогресс;
• свой Promise: resolve и reject;
• then и catch;
• async/await, try / catch / finally;
• Promise.all — параллельная загрузка.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Код, который<br><span>умеет ждать</span>',
      sub: 'Таймеры, загрузка с сервера, ожидание ответа. JavaScript не стоит на месте — он ставит задачу в очередь и идёт дальше.',
      pills: ['setTimeout', 'setInterval', 'Promise', '.then · .catch', 'async · await', 'try / catch', 'Promise.all'],
      console: [['console.log("A")', 'A', 'string'], ['setTimeout(() => log("B"), 0)', 'потом…', 'undefined'], ['console.log("C")', 'C', 'string'], ['// через 0 мс', 'B', 'string']],
      input: 'await wait(1000);',
      caption: 'async',
    },
    end: {
      h1: 'Не ждём —<br><em>обещаем и идём дальше.</em>',
      p: 'setTimeout отдаёт функцию браузеру и не блокирует код. Promise — обещание результата: resolve или reject. async/await позволяет писать ожидание как обычный код сверху вниз, а ошибки ловить через try/catch.',
      tags: ['setTimeout(fn, ms)', 'new Promise((resolve, reject) => …)', '.then(…).catch(…)', 'async function', 'await promise', 'Promise.all([…])'],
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
    },

    run: {
      promise: {
        code: 'function makeCoffee() {\n  return new Promise((resolve, reject) => {\n    setTimeout(() => resolve("Латте"), 1000);\n  });\n}\n\nconst p = makeCoffee();\nconsole.log(p);\n\np.then((drink) => console.log("Получили: " + drink))\n .catch((err) => console.log("Ошибка: " + err.message));',
        steps: [
          { line: [1, 2, 3, 4, 5], vars: [], logs: [], label: 'Функция возвращает ОБЕЩАНИЕ. Внутри — таймер, который через секунду вызовет `resolve`.', term: 'Promise — обещание' },
          { line: 7, vars: [['p', 'Promise {<pending>}', 'object', 'new']], logs: [], label: 'Сразу результата нет — обещание в состоянии «ожидание».', term: 'pending — в ожидании' },
          { line: 8, vars: [['p', 'Promise {<pending>}', 'object']], logs: [['Promise {<pending>}', 'element']], label: 'В консоли — не кофе, а само обещание.' },
          { line: 10, vars: [['p', 'Promise {<pending>}', 'object']], logs: [['Promise {<pending>}', 'element']], label: '`.then` — «когда будет готово, сделай это». Регистрируем и идём дальше.', term: 'then — когда выполнится' },
          { line: [3, 10], vars: [['p', 'Promise {<fulfilled>: "Латте"}', 'object', 'changed']], logs: [['Promise {<pending>}', 'element'], ['Получили: Латте', 'string']], label: 'Через секунду `resolve("Латте")` — обещание выполнено, `then` получил значение.', term: 'fulfilled — выполнено' },
          { line: 11, vars: [['p', 'Promise {<fulfilled>: "Латте"}', 'object']], logs: [['Promise {<pending>}', 'element'], ['Получили: Латте', 'string']], label: 'Если бы вызвали `reject(new Error(…))` — сработал бы `.catch`.', term: 'rejected · catch — отклонено · поймать' },
        ],
      },
    },

    guess: {
      main: {
        prompt: 'в каком порядке?', cols: 4,
        items: [['log(1); setTimeout(f2); log(3)', '1, 3, 2', 'string'], ['setTimeout(f, 0) — когда f?', 'после всего кода', 'string'], ['typeof setTimeout(f, 100)', '"number" — id', 'number'], ['async function f() { return 5 }  f()', 'Promise', 'object'],
          ['await вне async-функции', 'SyntaxError', 'error'], ['Promise.reject(…) без catch', 'Uncaught (in promise)', 'error'], ['Promise.all([wait(1000), wait(3000)])', '≈ 3 с — самый долгий', 'number'], ['clearInterval(id)', 'остановит интервал', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 22. До сих пор код шёл строго сверху вниз. Но сеть, таймеры, файлы — это ожидание. Если бы браузер стоял и ждал, страница бы зависала. Сегодня — как JS ждёт, не останавливаясь. План: 5 — разминка, 40 — теория, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>стрелки</em>', lead: 'Урок 7: функция как значение.', minutes: 2,
        code: 'const greet = () => console.log("Привет");\nconst run = (fn) => fn();\nrun(greet);', question: 'Что выведется?', choices: ['ничего', 'Привет', 'undefined', 'ошибка'], correct: 1,
        explain: 'Передали функцию в другую функцию — та её вызвала. Сегодня функцию будет вызывать браузер, но ПОЗЖЕ.', notes: '' },
      { type: 'theory', tag: 'setTimeout', section: 'Таймеры', title: 'setTimeout — <em>сделать позже</em>', lead: 'Функция + задержка в миллисекундах.', minutes: 3,
        code: 'console.log("Заказ принят");\n\nsetTimeout(() => {\n  console.log("Кофе готов");\n}, 2000);                // 2000 мс = 2 с\n\nconsole.log("Ждём…");\n\n// Заказ принят\n// Ждём…\n// (через 2 с) Кофе готов',
        items: [['Не ждёт', 'Код ниже выполняется СРАЗУ. Функция сработает потом.', 'asynchronous — асинхронный'], ['Миллисекунды', '1000 мс = 1 секунда. 0 — «как только освободишься».', 'delay — задержка'], ['Отмена', '`const id = setTimeout(…)`, `clearTimeout(id)` — отменить.', 'clearTimeout — отменить таймер']],
        notes: 'Аналогия: заказали кофе, получили номерок и отошли. Не стоим у стойки — делаем другие дела.' },
      { type: 'loop', tag: 'цикл событий', section: 'Таймеры', title: 'Как JS <em>ждёт</em>', lead: 'Стек, браузер, очередь — и цикл событий между ними.', minutes: 4, steps: LOOP.length, notes: 'Ключевой слайд. Главное: JS однопоточный, ждёт не он, а браузер. Функция из таймера выполнится только когда стек пуст.' },
      { type: 'theory', tag: 'setInterval', section: 'Таймеры', title: 'setInterval — <em>повторять</em>', lead: 'Каждые N миллисекунд, пока не остановим.', minutes: 2,
        code: 'let n = 3;\n\nconst id = setInterval(() => {\n  console.log("Осталось " + n);\n  n--;\n  if (n === 0) {\n    clearInterval(id);    // стоп!\n  }\n}, 1000);',
        items: [['Повтор', 'Функция вызывается снова и снова через равные промежутки.', 'setInterval — интервал'], ['id', 'setInterval возвращает номер — по нему останавливаем.', 'timer id — номер таймера'], ['Не забыть остановить', 'Без `clearInterval` будет работать вечно.', 'clearInterval — остановить']],
        notes: 'Часы, обратный отсчёт, слайдер — всё это setInterval.' },
      { type: 'quiz', tag: 'проверка', section: 'Таймеры', title: 'Ноль <em>миллисекунд</em>', lead: 'Задержка 0.', minutes: 2,
        code: 'console.log("A");\nsetTimeout(() => console.log("B"), 0);\nconsole.log("C");', question: 'В каком порядке?', choices: ['A B C', 'A C B', 'B A C', 'C A B'], correct: 1,
        explain: '0 мс — не «сразу», а «когда стек освободится». Сначала весь обычный код (A, C), потом очередь (B).', notes: '' },
      { type: 'theory', tag: 'Promise', section: 'Promise', title: 'Promise — <em>обещание</em>', lead: 'Объект, в котором результат появится потом. Или ошибка.', minutes: 3,
        code: 'const order = new Promise((resolve, reject) => {\n  const ok = true;\n  setTimeout(() => {\n    if (ok) resolve("Латте");\n    else reject(new Error("Молоко кончилось"));\n  }, 1000);\n});\n\norder\n  .then((drink) => console.log("Получили: " + drink))\n  .catch((err) => console.log("Ошибка: " + err.message));',
        items: [['3 состояния', 'pending — ждём, fulfilled — выполнено, rejected — ошибка.', 'Promise states — состояния'], ['resolve / reject', 'Внутри обещания: «готово, вот результат» или «не вышло».', 'resolve · reject'], ['then / catch', 'Снаружи: что делать с результатом и с ошибкой.', 'then · catch']],
        notes: 'Аналогия: номерок в кафе. Либо выдадут кофе (resolve), либо скажут «закончилось» (reject).' },
      { type: 'run', demo: 'promise', tag: 'по шагам', section: 'Promise', title: 'Promise — <em>по шагам</em>', lead: 'pending → fulfilled.', minutes: 3, notes: 'Покажите, что console.log(p) печатает объект, а не значение.' },
      { type: 'theory', tag: 'async / await', section: 'async / await', title: 'async / await — <em>ждём красиво</em>', lead: 'То же самое, но читается сверху вниз, как обычный код.', minutes: 4,
        code: 'const wait = (ms) => new Promise((r) => setTimeout(r, ms));\n\nasync function serve() {\n  console.log("Готовим…");\n  await wait(2000);           // пауза ВНУТРИ функции\n  console.log("Подано!");\n}\n\nserve();\nconsole.log("Можно занять столик");\n\n// Готовим…\n// Можно занять столик\n// (через 2 с) Подано!',
        items: [['async', 'Перед функцией. Такая функция всегда возвращает Promise.', 'async function — асинхронная функция'], ['await', 'Ждёт Promise и отдаёт его результат. Только внутри async.', 'await — дождаться'], ['Ждёт только функция', 'Код снаружи не стоит — «Можно занять столик» выводится сразу.', 'non-blocking — не блокирует']],
        notes: 'await — это «.then», записанный по-человечески. Функция wait — стандартный помощник, пусть запомнят.' },
      { type: 'theory', tag: 'ошибки', section: 'async / await', title: 'try / catch — <em>ловим ошибки</em>', lead: 'С await ошибки ловим как в обычном коде.', minutes: 3,
        code: 'async function pay(sum) {\n  await wait(500);\n  if (sum < 250) throw new Error("Не хватает денег");\n  return "Оплачено";\n}\n\nasync function checkout() {\n  try {\n    const res = await pay(100);\n    console.log(res);\n  } catch (err) {\n    console.log("Ошибка: " + err.message);\n  } finally {\n    console.log("Касса свободна");\n  }\n}',
        items: [['try', 'Пробуем — если внутри ошибка или reject, сразу прыгаем в catch.', 'try — попытка'], ['catch', 'Получает ошибку. `err.message` — текст.', 'catch — поймать'], ['finally', 'Выполнится в любом случае: спрятать спиннер, освободить кнопку.', 'finally — в конце']],
        notes: 'throw внутри async-функции = reject обещания.' },
      { type: 'theory', tag: 'Promise.all', section: 'async / await', title: 'Promise.all — <em>всё сразу</em>', lead: 'Несколько ожиданий параллельно.', minutes: 2,
        code: 'const cook = (name, ms) => wait(ms).then(() => name);\n\nasync function lunch() {\n  const dishes = await Promise.all([\n    cook("Плов", 3000),\n    cook("Чай", 1000),\n  ]);\n  console.log(dishes.join(" + "));\n}\n// (через 3 с) Плов + Чай — а не через 4!',
        items: [['Параллельно', 'Все обещания стартуют одновременно.', 'parallel — параллельно'], ['Ждёт самого долгого', 'Время = самое долгое, а не сумма.', 'Promise.all'], ['Порядок', 'Результаты в том же порядке, что и в массиве.', 'order — порядок']],
        notes: 'Пример из жизни: загрузить профиль и ленту одновременно.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'В каком <em>порядке</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главное: асинхронное — всегда после синхронного.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>заказ с ожиданием</em>', lead: 'Таймеры, обещания и async — в кафе. «Проверка через N с» — строка появится позже.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>запуск ракеты</em>', lead: 'Отсчёт, проверки систем и старт.', minutes: 15, notes: 'Спрашивайте: «эта строка появится сразу или потом?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: имитация загрузки. ТЗ в комментариях script.js.' },
    ],

    bugs: [
      { title: 'Напиток — undefined', problem: 'Хотели через секунду вывести «Латте», а сразу вывелось undefined.', ask: 'Когда выполнилась строка с console.log?', task: 'Через секунду вывести «Латте».', got: 'Сразу undefined.', bad: 'let drink;\nsetTimeout(() => drink = "Латте", 1000);\nconsole.log(drink);\n// undefined', good: 'setTimeout(() => {\n  const drink = "Латте";\n  console.log(drink);\n}, 1000);', why: 'Код после setTimeout выполняется сразу — значения ещё нет. Работаем с ним внутри функции (или через await).' },
      { title: '«Готово» сразу', problem: 'Хотели вывести «Готово» через секунду, а оно вывелось сразу.', ask: 'Что передали в setTimeout?', task: '«Готово» через секунду.', got: '«Готово» вывелось сразу.', bad: 'setTimeout(console.log("Готово"), 1000);\n// выводит сразу', good: 'setTimeout(() => console.log("Готово"), 1000);', why: 'Нужно передать ФУНКЦИЮ. `console.log(…)` со скобками выполнился сразу, а в setTimeout ушёл undefined.' },
      { title: 'Код не запускается', problem: 'Хотели подождать секунду внутри функции, а код не запустился: SyntaxError.', ask: 'Чего не хватает функции?', task: 'Подождать секунду внутри функции.', got: 'SyntaxError.', bad: 'function load() {\n  await wait(1000);\n}\n// SyntaxError', good: 'async function load() {\n  await wait(1000);\n}', why: '`await` работает только внутри функции с `async`.' },
      { title: 'Имя — undefined', problem: 'Хотели загрузить пользователя и вывести имя, а вывелось undefined.', ask: 'Что лежит в user без await?', task: 'Загрузить пользователя и вывести имя.', got: 'undefined.', bad: 'async function show() {\n  const user = loadUser();\n  console.log(user.name);\n}\n// undefined', good: 'const user = await loadUser();', why: 'Без await в переменной Promise, а не данные. У Promise нет name.' },
      { title: 'Счёт ушёл в минус', problem: 'Хотели обратный отсчёт до нуля, а пошло -1, -2, -3… без конца.', ask: 'Как остановить интервал?', task: 'Обратный отсчёт до нуля и стоп.', got: '-1, -2, -3… без конца.', bad: 'setInterval(() => {\n  n--;\n  console.log(n);\n}, 1000);\n// -1, -2, -3…', good: 'const id = setInterval(() => {\n  n--;\n  if (n === 0) clearInterval(id);\n}, 1000);', why: 'Интервал работает вечно, пока не вызовем `clearInterval(id)`.' },
      { title: 'Красная ошибка', problem: 'Если загрузка не удалась, хотели показать сообщение, а в консоли красная «Uncaught (in promise) Error».', ask: 'Где ловят ошибку Promise?', task: 'Если загрузка не удалась — показать сообщение.', got: 'Uncaught (in promise) Error.', bad: 'loadPosts();\n// Uncaught (in promise) Error', good: 'try {\n  await loadPosts();\n} catch (e) {\n  console.log(e.message);\n}', why: 'Отклонённый Promise без catch — красная ошибка. Ловим `.catch` или `try/catch`.' },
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
