/* TypeScript #3. Union, литеральные типы и сужение
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка, у каждой темы вопрос до объяснения и действие после. «Воронка типов» (свой вид narrow)
   оставлена: она по шагам показывает, как TypeScript сужает тип. Задания практики и домашнее задание прежние. */
(() => {
  const N_CODE = 'function format(value: string | number | null): string {\n  if (value === null) {\n    return "—";\n  }\n  if (typeof value === "string") {\n    return value.trim();\n  }\n  return value.toFixed(2);\n}';
  const ALL = ['string', 'number', 'null'];
  const N = [
    { line: 1, live: ['string', 'number', 'null'], say: 'Параметр — union: может быть строкой, числом или null. Пока не проверили — нельзя вызвать ни `.trim()`, ни `.toFixed()`.', term: 'union type — объединение' },
    { line: 2, live: ['string', 'number', 'null'], say: '`=== null` — проверка. TS следит за каждой веткой `if`.', term: 'type guard — проверка-страж' },
    { line: 3, live: ['null'], say: 'Внутри `if` TS точно знает: здесь value — только `null`.', term: 'narrowing — сужение' },
    { line: 5, live: ['string', 'number'], say: 'После `return` вариант `null` выбыл. Осталось `string | number`.' },
    { line: 6, live: ['string'], say: '`typeof value === "string"` — внутри только строка. `.trim()` разрешён.' },
    { line: 8, live: ['number'], say: 'Строку и null отсекли — осталось число. `.toFixed()` разрешён. TS всё вывел сам.' },
  ];

  window.LESSON = {
    track: 'ts', n: 3, title: 'Union, литеральные типы и сужение', standard: 2,
    methods: ['typeof', 'in', 'never', 'switch'],
    materials: {
      joint: { title: 'Практика: статусы и загрузка', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Дополнительно: светофор и оплата', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: статусы заказа', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Статусы заказа»

Описываем статусы заказа литеральными типами и события корзины размеченным объединением. Обрабатываем события через switch так, что TypeScript сам напомнит, если какое-то событие забыли.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (10 шагов):
• литеральный тип статуса и русские названия;
• union string | number и сужение через typeof;
• события корзины как размеченное объединение;
• switch по полю type и проверка never;
• значение или null и безопасная обработка.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать значение, которое бывает разного типа', 'union', '`string | number`: без проверки можно только общее у всех вариантов'],
        ['Ограничить значение списком слов', 'literal', '`"new" | "paid"` принимает только эти слова, опечатку видно сразу'],
        ['Сузить тип проверкой', 'narrow', 'После `typeof`, `===` или `in` TypeScript знает точный тип'],
        ['Описать состояние загрузки размеченным объединением', 'tagged', 'Общее поле `status` различает варианты и их поля'],
        ['Проверить, что `switch` разобрал все варианты', 'never', 'В `default` тип `never`: забытый вариант станет ошибкой'],
      ],
    },
    end: {
      next: 'функции, колбэки и дженерики: утилиты, которые работают с любыми данными.',
    },

    // «Без кода» (шаблон движка scene): касса принимает карту или наличные, размеры из списка, редактор с подсказкой
    scene: {
      main: {
        steps: [
          { art: 'phone', label: 'Касса', hello: 'Оплата', text: 'QR-код', from: 158, to: 214, say: 'Касса принимает карту или наличные. Оплату другим способом она не возьмёт.' },
          { art: 'box', label: 'Размеры', tag: 'S M L', say: 'Футболки бывают только S, M или L. Размера XXL в этой коробке нет.' },
          { art: 'editor', label: 'TypeScript', lines: ['let size: "S" | "M" | "L";', 'size = "XL";'], bad: [2, 7, 11], tip: 'нет такого размера', say: 'TypeScript подчёркивает значение, которого нет в списке вариантов.' },
        ],
        sum: 'Union разрешает только значения из списка вариантов.',
        term: 'union — одно из нескольких',
      },
    },

    views: {
      // Воронка типов: какие варианты остаются после каждой проверки
      narrow(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, N.length - 1)), t = N[i];
        const chips = ALL.map((k) => '<div class="nw-chip ' + k + ' ' + (t.live.includes(k) ? 'live' : 'gone') + '"><code>' + k + '</code><span>' + (t.live.includes(k) ? (t.live.length === 1 ? 'точно он' : 'возможен') : 'отсечён') + '</span></div>').join('');
        return '<div class="pair nw-pair"><div class="pane left"><div class="pane-heading"><span>main.ts</span><span>ШАГ ' + (i + 1) + ' / ' + N.length + '</span></div>' + h.codeWindow(N_CODE, { active: [t.line] }) + h.stepButtons(i, N.length) + '</div>'
          + '<div class="pane right"><div class="pane-heading"><span>ТИП value НА ЭТОЙ СТРОКЕ</span><span>наведите мышь в VS Code</span></div><div class="nw-funnel">' + chips + '</div>'
          + '<div class="nw-now">value: ' + h.hlJS(t.live.join(' | ')) + '</div><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div></div></div>';
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      union: {
        prompt: 'что скажет TS?', cols: 2,
        items: [
          ['let id: string | number;\nid = 42;', 'всё верно', 'boolean', 'Что скажет TS?', 'Число входит в список типов.'],
          ['let id: string | number;\nid = "A-42";', 'всё верно', 'boolean', 'Что скажет TS?', 'Строка тоже входит.'],
          ['let id: string | number;\nid = true;', 'ошибка', 'error', 'Что скажет TS?', 'boolean в списке нет.'],
          ['let id: string | number;\nid.toUpperCase();', 'ошибка', 'error', 'Что скажет TS?', 'А вдруг там число? У числа нет toUpperCase.'],
        ],
      },
      main: {
        prompt: 'какой тип внутри?', cols: 2,
        items: [
          ['// x: string | number\nif (typeof x === "string") { x }', 'string', 'string', 'Какой тип у x?', 'Проверка typeof оставила только строку.'],
          ['// x: string | number\nif (typeof x === "string") return;\nx', 'number', 'number', 'Какой тип у x?', 'Строку уже отсекли, осталось число.'],
          ['// v: string | null\nif (v) { v }', 'string', 'string', 'Какой тип у v?', 'null ложное значение: внутри if его нет.'],
          ['// x: string | string[]\nif (Array.isArray(x)) { x }', 'string[]', 'array', 'Какой тип у x?', 'Array.isArray оставила массив.'],
        ],
      },
      tagged: {
        prompt: 'можно ли прочитать поле?', cols: 2,
        items: [
          ['if (state.status === "error") {\n  state.message\n}', 'можно', 'boolean', 'Можно прочитать?', 'У варианта error есть message.'],
          ['state.data', 'ошибка', 'error', 'Можно без проверки?', 'data есть только у success. Сначала проверить status.'],
          ['if (state.status === "success") {\n  state.data\n}', 'можно', 'boolean', 'Можно прочитать?', 'После проверки TypeScript знает: это success.'],
          ['const s: LoadState = {\n  status: "done"\n};', 'ошибка', 'error', 'Подойдёт?', 'Варианта "done" в LoadState нет.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: union, литеральные типы и сужение. Union это «одно из нескольких»: строка или число. Литеральный тип это «только эти слова». Сужение: после проверки TypeScript понимает, что именно лежит в переменной.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.', type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Самый «умный» урок TS: здесь TypeScript начинает думать вместе с вами. Размеченные объединения потом будут везде: загрузка в React, ответы сервера в NestJS.' },
      { self: 'Разминка по уроку TS #2: у поля phone знак вопроса, его тип `string | undefined`. Без проверки TypeScript не даст взять длину.\n\n`string | undefined` это и есть union: «или то, или это». Сегодня разберём такие типы.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>поле с вопросом</em>', lead: 'Урок TS #2: необязательное поле.', minutes: 2,
        code: 'interface User {\n  name: string;\n  phone?: string;\n}\nconst u: User = { name: "Эмир" };\nu.phone.length;', question: 'Что скажет TS?', choices: ['Всё хорошо', "'u.phone' is possibly 'undefined'", 'phone does not exist', 'length is not a function'], correct: 1,
        explain: 'Тип phone `string | undefined`. Это и есть union: «или то, или это». Сегодня научимся работать с такими типами.', notes: 'Голосование. Спросите: «а как проверить, есть ли телефон?» Подведите к сужению.' },
      { self: 'Разминка по уроку JS #2: `typeof` говорит тип значения строкой.\n\nСегодня TypeScript будет понимать такие проверки: после `typeof` он знает, что лежит в переменной.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>typeof</em>', lead: 'Урок JS #2: тип значения.', minutes: 2,
        code: 'console.log(typeof "5");\nconsole.log(typeof 5);', question: 'Что выведется?', choices: ['string, потом number', 'number, потом number', 'string, потом string', 'Ошибка'], correct: 0,
        explain: '"5" в кавычках это строка, 5 без кавычек число. `typeof` говорит тип строкой. Сегодня TypeScript будет понимать такие проверки.', notes: 'Обе разминки про сегодняшнее: union (phone) и проверка typeof.' },

      // ── без кода
      { self: 'Union это «одно из нескольких»: значение может быть только из списка вариантов.\n\nТак же работает касса (карта или наличные) и коробка с размерами (S, M или L): другое не примут.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Union: значение <em>из списка вариантов</em>', lead: 'Другое значение TypeScript не пропустит.', minutes: 2,
        notes: 'Без кода. Спросите: «что ещё бывает только из списка?» Размер, статус заказа, день недели.' },

      // ── тема 1: union
      { self: 'Это новая запись, её ещё не объясняли. Вертикальная черта значит «или». Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'union', tag: 'как думаете', section: 'Union', title: 'Что скажет <em>TypeScript</em>?', lead: 'id: string | number. Черта значит «или».', minutes: 2,
        notes: 'Коварная последняя карточка: toUpperCase нельзя, ведь там может быть число.' },
      { self: 'Union записывают через вертикальную черту: `string | number` значит «строка или число».\n\nБез проверки можно использовать только то, что есть у всех вариантов. Метод строки на `string | number` вызвать нельзя: вдруг там число.\n\nСамый частый union: `number | null`, «значение или ничего».', id: 'union', focus: [[1, 4], [6, 7], [9, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'Union', title: 'Union: <em>одно из нескольких</em>', lead: 'Вертикальная черта значит «или».', minutes: 3,
        file: 'main.ts', code: 'let id: string | number;\nid = 42;          // ✓\nid = "A-42";      // ✓\nid = true;        // ✗ boolean не входит\n\nlet discount: number | null = null;\ndiscount = 10;\n\nfunction show(value: string | number) {\n  value.toUpperCase();   // ✗ а вдруг число?\n}',
        items: [['A | B', 'Значение может быть типа A или типа B.', 'union type — объединение типов'], ['Только общее', 'Без проверки можно только то, что есть у всех вариантов.', 'common members — общие свойства'], ['| null', '«Значение или ничего»: самый частый union.', 'nullable — может быть null']],
        notes: 'Ответ сервера: число или строка-id. Поле формы: число или пусто. Union честно описывает настоящие данные.' },
      { self: 'Проверьте себя: что можно положить в переменную с типом `string | number`?', type: 'quiz', vote: true, tag: 'проверка', section: 'Union', title: 'Что положить <em>в id</em>?', lead: 'let id: string | number', minutes: 2,
        code: 'let id: string | number;', question: 'Что можно положить в id?', choices: ['42 или "A-42"', 'Только числа', 'Что угодно', 'Только строки'], correct: 0,
        explain: 'Вертикальная черта значит «или»: значение должно подходить под один из типов.', notes: 'Голосование. Если разброс: минута с соседом.' },

      // ── тема 2: литеральные типы
      { self: 'Проверьте себя до объяснения: тип Status это два слова. Что скажет TypeScript на третье?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Литеральные типы', title: 'Что скажет <em>TypeScript</em>?', lead: 'type Status = "new" | "paid"', minutes: 2,
        code: 'type Status = "new" | "paid";\nlet s: Status = "piad";', question: 'Что скажет TS?', choices: ['Ошибка: такого значения нет', 'Всё хорошо', 's станет "paid"', 'Ошибка только при запуске'], correct: 0,
        explain: 'В типе Status только два слова. "piad" опечатка, и TypeScript её поймал.', notes: 'Голосование до объяснения: литеральные типы ещё не объясняли.' },
      { self: 'Литеральный тип это тип из одного конкретного значения: `"paid"` или `6`.\n\nUnion таких значений работает как выпадающий список: `"new" | "paid" | "shipped"`. Другое слово TypeScript не пропустит, и опечатку видно сразу.\n\nВ VS Code после кавычки появляются все варианты.', id: 'literal', focus: [[1, 1], [3, 5], [7, 8]], type: 'theory', tag: 'тема 2 из 5', section: 'Литеральные типы', title: 'Литеральные типы: <em>только эти слова</em>', lead: 'Не любая строка, а точный список.', minutes: 2,
        file: 'main.ts', code: 'type OrderStatus = "new" | "paid" | "shipped" | "delivered";\n\nlet status: OrderStatus = "new";\nstatus = "paid";        // ✓\nstatus = "deliverd";    // ✗ опечатка поймана\n\ntype Size = "S" | "M" | "L";\ntype Dice = 1 | 2 | 3 | 4 | 5 | 6;',
        items: [['Литеральный тип', 'Тип из одного значения: `"paid"`, `6`.', 'literal type — литеральный тип'], ['Список вариантов', 'Union литералов работает как выпадающий список.', 'literal union — объединение литералов'], ['Подсказки', 'После кавычки VS Code показывает все варианты.', 'autocomplete — автодополнение']],
        notes: 'Вспомните JS: status === "deliverd" молча даёт false. Здесь опечатку видно сразу.' },
      { self: 'Попробуйте сами: размер футболки бывает только S, M или L. Что вписать в тип?', type: 'try', tag: 'пропуски', section: 'Литеральные типы', title: 'Опишите <em>размер</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// размер футболки: только S, M или L']], file: 'main.ts', task: 'Какой тип у размера?',
        how: 'type Size = ___;\n\nlet mine: Size = "M";',
        answer: 'type Size = "S" | "M" | "L";\n\nlet mine: Size = "M";',
        lines: [['"S" | "M" | "L"', 'три слова через вертикальную черту: другое значение не пропустят.']],
        notes: 'Доп. вопрос: «что скажет TS на mine = "XL"?» Ошибка: такого размера нет.' },

      // ── тема 3: сужение
      { self: 'Новая идея: после проверки TypeScript понимает, какой тип остался. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'main', tag: 'как думаете', section: 'Сужение', title: 'Какой тип <em>внутри</em>?', lead: 'После проверки остаётся не весь union.', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версии. Подробно на следующем слайде и в воронке.' },
      { self: 'Сужение: после проверки TypeScript вычёркивает лишние варианты типа.\n\n`typeof` проверяет строку, число, boolean. `===` проверяет конкретное значение, например `null`. `in` проверяет, есть ли поле в объекте. `Array.isArray` отличает массив.\n\nВсе эти проверки вы знаете из JavaScript: теперь TypeScript их понимает.', id: 'narrow', focus: [[1, 1], [2, 2], [3, 4]], type: 'theory', tag: 'тема 3 из 5', section: 'Сужение', title: 'Сужение: <em>четыре проверки</em>', lead: 'После проверки TypeScript знает точный тип.', minutes: 2,
        file: 'main.ts', code: 'if (typeof x === "string") { … }   // string, number, boolean\nif (x === null) { … }              // конкретное значение\nif (Array.isArray(x)) { … }        // массив\nif ("data" in state) { … }         // есть ли поле\n\nuser.phone ?? "нет"                // запасное значение',
        items: [['typeof', 'Для простых типов: string, number, boolean.', 'typeof guard — проверка typeof'], ['=== и in', 'Конкретное значение или наличие поля.', 'narrowing — сужение'], ['Array.isArray', 'Отличить массив от одного значения.', 'Array.isArray']],
        notes: 'Важно: typeof null === "object" (JS #2), поэтому null проверяем через ===.' },
      { self: 'Воронка: после каждой проверки TypeScript вычёркивает лишние варианты. Листайте шаги и смотрите, какой тип у value на этой строке.', type: 'narrow', tag: 'воронка', section: 'Сужение', title: 'Сужение: <em>воронка типов</em>', lead: 'После каждой проверки лишние варианты вычеркнуты.', minutes: 2, steps: N.length,
        notes: 'На каждом шаге спрашивайте: «какие типы ещё возможны?» Потом покажите в VS Code: наведите мышь на value в разных строках.' },
      { self: 'Проверьте себя: параметр бывает строкой или массивом строк. Есть ли ошибка?', type: 'quiz', vote: true, tag: 'проверка', section: 'Сужение', title: 'Где <em>ошибка</em>?', lead: 'Параметр: строка или массив строк.', minutes: 2,
        code: 'function len(x: string | string[]) {\n  if (Array.isArray(x)) {\n    return x.length;\n  }\n  return x.toUpperCase().length;\n}', question: 'Есть ли ошибка?', choices: ['Да, в строке 3', 'Да, в строке 5', 'Нет, всё верно', 'Да, нужен any'], correct: 2,
        explain: 'В `if` x это `string[]`. После `return` осталась только `string`, и `.toUpperCase()` разрешён.', notes: 'Голосование. Пусть объяснят, почему в строке 5 ошибки нет.' },

      // ── тема 4: размеченное объединение
      { self: 'Состояние загрузки: loading, success с данными или error с текстом. Какие поля можно прочитать? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'tagged', tag: 'как думаете', section: 'Размеченное объединение', title: 'Можно ли <em>прочитать поле</em>?', lead: 'LoadState: loading, success с data, error с message.', minutes: 2,
        notes: 'Ключевой вопрос: «какой сейчас status?» Без проверки TypeScript не знает.' },
      { self: 'Размеченное объединение: у всех вариантов общее поле-метка с литеральным типом, например `status`. Остальные поля у каждого варианта свои.\n\nПосле проверки `state.status === "success"` TypeScript знает, что это успех, и разрешает `state.data`. Прочитать `data` в состоянии ошибки он не даст.\n\nЭто главный приём React и сервера: противоречивых состояний не бывает.', id: 'tagged', focus: [[1, 4], [6, 6], [7, 9]], type: 'theory', tag: 'тема 4 из 5', section: 'Размеченное объединение', title: 'Размеченное объединение: <em>загрузка</em>', lead: 'Общее поле-метка и свои поля у каждого варианта.', minutes: 3,
        file: 'main.ts', code: 'type LoadState =\n  | { status: "loading" }\n  | { status: "success"; data: string[] }\n  | { status: "error"; message: string };\n\nfunction render(state: LoadState): string {\n  if (state.status === "loading") return "Загрузка…";\n  if (state.status === "error") return "Ошибка: " + state.message;\n  return state.data.join(", ");   // TS знает: success\n}',
        items: [['Метка', 'Общее поле с литеральным типом: `status` или `type`.', 'discriminant — метка варианта'], ['Свои поля', '`data` только у success, `message` только у error.', 'discriminated union — размеченное объединение'], ['Защита', 'Прочитать `data` в состоянии ошибки TypeScript не даст.', 'impossible states — невозможные состояния']],
        notes: 'Сравните с JS: let loading, data, error. Три переменные, которые могут противоречить друг другу. Здесь противоречие невозможно.' },
      { self: 'Попробуйте сами: какую метку проверить, чтобы показать «Загрузка…»?', type: 'try', tag: 'пропуски', section: 'Размеченное объединение', title: 'Проверьте <em>метку</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// пока грузится: «Загрузка…»']], file: 'main.ts', task: 'Какое значение метки у загрузки?',
        how: 'if (state.status === ___) {\n  return "Загрузка…";\n}',
        answer: 'if (state.status === "loading") {\n  return "Загрузка…";\n}',
        lines: [['"loading"', 'значение метки варианта загрузки: литерал в кавычках.']],
        notes: 'Доп. вопрос: «а в какой ветке можно читать state.data?» Только в success.' },

      // ── тема 5: switch и never
      { self: 'Проверьте себя до объяснения: в события корзины добавили новое, а в switch для него нет case. Что сделает TypeScript?', type: 'quiz', vote: true, tag: 'как думаете', section: 'switch и never', title: 'Забыли <em>вариант</em>?', lead: 'Новое событие есть, case для него нет.', minutes: 2,
        code: 'type CartEvent =\n  | { type: "add" }\n  | { type: "clear" }\n  | { type: "discount" };   // новое', question: 'Что скажет TS, если в switch нет case "discount"?', choices: ['Подсветит default: вариант не разобран', 'Ничего не скажет', 'Ошибка только при запуске', 'switch сам добавит case'], correct: 0,
        explain: 'Если в default стоит проверка `never`, TypeScript покажет, что вариант "discount" не разобран.', notes: 'Голосование до объяснения. Правильный ответ верен только с never в default: об этом следующий слайд.' },
      { self: '`switch` по метке: в каждом `case` TypeScript сужает тип до одного варианта.\n\n`never` значит «такого не бывает». В `default` пишут `const check: never = e`: если все варианты разобраны, там действительно ничего не осталось.\n\nДобавили новое событие и забыли case: в `default` останется вариант, и TypeScript покажет ошибку.', id: 'never', focus: [[1, 4], [7, 10], [11, 13]], type: 'theory', tag: 'тема 5 из 5', section: 'switch и never', title: 'switch и <em>never</em>', lead: 'TypeScript напомнит, если вариант забыли.', minutes: 2,
        file: 'main.ts', code: 'type CartEvent =\n  | { type: "add"; title: string }\n  | { type: "remove"; title: string }\n  | { type: "clear" };\n\nfunction handle(e: CartEvent): string {\n  switch (e.type) {\n    case "add": return "+ " + e.title;\n    case "remove": return "− " + e.title;\n    case "clear": return "очищено";\n    default:\n      const check: never = e;   // все варианты разобраны?\n      return check;\n  }\n}',
        items: [['switch по метке', 'В каждом `case` TypeScript сужает тип до одного варианта.', 'switch narrowing — сужение в switch'], ['never', 'Тип «такого не бывает». Забыли вариант: ошибка в default.', 'never — невозможный'], ['Новое событие', 'Все switch, где его забыли, станут красными.', 'exhaustive check — проверка всех вариантов']],
        notes: 'Покажите вживую: добавьте { type: "discount" } в CartEvent, и default подсветится. Это спасает в больших проектах.' },
      { self: 'Проверьте себя: зачем в default пишут `const check: never = e`?', type: 'quiz', vote: true, tag: 'проверка', section: 'switch и never', title: 'Зачем <em>never</em>?', lead: 'В default: const check: never = e', minutes: 2,
        question: 'Зачем в default пишут const check: never = e?', choices: ['Если добавят вариант и забудут case, TS покажет ошибку', 'Чтобы switch работал быстрее', 'Чтобы выбросить ошибку при запуске', 'Это обязательная часть switch'], correct: 0,
        explain: 'В default не должно остаться вариантов. Забыли case, и TypeScript скажет, что значение не never.', notes: 'Голосование. Подведите к практике: события корзины.' },

      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки, потом сужаем тип.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какая проверка тут нужна?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>статусы и загрузка</em>', lead: 'Литеральные статусы, сужение и состояние загрузки каталога.', minutes: 25,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «какой тип тут возможен?», «какая проверка нужна?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока. Домашка: статусы заказа и события корзины.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: светофор и оплата. Литеральные типы, сужение и размеченное объединение.\n\nПосле каждого шага запускайте npm run check: 0 ошибок.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>светофор и оплата</em>', lead: 'Цвета светофора и три способа оплаты.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «по какому полю отличаем варианты?» Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Метод без проверки', problem: 'Хотели перевести значение в верхний регистр, а TS пишет: «toUpperCase does not exist».', ask: 'Что, если x — число?', bad: 'function f(x: string | number) {\n  return x.toUpperCase();\n}\n// TS2339', good: 'if (typeof x === "string") {\n  return x.toUpperCase();\n}\nreturn String(x);', why: 'У number нет toUpperCase. Сначала сужаем тип.' },
      { title: 'Опечатка в литерале', problem: 'Хотели статус «paid», а TS подчеркнул значение.', ask: 'Какие значения принимает этот тип?', bad: 'let s: "paid" | "new" = "piad";\n// TS2322', good: 'let s: "paid" | "new" = "paid";', why: 'Литеральный тип принимает только перечисленные значения.' },
      { title: 'typeof null', problem: 'Проверили typeof v === "object", а TS всё равно предупреждает про v.title.', ask: 'Какое значение тоже даёт "object"?', bad: 'if (typeof v === "object") {\n  v.title;   // ✗ v может быть null\n}', good: 'if (v !== null && typeof v === "object") { … }', why: '`typeof null === "object"` — старая ловушка JS. null проверяем отдельно.' },
      { title: 'Поле не того варианта', problem: 'Хотели взять data в состоянии loading, а TS пишет: «data does not exist».', ask: 'Есть ли data в этом варианте?', bad: 'if (state.status === "loading") {\n  state.data;\n}\n// TS2339', good: 'if (state.status === "success") {\n  state.data;\n}', why: 'В состоянии loading поля data нет — TS это знает.' },
      { title: 'let теряет литерал', problem: 'Хотели присвоить статус, а TS пишет: string нельзя положить в OrderStatus.', ask: 'Какой тип у переменной, объявленной через let?', bad: 'let s = "paid";\nconst x: OrderStatus = s;\n// string → OrderStatus ✗', good: 'let s: OrderStatus = "paid";', why: '`let` расширяет тип до string. Укажите тип явно.' },
      { title: 'Забыли вариант', problem: 'switch по типу события, а TS подчеркнул строку с never.', ask: 'Какой вариант забыли разобрать?', bad: 'switch (e.type) {\n  case "add": …\n  case "remove": …\n  default:\n    const c: never = e;  // ✗\n}', good: 'case "clear": return "очищено";', why: 'never подсветил вариант clear, который не разобрали.' },
    ],

    practice: {
      joint: {
        title: 'Статусы и загрузка', files: 'src/main.ts',
        tasks: [
          ['id', 'string | number', 'НОВОЕ: union'],
          ['Статус', '"new" | "paid" …', 'НОВОЕ: литералы'],
          ['Название', 'switch', 'JS #5'],
          ['Формат id', 'typeof', 'НОВОЕ: сужение'],
          ['Один или много', 'Array.isArray', 'сужение'],
          ['Загрузка', 'LoadState', 'НОВОЕ: размеченное'],
          ['Успех и ошибка', 'state.status', 'сужение по метке'],
          ['Пусто', 'data.length', 'ещё ветка'],
        ],
      },
      solo: {
        title: 'Светофор и оплата', files: 'src/main.ts',
        tasks: [
          ['Действие', '"red" | …', 'литералы'],
          ['Следующий', '(): Light', 'литерал в ответе'],
          ['Оплата', 'Payment', 'размеченное'],
          ['Наличные', 'method: "cash"', 'вариант'],
          ['Карта', 'last4', 'вариант'],
          ['QR', 'bank', 'вариант'],
          ['В число', 'typeof', 'сужение'],
          ['Гость', '| null', 'nullable'],
        ],
      },
    },

    glossary: [
      ['Объединение типов', 'union type', '«юнион»', 'string | number'],
      ['Литеральный тип', 'literal type', '«литерал»', '"paid"'],
      ['Сужение типа', 'narrowing', '«нэрроуинг»', 'if (typeof x === …)'],
      ['Проверка-страж', 'type guard', '«тайп гард»', 'typeof · in · ==='],
      ['Может быть null', 'nullable', '«наллабл»', 'number | null'],
      ['Размеченное объединение', 'discriminated union', '«дискриминированный юнион»', '{ status: … } | …'],
      ['Метка варианта', 'discriminant', '«дискриминант»', 'status · type'],
      ['Невозможный тип', 'never', '«невер»', 'const x: never'],
      ['Исчерпывающая проверка', 'exhaustive check', '«исчерпывающая»', 'default: never'],
      ['Псевдоним типа', 'type alias', '«тайп»', 'type Status = …'],
      ['Оператор in', 'in operator', '«ин»', '"data" in state'],
      ['Проверка массива', 'Array.isArray', '«из эррей»', 'Array.isArray(x)'],
      ['Расширение типа', 'widening', '«уайденинг»', 'let s = "a" → string'],
      ['Состояние', 'state', '«стейт»', 'LoadState'],
    ],

    summary: [
      ['Union', 'A | B', ['`string | number` — одно из.', 'Без проверки — только общее у всех.', '`number | null` — значение или ничего.']],
      ['Литералы', 'literal', ['`type Status = "new" | "paid"`.', 'Опечатка — ошибка компиляции.', '`const` даёт литерал, `let` — string.']],
      ['Сужение', 'narrowing', ['`typeof x === "string"` — примитивы.', '`=== null`, `in`, `Array.isArray`.', 'После `return` вариант выбывает.']],
      ['Размеченное объединение', 'discriminated', ['Общее поле-метка: `status` / `type`.', 'У каждого варианта свои поля.', 'Проверили метку — TS знает поля.']],
      ['switch', 'switch', ['`switch (e.type)` — сужение в каждом case.', 'Возвращаем значение из каждого case.', 'Подсказки вариантов после `case "`.']],
      ['never', 'exhaustive', ['`default: const c: never = e`.', 'Забыли вариант — ошибка.', 'Добавили вариант — TS покажет все места.']],
    ],
    exceptions: [
      'У union без проверки доступны только общие методы.',
      '`typeof null === "object"` — null проверяем через `===`.',
      '`let s = "paid"` — тип string, а не литерал.',
      'Литеральный тип не принимает похожую строку с опечаткой.',
      'В варианте без поля `data` прочитать `data` нельзя.',
      'Сужение действует только внутри `if` или после `return`.',
      '`if (x)` отсекает и `0`, и `""` — осторожно с числами.',
      'Метку размеченного объединения делайте литералом, не string.',
      'Забытый case ловит только проверка `never` в default.',
      'Пишите `| null` явно — иначе TS не заставит проверять.',
    ],
  };
})();
