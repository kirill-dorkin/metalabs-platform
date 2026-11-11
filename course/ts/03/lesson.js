/* TypeScript #3. Union, литеральные типы и сужение */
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
    track: 'ts', n: 3, title: 'Union, литеральные типы и сужение',
    methods: ['typeof', 'in', 'never', 'switch'],
    materials: {
      joint: { title: 'Вместе: статусы и загрузка', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Самостоятельно: светофор и оплата', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: статусы заказа', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Статусы заказа»

Описываем статусы заказа литеральными типами и события корзины размеченным объединением. Обрабатываем события через switch так, что TypeScript сам напомнит, если какое-то событие забыли.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• литеральный тип статуса и русские названия;
• union string | number и сужение через typeof;
• события корзины как размеченное объединение;
• switch по полю type и проверка never;
• значение или null — и безопасная обработка.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Или то,<br><span>или это</span>',
      sub: 'Union — «одно из нескольких». Литеральные типы — «только эти слова». Сужение — TS понимает, что именно лежит в переменной после проверки.',
      pills: ['string | number', '"new" | "paid"', 'typeof', 'in', 'switch', 'never'],
      console: [['let id: string | number', '✓', 'string'], ['status = "deliverd"', 'TS2322', 'error'], ['if (typeof id === "number")', 'id: number', 'number'], ['default: never', 'всё учтено', 'boolean']],
      input: 'type Status = "new" | "paid" | "shipped";',
      caption: 'union',
    },
    end: {
      h1: 'Проверил —<br><em>TS понял тип.</em>',
      p: 'Union описывает несколько вариантов, литеральные типы — точный список значений. После проверки typeof, === или in TS сужает тип. Размеченное объединение с полем status или type — главный приём React и бэкенда, а never напоминает о забытых вариантах.',
      tags: ['string | number', '"loading" | "error"', 'typeof x === "string"', '"data" in state', 'switch (e.type)', 'const _: never = e'],
      next: 'функции, колбэки и дженерики — пишем утилиты, которые работают с любыми данными.',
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
      main: {
        prompt: 'какой тип внутри?', cols: 4,
        items: [['if (typeof x === "string")', 'string', 'string'], ['…else (x: string | number)', 'number', 'number'], ['s: "a" | "b"; s = "c"', 'TS2322', 'error'], ['v: string | null; if (v)', 'string', 'string'],
          ['if (Array.isArray(x))', 'string[]', 'array'], ['"data" in state', 'вариант с data', 'object'], ['const s = "new"', '"new"', 'string'], ['let s = "new"', 'string', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'TypeScript #3. Самый «умный» урок TS: union и сужение. Именно здесь TS начинает думать вместе с вами. Размеченные объединения потом будут везде: состояние загрузки в React, ответы API в Nest. План: 5 — разминка, 40 — теория с воронкой, 25 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>TS #2</em>', lead: 'Необязательное поле.', minutes: 2,
        code: 'interface User {\n  name: string;\n  phone?: string;\n}\nconst u: User = { name: "Эмир" };\nu.phone.length;', question: 'Что скажет TS?', choices: ['Всё хорошо', "'u.phone' is possibly 'undefined'", 'phone does not exist', 'length is not a function'], correct: 1,
        explain: 'Тип phone — `string | undefined`. Это и есть union! Сегодня научимся работать с такими типами.', notes: '' },
      { type: 'theory', tag: 'union', section: 'Union', title: 'Union — <em>одно из нескольких</em>', lead: 'Вертикальная черта: «или».', minutes: 3,
        code: 'let id: string | number;\nid = 42;          // ✓\nid = "A-42";      // ✓\nid = true;        // ✗ boolean не входит\n\nlet discount: number | null = null;\ndiscount = 10;\n\nfunction show(value: string | number) {\n  value.toUpperCase();   // ✗ а вдруг число?\n}',
        items: [['A | B', 'Значение может быть типа A или B.', 'union type — объединение типов'], ['Общее только', 'Без проверки можно использовать лишь то, что есть у ВСЕХ вариантов.', 'common members'], ['| null', '«Значение или ничего» — самый частый union.', 'nullable — может быть null']],
        notes: 'Ответ сервера: число или строка-id. Поле формы: число или пусто. Union — честное описание реальных данных.' },
      { type: 'theory', tag: 'литералы', section: 'Литеральные типы', title: 'Только <em>эти слова</em>', lead: 'Не «любая строка», а точный список.', minutes: 3,
        code: 'type OrderStatus = "new" | "paid" | "shipped" | "delivered";\n\nlet status: OrderStatus = "new";\nstatus = "paid";        // ✓\nstatus = "deliverd";    // ✗ опечатка поймана!\n\ntype Size = "S" | "M" | "L";\ntype Dice = 1 | 2 | 3 | 4 | 5 | 6;',
        items: [['Литеральный тип', 'Тип из одного конкретного значения: `"paid"`, `6`.', 'literal type — литеральный тип'], ['Список вариантов', 'Union литералов — как выпадающий список в форме.', 'string literal union'], ['Подсказки', 'VS Code подсказывает все варианты после `"`.', 'autocomplete']],
        notes: 'Вспомните JS: status === "deliverd" — молча false. Здесь опечатку видно сразу.' },
      { type: 'narrow', tag: 'воронка', section: 'Сужение', title: 'Сужение — <em>воронка типов</em>', lead: 'После каждой проверки TS вычёркивает лишние варианты.', minutes: 5, steps: N.length, notes: 'На каждом шаге спрашивайте: «какие типы ещё возможны?». Потом покажите в VS Code: наведите мышь на value в разных строках.' },
      { type: 'theory', tag: 'проверки', section: 'Сужение', title: 'Четыре <em>проверки</em>', lead: 'Всё это вы знаете из JS. Теперь TS их понимает.', minutes: 3,
        code: 'if (typeof x === "string") { … }   // string, number, boolean\nif (x === null) { … }              // конкретное значение\nif (Array.isArray(x)) { … }        // массив\nif ("data" in state) { … }         // есть ли поле\n\nif (user.phone) { … }              // не undefined / ""\nuser.phone ?? "нет"                // запасное значение',
        items: [['typeof', 'Для примитивов: string, number, boolean.', 'typeof guard'], ['=== и in', 'Конкретное значение или наличие поля в объекте.', 'equality · in narrowing'], ['Array.isArray', 'Отличить массив от одного значения.', 'Array.isArray']],
        notes: 'Важно: typeof null === "object" (JS #2) — поэтому null проверяем через ===.' },
      { type: 'quiz', tag: 'проверка', section: 'Сужение', title: 'Где <em>ошибка</em>?', lead: 'Параметр — union.', minutes: 2,
        code: 'function len(x: string | string[]) {\n  if (Array.isArray(x)) {\n    return x.length;\n  }\n  return x.toUpperCase().length;\n}', question: 'Есть ли ошибка?', choices: ['Да, в строке 3', 'Да, в строке 5', 'Нет, всё верно', 'Да, нужен any'], correct: 2,
        explain: 'В `if` x — `string[]`. После `return` осталось только `string` — `.toUpperCase()` разрешён.', notes: '' },
      { type: 'theory', tag: 'размеченное объединение', section: 'Размеченное объединение', title: 'Состояние <em>загрузки</em>', lead: 'Главный приём: общее поле-метка и разные остальные поля.', minutes: 4,
        code: 'type LoadState =\n  | { status: "loading" }\n  | { status: "success"; data: string[] }\n  | { status: "error"; message: string };\n\nfunction render(state: LoadState): string {\n  if (state.status === "loading") return "Загрузка…";\n  if (state.status === "error") return "Ошибка: " + state.message;\n  return state.data.join(", ");   // TS знает: success\n}',
        items: [['Метка', 'Общее поле с литеральным типом: `status` или `type`.', 'discriminant — дискриминант'], ['Свои поля', '`data` есть только у success, `message` — только у error.', 'discriminated union — размеченное объединение'], ['Защита', 'Прочитать `data` в состоянии ошибки TS не даст.', 'impossible states — невозможные состояния']],
        notes: 'Сравните с JS: let loading, data, error — три переменные, которые могут противоречить друг другу. Здесь противоречие невозможно.' },
      { type: 'cards', tag: 'состояния', section: 'Размеченное объединение', title: 'Одна переменная — <em>три экрана</em>', lead: 'Каждый вариант — свой набор полей.', minutes: 2,
        cards: [
          ['loading', 'загрузка', '{ status: "loading" }', 'Полей нет — показываем спиннер.', 'нельзя: `data`, `message`', '#e0892c'],
          ['success', 'успех', '{ status: "success", data }', 'Есть данные — рисуем список.', 'можно: `state.data`', '#2caf8b'],
          ['error', 'ошибка', '{ status: "error", message }', 'Есть текст — показываем ошибку.', 'можно: `state.message`', '#d0569a'],
        ] },
      { type: 'theory', tag: 'switch и never', section: 'Размеченное объединение', title: 'switch и <em>never</em>', lead: 'TS напомнит, если вариант забыли.', minutes: 3,
        code: 'type CartEvent =\n  | { type: "add"; title: string }\n  | { type: "remove"; title: string }\n  | { type: "clear" };\n\nfunction handle(e: CartEvent): string {\n  switch (e.type) {\n    case "add": return "+ " + e.title;\n    case "remove": return "− " + e.title;\n    case "clear": return "очищено";\n    default:\n      const check: never = e;   // все варианты разобраны?\n      return check;\n  }\n}',
        items: [['switch по метке', 'В каждом `case` TS сужает тип до одного варианта.', 'switch narrowing'], ['never', 'Тип «такого не бывает». Если вариант забыт — ошибка в default.', 'never — невозможный'], ['Добавили событие', 'Все switch, где его забыли, станут красными.', 'exhaustive check — исчерпывающая проверка']],
        notes: 'Покажите: добавьте { type: "discount" } в CartEvent — default подсветится. Это спасает в больших проектах.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какой тип <em>внутри</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Коварное: const s = "new" — тип "new", а let s = "new" — string.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Читаем ошибку — сужаем тип.', minutes: 4, notes: 'Каждый раз спрашивайте: «какая проверка тут нужна?»' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>статусы и загрузка</em>', lead: 'Литеральные статусы, сужение и состояние загрузки каталога.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>светофор и оплата</em>', lead: 'Цвета светофора и три способа оплаты.', minutes: 15, notes: 'Спрашивайте: «по какому полю отличаем варианты?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: статусы заказа и события корзины.' },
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
