/* TypeScript #3. Union, литеральные типы и сужение
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка, у каждой темы вопрос до объяснения и действие после. «Воронка типов» (свой вид narrow)
   оставлена: она по шагам показывает, как TypeScript сужает тип. Домашнее задание прежнее.
   01.01: практика «Роли и доставка» вместо «Статусы и загрузка»: не повторяет слайды и домашнее, never пробуют в шаге 3.
   01.01: вместо «Печатаем код» проект урока «Карманный кот», домашнее сокращено до 7 шагов и бонуса (docs/PRACTICE.md).
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка… особенно на этапе объяснения с картинкой»): код тем взят
   из магазина (заказ, скидка, оценка, корзина), новое строится от знакомого («раньше string → теперь список слов», «switch в JS
   молча пропустит событие → never напомнит»); «без кода» показывает и сужение (кассир узнал способ оплаты); темы по 3 минуты. */
(() => {
  const N_CODE = 'function format(value: string | number | null): string {\n  if (value === null) {\n    return "нет";\n  }\n  if (typeof value === "string") {\n    return value.trim();\n  }\n  return value.toFixed(2);\n}';
  const ALL = ['string', 'number', 'null'];
  const N = [
    { line: 1, live: ['string', 'number', 'null'], say: 'value это union: строка, число или null. Пока нет проверки, нельзя вызвать ни `.trim()`, ни `.toFixed()`.', term: 'union type — объединение' },
    { line: 2, live: ['string', 'number', 'null'], say: '`value === null` это проверка. TypeScript следит, что остаётся в каждой ветке `if`.', term: 'type guard — проверка-страж' },
    { line: 3, live: ['null'], say: 'Внутри этого `if` TypeScript знает: value здесь только `null`.', term: 'narrowing — сужение' },
    { line: 5, live: ['string', 'number'], say: 'Ветка с null закончилась `return`. Ниже null уже не дойдёт: осталось `string | number`.' },
    { line: 6, live: ['string'], say: 'Внутри `typeof value === "string"` только строка, поэтому `.trim()` разрешён.' },
    { line: 8, live: ['number'], say: 'Строку и null отсекли, осталось число, и `.toFixed()` разрешён. Тип TypeScript вывел сам.' },
  ];

  window.LESSON = {
    track: 'ts', n: 3, title: 'Union, литеральные типы и сужение', standard: 2,
    methods: ['typeof', 'isArray', 'never', 'switch'],
    materials: {
      joint: { title: 'Практика: роли и доставка', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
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

Что нужно сделать (7 шагов):
• литеральный тип статуса и словарь русских названий;
• значение или null: заказа может не быть;
• цена числом или строкой и сужение через typeof;
• события корзины как размеченное объединение, среди них скидка;
• журнал событий: switch по метке и проверка never;
• сумма добавленного через reduce.

В шагах написано, какой нужен результат, а код вы пишете сами. В конце есть бонус по желанию: корзина целиком.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать значение, которое бывает разного типа', 'union', '`string | number`: без проверки можно только общее у всех вариантов'],
        ['Ограничить значение списком слов', 'literal', '`"new" | "paid"` принимает только эти слова, опечатку видно сразу'],
        ['Сузить тип проверкой', 'narrow', 'После `typeof`, `=== null` или `Array.isArray` TypeScript знает тип'],
        ['Описать состояние загрузки размеченным объединением', 'tagged', 'Общее поле `status` различает варианты и их поля'],
        ['Проверить, что `switch` разобрал все варианты', 'never', 'В `default` тип `never`: забытый вариант станет ошибкой'],
      ],
    },
    end: {
      next: 'функции, колбэки и дженерики: утилиты, которые работают с любыми данными.',
    },

    // «Без кода» (шаблон движка scene): касса принимает карту или наличные (union), размеры только из списка (литералы),
    // TypeScript подчёркивает чужое значение, кассир узнал способ оплаты и действует по нему (сужение)
    scene: {
      main: {
        steps: [
          { art: 'till', label: 'Касса', ways: ['Карта', 'Наличные'], say: 'Касса принимает оплату картой или наличными. QR-кода в этом списке нет, его не примут.' },
          { art: 'box', label: 'Размеры', tag: 'S · M · L', inside: 'shirts', no: 'XL', say: 'Футболки в коробке только S, M или L. Футболку XL в неё не положат.' },
          { art: 'editor', label: 'TypeScript', lines: ['let size: "S" | "M" | "L";', 'size = "XL";'], bad: [2, 7, 11], tip: 'нет такого размера', say: 'TypeScript так же подчёркивает значение, которого нет в списке вариантов.' },
          { art: 'till', label: 'Проверка', ways: ['Карта', 'Наличные'], pick: 0, say: 'Покупатель нажал «Карта». Теперь кассир знает способ: протягивает терминал и сдачу не считает.' },
        ],
        sum: 'Значение бывает одним из списка, а проверка показывает, каким именно.',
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
          ['function show(id: string | number) {\n  id.toUpperCase();\n}', 'ошибка', 'error', 'Что скажет TS?', 'А вдруг там число? У числа нет toUpperCase.'],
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
      { self: 'Union это «одно из нескольких»: значение бывает только одним из вариантов в списке. Так касса принимает карту или наличные, а в коробку кладут футболки только S, M или L.\n\nПоследний шаг про сужение: покупатель выбрал способ оплаты, и кассир знает, что делать дальше. TypeScript после проверки тоже знает, какой вариант пришёл.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Union: значение <em>из списка вариантов</em>', lead: 'А проверка показывает, какой именно вариант пришёл.', minutes: 2,
        notes: 'Без кода. На первом шаге спросите: «что ещё бывает только из списка?» Размер, статус заказа, день недели. На последнем: «почему кассир не готовит сдачу?» Он уже узнал способ оплаты. Это сужение: дальше в уроке TypeScript будет делать так же.' },

      // ── тема 1: union
      { self: 'Это новая запись, её ещё не объясняли. Вертикальная черта значит «или». Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'union', tag: 'как думаете', section: 'Union', title: 'Что скажет <em>TypeScript</em>?', lead: 'id: string | number. Черта значит «или».', minutes: 2,
        notes: 'Коварная последняя карточка: toUpperCase нельзя, ведь там может быть число.' },
      { self: 'Union записывают через вертикальную черту: `string | number` значит «строка или число». Номер заказа из базы бывает числом `42`, а у заказа с сайта строкой `"A-42"`: один тип описывает оба случая.\n\n`number | null` значит «число или ничего»: скидки может не быть.\n\nБез проверки можно делать только то, что подходит всем вариантам. Приклеить к строке можно и число, и строку. А `toUpperCase` есть только у строки: вдруг там число?', id: 'union', focus: [[1, 4], [6, 8], [10, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'Union', title: 'Union: <em>одно из нескольких</em>', lead: 'Черта значит «или».', minutes: 3,
        file: 'main.ts', code: '// id заказа: число из базы или строка с буквами\nlet orderId: string | number = 42;\norderId = "A-42";       // ✓ строка есть в списке\norderId = true;         // ✗ boolean в списке нет\n\n// скидки может не быть\nlet discount: number | null = null;\ndiscount = 10;          // ✓\n\nfunction printId(id: string | number) {\n  console.log("Заказ №" + id);   // ✓ склеить можно и то, и другое\n  id.toUpperCase();              // ✗ а вдруг там число?\n}',
        items: [['A | B', 'Строка или число.', 'union type — объединение типов'], ['| null', 'Скидки может не быть.', 'nullable — может быть null'], ['Только общее', 'Без проверки: что есть у всех.', 'common members — общие свойства']],
        notes: 'Спросите: «почему на строке 12 ошибка, а на строке 11 нет?» Плюс приклеивает к строке и число, и строку, а toUpperCase у числа нет. Покажите в VS Code: наведите мышь на id, TypeScript пишет string | number.' },
      { self: 'Проверьте себя: функция считает цену со скидкой, а скидки может не быть. Что скажет TypeScript?', type: 'quiz', vote: true, tag: 'проверка', section: 'Union', title: 'Вычесть <em>скидку</em>?', lead: 'discount: number | null', minutes: 1,
        code: 'function total(price: number, discount: number | null) {\n  return price - discount;\n}', question: 'Что скажет TS?', choices: ["'discount' is possibly 'null'", 'Всё хорошо', 'price is not a number', 'Ошибка будет только при запуске'], correct: 0,
        explain: 'Скидка может быть `null`, а вычесть null нельзя. Сначала нужна проверка: как её писать, разберём в теме «Сужение».', notes: 'Голосование. Сравните с разминкой: там было possibly undefined, здесь possibly null. Смысл один: «а вдруг там пусто?»' },

      // ── тема 2: литеральные типы
      { self: 'Проверьте себя до объяснения: тип Status это два слова. Что скажет TypeScript на третье?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Литеральные типы', title: 'Что скажет <em>TypeScript</em>?', lead: 'type Status = "new" | "paid"', minutes: 2,
        code: 'type Status = "new" | "paid";\nlet s: Status = "piad";', question: 'Что скажет TS?', choices: ['Ошибка: такого значения нет', 'Всё хорошо', 's станет "paid"', 'Ошибка только при запуске'], correct: 0,
        explain: 'В типе Status только два слова. "piad" опечатка, и TypeScript её поймал.', notes: 'Голосование до объяснения: литеральные типы ещё не объясняли.' },
      { self: 'Раньше статус заказа писали типом `string`. Тогда подходит любая строка, и опечатку `"deliverd"` никто не заметит.\n\nЛитеральный тип это тип из одного конкретного значения: `"paid"` или `5`. Union таких значений работает как выпадающий список. Другое слово TypeScript не пропустит и даже подскажет верное.\n\n`type` вы знаете с урока TS #2: он даёт имя типу, чтобы не повторять список.', id: 'literal', focus: [[1, 2], [4, 8], [10, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'Литеральные типы', title: 'Литеральные типы: <em>только эти слова</em>', lead: 'Значение только из списка слов.', minutes: 3,
        file: 'main.ts', code: '// раньше: статус любой строкой\nlet oldStatus: string = "deliverd";   // ✓ опечатку никто не заметил\n\n// теперь: только эти слова\ntype OrderStatus = "new" | "paid" | "shipped" | "delivered";\nlet status: OrderStatus = "new";\nstatus = "paid";          // ✓\nstatus = "deliverd";      // ✗ такого слова нет в списке\n\n// число тоже бывает литералом: оценка товара\ntype Rating = 1 | 2 | 3 | 4 | 5;\nlet stars: Rating = 6;    // ✗ шести звёзд не бывает',
        items: [['Раньше: string', 'Опечатку не видно.', 'string — любая строка'], ['Список слов', 'Другое слово подчеркнёт.', 'literal type — литеральный тип'], ['Числа тоже', 'Оценка от 1 до 5.', 'literal union — объединение литералов']],
        notes: 'На строке 8 TypeScript пишет: Did you mean "delivered"? Он сам предлагает верное слово. Покажите в VS Code: наберите status = " и посмотрите список. Спросите: «где ещё в магазине нужен список слов?» Размер, способ оплаты, роль пользователя.' },
      { self: 'Попробуйте сами: размер футболки бывает только S, M или L. Что вписать в тип?', type: 'try', tag: 'пропуски', section: 'Литеральные типы', title: 'Опишите <em>размер</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// размер футболки: только S, M или L']], file: 'main.ts', task: 'Какой тип у размера?',
        how: 'type Size = ___;\n\nlet mine: Size = "M";',
        answer: 'type Size = "S" | "M" | "L";\n\nlet mine: Size = "M";',
        lines: [['"S" | "M" | "L"', 'три слова через вертикальную черту: другое значение не пропустят.']],
        notes: 'Доп. вопрос: «что скажет TS на mine = "XL"?» Ошибка: такого размера нет.' },

      // ── тема 3: сужение
      { self: 'Новая идея: после проверки TypeScript понимает, какой тип остался. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'main', tag: 'как думаете', section: 'Сужение', title: 'Какой тип <em>внутри</em>?', lead: 'После проверки остаётся не весь union.', minutes: 2,
        notes: 'Пусть 2–3 человека скажут версии. Подробно на следующем слайде и в воронке.' },
      { self: 'Сужение: после проверки TypeScript вычёркивает лишние варианты типа. Проверки те же, что вы писали в JavaScript, только теперь TypeScript их понимает.\n\n`typeof` отличает строку от числа. `=== null` отсекает пустое значение. `Array.isArray` отвечает, массив это или нет.\n\nПосле `return` проверенный вариант дальше не идёт: ниже остаются только другие.', id: 'narrow', focus: [[1, 4], [6, 9], [11, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Сужение', title: 'Сужение: <em>проверка уточняет тип</em>', lead: 'После проверки TypeScript знает точный тип.', minutes: 3,
        file: 'main.ts', code: 'function toPrice(value: string | number): number {\n  if (typeof value === "string") return Number(value);\n  return value;        // здесь number\n}\n\nfunction greet(name: string | null): string {\n  if (name === null) return "Здравствуйте, гость";\n  return "Здравствуйте, " + name;  // здесь string\n}\n\nfunction toList(tags: string | string[]): string[] {\n  if (Array.isArray(tags)) return tags;  // массив\n  return [tags];                         // строка\n}',
        items: [['typeof', 'Строка или число.', 'type guard — проверка-страж'], ['=== null', 'Отсекает только null, а `if (x)` ещё и 0.', 'narrowing — сужение'], ['Array.isArray', 'Массив или одно значение.', 'Array.isArray — «это массив?»']],
        notes: 'typeof null даёт "object" (урок JS #2), поэтому null проверяем через ===. Спросите про строку 3: «почему здесь value можно вернуть как число?» Строку уже вернули строкой выше. В практике то же самое: формат id через typeof и «один или много» через Array.isArray.' },
      { self: 'Воронка: после каждой проверки TypeScript вычёркивает лишние варианты. Листайте шаги и смотрите, какой тип у value на этой строке.', type: 'narrow', tag: 'воронка', section: 'Сужение', title: 'Сужение: <em>воронка типов</em>', lead: 'После каждой проверки лишние варианты вычеркнуты.', minutes: 2, steps: N.length,
        notes: 'На каждом шаге спрашивайте: «какие типы ещё возможны?» Потом покажите в VS Code: наведите мышь на value в разных строках.' },
      { self: 'Проверьте себя: параметр бывает строкой или массивом строк. Есть ли ошибка?', type: 'quiz', vote: true, tag: 'проверка', section: 'Сужение', title: 'Где <em>ошибка</em>?', lead: 'Параметр: строка или массив строк.', minutes: 1,
        code: 'function len(x: string | string[]) {\n  if (Array.isArray(x)) {\n    return x.length;\n  }\n  return x.toUpperCase().length;\n}', question: 'Есть ли ошибка?', choices: ['Да, в строке 3', 'Да, в строке 5', 'Нет, всё верно', 'Да, нужен any'], correct: 2,
        explain: 'В `if` x это `string[]`. После `return` осталась только `string`, и `.toUpperCase()` разрешён.', notes: 'Голосование. Пусть объяснят, почему в строке 5 ошибки нет.' },

      // ── тема 4: размеченное объединение
      { self: 'Состояние загрузки: loading, success с данными или error с текстом. Какие поля можно прочитать? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'tagged', tag: 'как думаете', section: 'Размеченное объединение', title: 'Можно ли <em>прочитать поле</em>?', lead: 'LoadState: loading, success с data, error с message.', minutes: 2,
        notes: 'Главный вопрос: «какой сейчас status?» Без проверки TypeScript не знает.' },
      { self: 'Без TypeScript загрузку часто держат в трёх переменных: `loading`, `data`, `error`. Они могут спорить друг с другом: загрузка ещё идёт, а ошибка уже показана.\n\nРазмеченное объединение описывает каждое состояние отдельно. У всех вариантов общее поле-метка `status` с литеральным типом, остальные поля у каждого свои.\n\nПосле проверки `state.status === "success"` TypeScript разрешает `state.data`. Прочитать `data` в состоянии ошибки он не даст.', id: 'tagged', focus: [[1, 4], [3, 4], [6, 10]], type: 'theory', tag: 'тема 4 из 5', section: 'Размеченное объединение', title: 'Размеченное объединение: <em>загрузка</em>', lead: 'Общая метка и свои поля.', minutes: 3,
        file: 'main.ts', code: 'type LoadState =\n  | { status: "loading" }\n  | { status: "success"; data: string[] }\n  | { status: "error"; message: string };\n\nfunction render(state: LoadState): string {\n  if (state.status === "loading") return "Загрузка…";\n  if (state.status === "error") return "Ошибка: " + state.message;\n  return state.data.join(", ");   // TS знает: success\n}',
        items: [['Метка', 'Общее поле-литерал: `status`.', 'discriminant — метка варианта'], ['Свои поля', '`data` у success, `message` у error.', 'discriminated union — размеченное объединение'], ['Проверка метки', 'После проверки поля открыты.', 'narrowing — сужение по метке']],
        notes: 'Спросите: «у какого status есть data?» Только у success. Так описывают загрузку каталога в React и ответы сервера в NestJS: это будет в следующих разделах курса.' },
      { self: 'Попробуйте сами: что вписать, чтобы показать «Загрузка…» и текст ошибки?', type: 'try', tag: 'пропуски', section: 'Размеченное объединение', title: 'Проверьте <em>метку</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['типы', '// загрузка: «Загрузка…», ошибка: её текст\ntype LoadState =\n  | { status: "loading" }\n  | { status: "success"; data: string[] }\n  | { status: "error"; message: string };']], file: 'main.ts', task: 'Какая метка у загрузки и какое поле у ошибки?',
        how: 'if (state.status === ___) {\n  return "Загрузка…";\n}\nif (state.status === "error") {\n  return "Ошибка: " + state.___;\n}',
        answer: 'if (state.status === "loading") {\n  return "Загрузка…";\n}\nif (state.status === "error") {\n  return "Ошибка: " + state.message;\n}',
        lines: [['"loading"', 'значение метки у варианта загрузки: литерал в кавычках.'], ['message', 'своё поле варианта error: текст ошибки.']],
        notes: 'Доп. вопрос: «а в какой ветке можно читать state.data?» Только в success.' },

      // ── тема 5: switch и never
      { self: 'Вспомним switch из урока JS #5. Для события "discount" в switch нет case. Что выведет программа?', type: 'quiz', vote: true, tag: 'как думаете', section: 'switch и never', title: 'Забыли <em>case</em>?', lead: 'Новое событие есть, case для него нет.', minutes: 2,
        code: 'type CartEvent =\n  | { type: "add" }\n  | { type: "clear" }\n  | { type: "discount" };   // новое событие\n\nfunction handle(e: CartEvent) {\n  switch (e.type) {\n    case "add": return "+1";\n    case "clear": return "очищено";\n  }\n}\nconsole.log(handle({ type: "discount" }));', question: 'Что выведет console.log?', choices: ['undefined', '"+1"', '"очищено"', 'Ошибку'], correct: 0,
        explain: 'Ни один case не подошёл, switch молча ничего не сделал, и функция вернула `undefined`. Забытый case заметит только покупатель. Сейчас научим TypeScript напоминать о нём.', notes: 'Голосование до объяснения. Спросите: «как найти все такие switch в большом проекте?» Подведите к never.' },
      { self: '`switch` по метке: в каждом `case` TypeScript сужает тип до одного варианта, поэтому в case "add" доступно `e.title`.\n\n`never` значит «такого не бывает»: в переменную типа never ничего положить нельзя. В `default` пишут `const check: never = e`. Если все варианты разобраны, до default ничего не доходит, и ошибки нет.\n\nДобавили событие и забыли case: оно попадёт в default, и TypeScript подчеркнёт строку с never.', id: 'never', focus: [[6, 9], [10, 12], [11, 11]], type: 'theory', tag: 'тема 5 из 5', section: 'switch и never', title: 'switch и <em>never</em>', lead: 'TypeScript напомнит, если вариант забыли.', minutes: 3,
        file: 'main.ts', code: 'type CartEvent =\n  | { type: "add"; title: string }\n  | { type: "remove"; title: string }\n  | { type: "clear" };\nfunction handle(e: CartEvent): string {\n  switch (e.type) {\n    case "add": return "+ " + e.title;\n    case "remove": return "− " + e.title;\n    case "clear": return "очищено";\n    default:\n      const check: never = e;   // всё разобрано?\n      return check;\n  }\n}',
        items: [['case', 'В каждом case один вариант.', 'switch narrowing — сужение в switch'], ['never', 'Тип «такого не бывает».', 'never — невозможный'], ['Забыли case', 'Строка с never станет красной.', 'exhaustive check — проверка всех вариантов']],
        notes: 'Покажите вживую: удалите case "clear", и строка с never станет красной: Type { type: "clear" } is not assignable to type never. Прочитайте ошибку вслух: «clear нельзя положить в never», значит clear не разобран. Если спросят про `return check`: функция обещает вернуть string, а never подходит к любому типу, поэтому так можно.' },
      { self: 'Проверьте себя: зачем в default пишут `const check: never = e`?', type: 'quiz', vote: true, tag: 'проверка', section: 'switch и never', title: 'Зачем <em>never</em>?', lead: 'В default: const check: never = e', minutes: 1,
        question: 'Зачем в default пишут const check: never = e?', choices: ['Если добавят вариант и забудут case, TS покажет ошибку', 'Чтобы switch работал быстрее', 'Чтобы выбросить ошибку при запуске', 'Это обязательная часть switch'], correct: 0,
        explain: 'В default не должно остаться вариантов. Забыли case, и TypeScript скажет, что значение не never.', notes: 'Голосование. Подведите к практике: там never проверяет, что названы все роли.' },

      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки, потом сужаем тип.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «какая проверка тут нужна?»' },
      { type: 'type', project: 'Карманный кот', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Карманный кот»</em>', lead: 'Печатаете код и сразу видите, как кот оживает.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Спросите: «почему часы есть только у спящего кота?» Это свои поля варианта. Кто закончил, пусть добавит настроение play: TypeScript подчеркнёт строку с never.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>роли и доставка</em>', lead: 'Роль пользователя, номер заказа и где сейчас курьер.', minutes: 15,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «какой тип тут возможен?», «какая проверка нужна?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Домашка: статусы заказа и события корзины.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: светофор и оплата. Литеральные типы, сужение и размеченное объединение.\n\nПосле каждого шага запускайте npm run check: 0 ошибок.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>светофор и оплата</em>', lead: 'Цвета светофора, способы оплаты и скидка.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «по какому полю отличаем варианты?» Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Метод без проверки', problem: 'Хотели перевести значение в верхний регистр, а TS пишет: «toUpperCase does not exist».', ask: 'Что, если x это число?', bad: 'function f(x: string | number) {\n  return x.toUpperCase();\n}\n// TS2339', good: 'if (typeof x === "string") {\n  return x.toUpperCase();\n}\nreturn String(x);', why: 'У number нет toUpperCase. Сначала сужаем тип.' },
      { title: 'Опечатка в литерале', problem: 'Хотели статус «paid», а TS подчеркнул значение.', ask: 'Какие значения принимает этот тип?', bad: 'let s: "paid" | "new" = "piad";\n// TS2322', good: 'let s: "paid" | "new" = "paid";', why: 'Литеральный тип принимает только перечисленные значения.' },
      { title: 'typeof null', problem: 'Проверили typeof v === "object", а TS всё равно предупреждает про v.title.', ask: 'Какое значение тоже даёт "object"?', bad: '// v: { title: string } | null\nif (typeof v === "object") {\n  v.title;   // ✗ v может быть null\n}', good: 'if (v !== null) {\n  v.title;   // ✓\n}', why: '`typeof null` даёт "object": старая ловушка JS. null отсекаем проверкой `!== null`.' },
      { title: 'Поле не того варианта', problem: 'Хотели взять data в состоянии loading, а TS пишет: «data does not exist».', ask: 'Есть ли data в этом варианте?', bad: 'if (state.status === "loading") {\n  state.data;\n}\n// TS2339', good: 'if (state.status === "success") {\n  state.data;\n}', why: 'В состоянии loading поля data нет, и TS это знает.' },
      { title: 'let теряет литерал', problem: 'Хотели присвоить статус, а TS пишет: string нельзя положить в OrderStatus.', ask: 'Какой тип у переменной, объявленной через let?', bad: 'let s = "paid";\nconst x: OrderStatus = s;\n// string → OrderStatus ✗', good: 'let s: OrderStatus = "paid";', why: '`let` расширяет тип до string. Укажите тип явно.' },
      { title: 'Забыли вариант', problem: 'switch по типу события, а TS подчеркнул строку с never.', ask: 'Какой вариант забыли разобрать?', bad: 'switch (e.type) {\n  case "add": …\n  case "remove": …\n  default:\n    const c: never = e;  // ✗\n}', good: 'case "clear": return "очищено";', why: 'never подсветил вариант clear, который не разобрали.' },
    ],

    practice: {
      joint: {
        title: 'Роли и доставка', files: 'src/main.ts',
        tasks: [
          ['id', 'string | number', 'НОВОЕ: union'],
          ['Роль', '"guest" | "client" …', 'НОВОЕ: литералы'],
          ['Название роли', 'switch', 'НОВОЕ: never'],
          ['Формат id', 'typeof', 'НОВОЕ: сужение'],
          ['Доставка', 'Delivery', 'НОВОЕ: размеченное'],
          ['В пути и привезли', 'd.status', 'сужение по метке'],
          ['Пусто', 'items.length', 'ещё ветка'],
          ['Один или много', 'Array.isArray', 'если успели'],
        ],
      },
      solo: {
        title: 'Светофор и оплата', files: 'src/main.ts',
        tasks: [
          ['Действие', '"red" | …', 'литералы'],
          ['Следующий', '(): Light', 'литерал в ответе'],
          ['Оплата', 'Payment', 'размеченное'],
          ['Карта', 'last4', 'вариант'],
          ['QR', 'bank', 'вариант'],
          ['Все способы', 'Method', 'массив литералов'],
          ['Цена со скидкой', '| null', 'nullable'],
          ['Когда заходил', '=== null', '0 это не null'],
        ],
      },
    },

    glossary: [
      ['Объединение типов', 'union type', '«юнион»', 'string | number'],
      ['Литеральный тип', 'literal type', '«литерал»', '"paid"'],
      ['Сужение типа', 'narrowing', '«нэрроуинг»', 'if (typeof x === …)'],
      ['Проверка-страж', 'type guard', '«тайп гард»', 'typeof · === · Array.isArray'],
      ['Может быть null', 'nullable', '«наллабл»', 'number | null'],
      ['Размеченное объединение', 'discriminated union', '«дискриминированный юнион»', '{ status: … } | …'],
      ['Метка варианта', 'discriminant', '«дискриминант»', 'status · type'],
      ['Невозможный тип', 'never', '«невер»', 'const x: never'],
      ['Исчерпывающая проверка', 'exhaustive check', '«исчерпывающая»', 'default: never'],
      ['Псевдоним типа', 'type alias', '«тайп»', 'type Status = …'],
      ['Проверка массива', 'Array.isArray', '«из эррей»', 'Array.isArray(x)'],
      ['Расширение типа', 'widening', '«уайденинг»', 'let s = "a" → string'],
      ['Состояние', 'state', '«стейт»', 'LoadState'],
    ],

    summary: [
      ['Union', 'A | B', ['`string | number`: строка или число.', 'Без проверки только общее у всех.', '`number | null`: значение или ничего.']],
      ['Литералы', 'literal', ['`type Status = "new" | "paid"`.', 'Опечатку TypeScript подчеркнёт.', '`let s = "paid"` без типа даёт string.']],
      ['Сужение', 'narrowing', ['`typeof x === "string"`: строка или число.', '`=== null` и `Array.isArray(x)`.', 'После `return` вариант выбывает.']],
      ['Размеченное объединение', 'discriminated', ['Общее поле-метка: `status` или `type`.', 'У каждого варианта свои поля.', 'Проверили метку, и TS знает поля.']],
      ['switch', 'switch', ['`switch (e.type)`: в каждом case один вариант.', 'Возвращаем значение из каждого case.', 'После `case` VS Code подсказывает варианты.']],
      ['never', 'exhaustive', ['`default: const c: never = e`.', 'Забыли вариант: строка с never красная.', 'Добавили вариант: TS подчеркнёт каждый switch без него.']],
    ],
    exceptions: [
      'У union без проверки доступны только общие методы.',
      '`typeof null` даёт "object": null проверяем через `===`.',
      '`let s = "paid"` без типа получает string.',
      'Литеральный тип не принимает похожую строку с опечаткой.',
      'В варианте без поля `data` прочитать `data` нельзя.',
      'Сужение действует только внутри `if` или после `return`.',
      '`if (x)` отсекает и `0`, и `""`: у чисел проверяйте `!== null`.',
      'Метку размеченного объединения делайте литералом, не string.',
      'Без `never` в default забытый case легко пропустить: функция вернёт undefined.',
      'Пишите `| null` явно: тогда TS заставит проверить.',
    ],
  };
})();
