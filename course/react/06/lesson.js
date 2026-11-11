/* React #6. Управляемые формы */
(() => {
  const CODE = 'function AddForm() {\n  const [title, setTitle] = useState("");\n  const error = title.length < 2 ? "Минимум 2 символа" : "";\n  function handleSubmit(e: React.FormEvent) {\n    e.preventDefault();\n    console.log("Добавлено: " + title);\n    setTitle("");\n  }\n  return (\n    <form onSubmit={handleSubmit}>\n      <input value={title} onChange={(e) => setTitle(e.target.value)} />\n      {error && <p>{error}</p>}\n      <button disabled={!!error}>Добавить</button>\n    </form>\n  );\n}';
  // node: key | change | state | render — где сейчас «шарик» в круге
  const C = [
    { node: 'render', line: [2, 11], mem: '""', ui: '', err: 'Минимум 2 символа', ev: 'первый показ',
      say: 'Состояние title = "". Поле показывает то, что в состоянии: `value={title}`. React — главный, поле — только экран.', term: 'controlled input — управляемое поле' },
    { node: 'key', line: [11], mem: '""', ui: '', key: 'Л', err: 'Минимум 2 символа', ev: 'нажали «Л»',
      say: 'Пользователь нажал «Л». Браузер хочет вписать букву — но поле управляет React.', term: 'user input — ввод' },
    { node: 'change', line: [11], mem: '""', ui: '', key: 'Л', ev: 'onChange', err: 'Минимум 2 символа', chip: 'e.target.value = "Л"',
      say: 'Срабатывает onChange. В `e.target.value` — то, каким поле СТАЛО БЫ: "Л". Всегда строка.', term: 'event — событие' },
    { node: 'state', line: [11, 2], mem: '"Л"', ui: '', ev: 'setTitle("Л")', err: 'Минимум 2 символа',
      say: '`setTitle("Л")` — запомнили в состоянии и попросили перерисовать (React #3).', term: 'state update' },
    { node: 'render', line: [3, 11, 12], mem: '"Л"', ui: 'Л', ev: 'рендер', err: 'Минимум 2 символа',
      say: 'Рендер: `value={title}` → в поле «Л». Ошибка — вычисление из title: пока короче 2.', term: 'single source of truth' },
    { node: 'render', line: [3, 12, 13], mem: '"Ла"', ui: 'Ла', ev: 'ещё «а» — тот же круг', err: '',
      say: 'Нажали «а» — тот же круг за миллисекунды. title = "Ла": ошибки нет, кнопка активна.', term: 'derived — вычисляемое' },
    { node: 'state', line: [4, 5, 6, 7], mem: '""', ui: '', ev: 'onSubmit', err: 'Минимум 2 символа', log: 'Добавлено: Ла',
      say: 'Отправка: `e.preventDefault()` — без него браузер перезагрузит страницу. Лог, потом `setTitle("")` — поле очистится само.', term: 'preventDefault' },
    { node: 'key', line: [11], mem: '""', ui: '', key: 'Л', ev: 'без onChange', err: 'Минимум 2 символа', bad: true,
      say: 'Ловушка: `value` есть, а onChange нет. Нажимаем — состояние не меняется — React снова ставит "". Поле «не печатается».', term: 'read-only field ⚠' },
  ];
  const NODES = [['key', '⌨ Ввод'], ['change', 'onChange'], ['state', 'setState'], ['render', 'value={…}']];

  window.LESSON = {
    track: 'react', n: 6, title: 'Управляемые формы',
    methods: ['useState', 'onChange', 'onSubmit', 'preventDefault', 'value', 'checked'],
    materials: {
      joint: { title: 'Вместе: заказ кофе', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Самостоятельно: регистрация', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: форма добавления товара', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Форма добавления товара»

Форма нового товара на React: все поля управляемые и хранятся в одном объекте состояния. Живой предпросмотр карточки, проверка полей с показом ошибок после первой попытки, добавление в список, удаление и итоговая сумма.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. Код пишите в src/App.tsx под каждым шагом ТЗ.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• форма — один объект: setForm({ ...form, поле: значение });
• input, number, select, checkbox, textarea со счётчиком;
• предпросмотр карточки на лету;
• ошибки — вычисление, показ после попытки отправки;
• добавление (цена → число), сброс формы, удаление и итог.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Поле показывает<br><span>то, что в state</span>',
      sub: 'value берётся из состояния, onChange его меняет — круг замкнулся. Так делают поиск, логин и любые формы.',
      pills: ['value + onChange', 'e.target.value', 'checked', 'select · textarea', 'onSubmit', 'preventDefault'],
      console: [['e.target.value', '"42"', 'string'], ['Number("42")', '42', 'number'], ['e.target.checked', 'true', 'boolean'], ['errors.length', '0', 'number']],
      input: '<input value={name} onChange={…} />',
      caption: 'forms',
    },
    end: {
      h1: 'React держит данные,<br><em>поле их показывает.</em>',
      p: 'Управляемое поле — это value из состояния и onChange, который его меняет. Ошибки и предпросмотр вычисляются из состояния. onSubmit с preventDefault отправляет форму без перезагрузки.',
      tags: ['value={x} onChange={…}', 'e.target.value — строка', 'checked + e.target.checked', 'setForm({ ...form, title })', 'e.preventDefault()'],
      next: 'React Router — несколько страниц, ссылки и параметры в адресе.',
    },

    views: {
      // Круг управляемого поля: ввод → onChange → setState → value
      controlled(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, C.length - 1)), t = C[i];
        const ring = NODES.map(([k, label], n) => '<div class="cf-node n' + n + (t.node === k ? ' on' + (t.bad ? ' bad' : '') : '') + '">' + label + '</div>').join('');
        return '<div class="pair cf-pair"><div class="pane left"><div class="pane-heading"><span>AddForm.tsx</span><span>ШАГ ' + (i + 1) + ' / ' + C.length + '</span></div>' + h.codeWindow(CODE, { active: t.line }) + h.stepButtons(i, C.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="cf-main"><div class="cf-ring">' + ring + '<div class="cf-center"><span class="caps">' + h.esc(t.ev) + '</span>' + (t.chip ? '<code>' + h.esc(t.chip) + '</code>' : '') + (t.key ? '<kbd' + (t.bad ? ' class="bad"' : '') + '>' + h.esc(t.key) + '</kbd>' : '') + '</div></div>'
          + '<div class="cf-side"><div class="rr-box mem"><span class="caps">состояние</span><code>title = ' + h.esc(t.mem) + '</code></div>'
          + '<div class="cf-page"><span class="caps">страница</span><div class="cf-input' + (t.bad ? ' bad' : '') + '">' + (h.esc(t.ui) || '<i>пусто</i>') + '<b>|</b></div>' + (t.err ? '<p class="cf-err">' + h.esc(t.err) + '</p>' : '<p class="cf-ok">✓ можно добавить</p>') + '<button class="' + (t.err ? 'off' : '') + '">Добавить</button>' + (t.log ? '<div class="cf-log">console: ' + h.esc(t.log) + '</div>' : '') + '</div></div></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['value={name} без onChange', 'поле не печатается', 'error'], ['typeof e.target.value у number', '"string"', 'string'], ['кнопка в form без type', 'отправит форму', 'boolean'], ['onSubmit без preventDefault', 'страница перезагрузится', 'error'],
          ['checkbox: e.target.value', '✗ "on" — нужен checked', 'error'], ['setForm({ title })', '✗ потеряли остальные поля', 'error'], ['setForm({ ...form, title })', '✓ остальные на месте', 'element'], ['ошибки в useState', 'лишнее — вычисляйте', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #6. Формы — половина любого приложения: логин, поиск, заказ, фильтры. Новое — управляемые поля и onSubmit. План: 5 — разминка, 30 — теория и круг, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>input</em>', lead: 'JS #17–18 — формы на чистом JS.', minutes: 2,
        code: 'const input = document.querySelector("input");\n// пользователь ввёл 5\nconsole.log(input.value + 1);', question: 'Что выведется?', choices: ['6', '"51"', 'NaN', 'undefined'], correct: 1,
        explain: 'value у поля — всегда строка, даже у type="number". В React то же самое: `e.target.value` — строка, нужен Number().', notes: 'Это главная ловушка урока — вернёмся к ней в практике.' },
      { type: 'theory', tag: 'управляемое', section: 'Управляемое поле', title: 'value + <em>onChange</em>', lead: 'Поле показывает состояние, а onChange его обновляет.', minutes: 4,
        code: 'const [name, setName] = useState("");\n\n<input\n  value={name}\n  onChange={(e) => setName(e.target.value)}\n/>\n\n<p>Привет, {name || "гость"}!</p>   // обновляется на лету\n\n// очистить поле — просто поменять состояние\nsetName("");',
        items: [['Источник правды', 'Значение живёт в состоянии, а не в DOM.', 'single source of truth'], ['На лету', 'Каждая буква → рендер. Приветствие, счётчик, поиск — сразу.', 're-render on input'], ['Без querySelector', 'Не читаем поле руками — значение уже в переменной.', 'declarative']],
        notes: 'Сравните с JS #17: там читали input.value в обработчике submit. Здесь значение всегда под рукой.' },
      { type: 'controlled', tag: 'круг', section: 'Управляемое поле', title: 'Круг <em>управляемого поля</em>', lead: 'Нажимайте «Следующий шаг»: где сейчас буква и что в состоянии.', minutes: 5, steps: C.length, notes: 'Последний шаг — ловушка «поле не печатается». В консоли React пишет warning про value без onChange.' },
      { type: 'theory', tag: 'типы полей', section: 'Типы полей', title: 'select, checkbox, <em>number</em>', lead: 'У каждого поля своё свойство — запомните три правила.', minutes: 5,
        code: '// число: value — строка → Number\n<input type="number" value={qty}\n  onChange={(e) => setQty(Number(e.target.value))} />\n\n// checkbox: checked, не value\n<input type="checkbox" checked={sugar}\n  onChange={(e) => setSugar(e.target.checked)} />\n\n// select и textarea — как input\n<select value={drink}\n  onChange={(e) => setDrink(e.target.value as Drink)}>\n  <option>Латте</option>\n  <option>Раф</option>\n</select>\n<textarea value={text} onChange={…} />',
        items: [['number', '`Number(e.target.value)` — иначе "1" + 1 = "11".', 'type coercion'], ['checkbox', '`checked` и `e.target.checked` (boolean).', 'checked'], ['select', '`value` на самом select, а не selected на option.', 'select value']],
        notes: 'as Drink — подсказка TypeScript: мы знаем, что в option только наши значения (TS #3).' },
      { type: 'theory', tag: 'отправка', section: 'Отправка', title: 'onSubmit и <em>preventDefault</em>', lead: 'Форма отправляется кнопкой и Enter. Перезагрузку отключаем.', minutes: 4,
        code: 'function handleSubmit(e: React.FormEvent) {\n  e.preventDefault();          // без перезагрузки\n  console.log("Заказ: " + name);\n  setOrders([...orders, { id: orders.length + 1, name }]);\n  setName("");                 // сброс формы\n}\n\n<form onSubmit={handleSubmit}>\n  …\n  <button>Заказать</button>                 // отправляет\n  <button type="button" onClick={reset}>    // НЕ отправляет\n    Очистить\n  </button>\n</form>',
        items: [['onSubmit на form', 'Не onClick на кнопке — тогда работает и Enter.', 'form submit'], ['preventDefault', 'Браузер по умолчанию перезагружает страницу.', 'default action'], ['type="button"', 'Кнопка в форме без type — это submit.', 'button type']],
        notes: 'Покажите вживую: уберите preventDefault — страница мигнула, всё состояние пропало.' },
      { type: 'theory', tag: 'объект формы', section: 'Проверка полей', title: 'Форма — <em>один объект</em>', lead: 'Много полей — одно состояние. Ошибки — вычисление.', minutes: 5,
        code: 'type FormState = { title: string; price: string; inStock: boolean };\nconst [form, setForm] = useState<FormState>(emptyForm);\n\n<input value={form.title}\n  onChange={(e) => setForm({ ...form, title: e.target.value })} />\n\n// ошибки — НЕ состояние, а вычисление\nconst errors: { title?: string; price?: string } = {};\nif (form.title.trim().length < 2) errors.title = "Минимум 2 символа";\nif (Number(form.price) <= 0) errors.price = "Цена больше 0";\n\n<button disabled={Object.keys(errors).length > 0}>Добавить</button>',
        items: [['Spread', '`{ ...form, title }` — копия + одно поле (JS #13).', 'immutable update'], ['Валидация', 'Ошибки считаем из формы на каждом рендере.', 'validation'], ['Когда показывать', 'После первой попытки отправки — флаг submitted.', 'UX']],
        notes: 'Частая ошибка: setForm({ title }) — остальные поля пропали. TypeScript подчеркнёт — покажите.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: value без onChange, кнопка без type, checkbox value.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки в формах.', minutes: 4, notes: 'Каждую — «что увидит пользователь?»' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>заказ кофе</em>', lead: 'input, select, number, checkbox, textarea, проверка, отправка, сброс.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>регистрация</em>', lead: 'Показать пароль, список ошибок, надёжность, отправка.', minutes: 15, notes: 'Спрашивайте: «это состояние или вычисление?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: форма добавления товара.' },
    ],

    bugs: [
      { title: 'Поле не печатается', problem: 'Хотели поле ввода имени, а в нём ничего не печатается.', ask: 'Кто меняет value?', bad: '<input value={name} />\n// Warning: value without onChange', good: '<input value={name}\n  onChange={(e) => setName(e.target.value)} />', why: 'React всё время возвращает value из состояния — а оно не меняется.' },
      { title: 'Страница мигнула', problem: 'Отправили форму — страница мигнула, и всё сбросилось.', ask: 'Что форма делает по умолчанию?', bad: 'function handleSubmit() {\n  setOrders([...orders, name]);\n}\n// всё сбросилось', good: 'function handleSubmit(e: React.FormEvent) {\n  e.preventDefault();\n  …\n}', why: 'Отправка формы по умолчанию перезагружает страницу.' },
      { title: '"1" + 1 = "11"', problem: 'Ввели количество 1 и прибавили 1, а получилось «11».', ask: 'Что лежит в e.target.value?', bad: 'onChange={(e) => setQty(e.target.value)}\n// qty + 1 → "11"', good: 'onChange={(e) => setQty(Number(e.target.value))}', why: 'value всегда строка. TypeScript тоже подскажет: string не number.' },
      { title: 'Чекбокс всегда "on"', problem: 'Хотели галочку «сахар», а в состоянии всегда "on".', ask: 'Где у чекбокса true и false?', bad: '<input type="checkbox" value={sugar}\n  onChange={(e) => setSugar(e.target.value)} />', good: '<input type="checkbox" checked={sugar}\n  onChange={(e) => setSugar(e.target.checked)} />', why: 'Состояние чекбокса — checked (boolean).' },
      { title: 'Пропали поля', problem: 'Поменяли название в форме — и поля price и inStock исчезли.', ask: 'Что делает setForm с объектом?', bad: 'setForm({ title: e.target.value });\n// price, inStock — исчезли', good: 'setForm({ ...form, title: e.target.value });', why: 'setForm заменяет объект целиком — копируйте остальное через spread.' },
      { title: '«Очистить» отправляет', problem: 'Нажали «Очистить», а форма отправилась.', ask: 'Какой type у кнопки внутри формы по умолчанию?', bad: '<form onSubmit={send}>\n  <button onClick={reset}>Очистить</button>\n</form>', good: '<button type="button" onClick={reset}>\n  Очистить\n</button>', why: 'Кнопка внутри формы по умолчанию type="submit".' },
    ],

    practice: {
      joint: {
        title: 'Заказ кофе', files: 'src/App.tsx',
        tasks: [
          ['Имя', 'value + onChange', 'НОВОЕ'],
          ['Напиток', 'select', 'поле'],
          ['Количество', 'Number(…)', 'строка → число'],
          ['Сахар', 'checked', 'checkbox'],
          ['Комментарий', 'textarea + счётчик', 'поле'],
          ['Проверка', 'error · disabled', 'вычисление'],
          ['Отправка', 'onSubmit + preventDefault', 'НОВОЕ'],
          ['Сброс', 'type="button"', 'reset'],
        ],
      },
      solo: {
        title: 'Регистрация', files: 'src/App.tsx',
        tasks: [
          ['Email', 'type="email"', 'поле'],
          ['Пароль', 'показать / скрыть', 'type'],
          ['Повтор', 'confirm', 'поле'],
          ['Согласие', 'checkbox', 'checked'],
          ['Ошибки', 'string[]', 'вычисление'],
          ['Осталось', 'disabled', 'кнопка'],
          ['Надёжность', '/\\d/.test', 'вычисление'],
          ['Отправка', 'onSubmit', 'успех'],
        ],
      },
    },

    glossary: [
      ['Управляемое поле', 'controlled input', '«контролируемый инпут»', 'value + onChange'],
      ['Неуправляемое поле', 'uncontrolled input', '«анконтролд»', 'defaultValue'],
      ['Источник правды', 'single source of truth', '«сорс оф трус»', 'состояние'],
      ['Событие изменения', 'change event', '«онЧейндж»', 'onChange'],
      ['Цель события', 'event target', '«таргет»', 'e.target.value'],
      ['Отправка формы', 'form submit', '«сабмит»', 'onSubmit'],
      ['Действие по умолчанию', 'default action', '«дефолт»', 'e.preventDefault()'],
      ['Проверка полей', 'validation', '«валидация»', 'errors'],
      ['Отмечен', 'checked', '«чекд»', 'e.target.checked'],
      ['Выпадающий список', 'select', '«селект»', '<select value>'],
      ['Многострочное поле', 'textarea', '«текстэрия»', '<textarea value>'],
      ['Сброс формы', 'reset', '«ресет»', 'setForm(emptyForm)'],
      ['Тип события', 'React.FormEvent', '«форм ивент»', 'handleSubmit(e)'],
      ['Неактивная кнопка', 'disabled', '«дизейблд»', 'disabled={!!error}'],
    ],

    summary: [
      ['Поле', 'controlled', ['`value={x}` из состояния.', '`onChange={(e) => setX(e.target.value)}`.', 'Очистить — `setX("")`.']],
      ['Типы полей', 'inputs', ['number → `Number(e.target.value)`.', 'checkbox → `checked`, `e.target.checked`.', 'select, textarea — как input.']],
      ['Отправка', 'submit', ['`<form onSubmit={handleSubmit}>`.', '`e.preventDefault()` первой строкой.', 'Кнопка-не-отправка: `type="button"`.']],
      ['Объект формы', 'form state', ['`useState<FormState>(emptyForm)`.', '`setForm({ ...form, title })`.', 'Сброс — `setForm(emptyForm)`.']],
      ['Ошибки', 'validation', ['Вычисление, не состояние.', '`disabled` пока есть ошибки.', 'Или показ после попытки — `submitted`.']],
      ['На лету', 'live', ['Счётчик символов, предпросмотр.', 'Всё из состояния формы.', 'Каждая буква — рендер.']],
    ],
    exceptions: [
      'value без onChange — поле не печатается (warning).',
      'e.target.value — всегда строка, даже у number.',
      'У чекбокса — checked, не value.',
      'Без preventDefault страница перезагрузится — состояние пропадёт.',
      'Кнопка в form без type — это submit.',
      'setForm({ title }) стирает остальные поля — нужен spread.',
      'onSubmit — на form, не onClick на кнопке (иначе Enter не работает).',
      'select: value на select, не selected на option.',
      'Ошибки не храните в useState — вычисляйте.',
      'value={undefined} делает поле неуправляемым — начинайте с "".',
    ],
  };
})();
