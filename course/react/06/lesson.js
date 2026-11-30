/* React #6. Управляемые формы
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (рисунки «бланк заказа» и «табло»), у каждой темы вопрос до объяснения и действие после.
   Свой вид «круг управляемого поля» оставлен в первой теме. Задания практики и домашнее задание прежние. */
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
    track: 'react', n: 6, title: 'Управляемые формы', standard: 2,
    methods: ['useState', 'onChange', 'onSubmit', 'preventDefault', 'value', 'checked'],
    materials: {
      joint: { title: 'Практика: заказ кофе', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Дополнительно: регистрация', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Связать поле ввода с состоянием', 'controlled', '`value={name}` и `onChange={(e) => setName(e.target.value)}`'],
        ['Взять из формы число, галочку и выбор из списка', 'fields', '`Number(e.target.value)`, `checked`, `value` у самого select'],
        ['Отправить форму без перезагрузки страницы', 'submit', '`onSubmit` на form, первой строкой `e.preventDefault()`'],
        ['Собрать поля формы в один объект', 'object', '`setForm({ ...form, title })`, ошибки считают из формы'],
      ],
    },
    end: {
      next: 'React #7: React Router, несколько страниц, ссылки и параметры в адресе.',
    },

    // «Без кода» (шаблон движка scene): приготовят то, что записано в бланке, экран показывает записанное; поле так же
    scene: { main: { steps: [{ art: 'form', label: 'Бланк заказа', rows: [['Имя', 'Ая'], ['Напиток', 'Лат'], ['Сахар', '']], edit: 2, say: 'Гость диктует заказ, кассир записывает в бланк. Приготовят то, что записано, а не то, что послышалось.' }, { art: 'board', label: 'Экран заказа', screen: true, title: 'ЗАКАЗ', rows: [['Ая', ''], ['Латте', '1']], say: 'Экран над кассой показывает то, что в бланке. Исправили бланк, и экран показал исправленное.' }, { art: 'editor', label: 'React', ok: true, lines: ['<input value={name}', '  onChange={change} />'], bad: [1, 7, 19], tip: 'из состояния', say: 'Поле ввода в React так же: значение берут из состояния, а каждая буква меняет состояние через onChange.' }], sum: 'Значение поля живёт в состоянии, поле только показывает его.', term: 'controlled input — управляемое поле' } },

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

    slides: [
      { self: 'Тема урока: формы в React. Связываем поле с состоянием, берём число, галочку и выбор из списка, отправляем форму без перезагрузки и собираем поля в один объект.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. Связь с JS #17: там форму читали через querySelector. В React поле само в состоянии.' },
      { self: 'Разминка по уроку JS #17: value у поля ввода всегда строка, даже если ввели цифру. "5" + 1 даёт "51".\n\nСегодня это пригодится: число из поля получают через Number.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>input</em>', lead: 'Урок JS #17: что лежит в value.', minutes: 2,
        code: 'const input = document.querySelector("input");\n// пользователь ввёл 5\nconsole.log(input.value + 1);', question: 'Что выведется?',
        choices: ['6', '"51"', 'NaN', 'undefined'], correct: 1,
        explain: 'value это строка "5", а строка плюс число склеивается: "51". Число получают через Number(input.value).', notes: 'Голосование.' },
      { self: 'Разминка по уроку React #3: spread копирует все поля объекта, а поле, написанное после, заменяет старое.\n\nСегодня так будем менять одно поле формы, не теряя остальные.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>spread</em>', lead: 'Урок React #3: копия объекта.', minutes: 2,
        code: 'const user = { name: "Ая", vip: false };\nconst next = { ...user, vip: true };\nconsole.log(next);', question: 'Что выведется?',
        choices: ['{ name: "Ая", vip: true }', '{ vip: true }', '{ name: "Ая", vip: false }', 'Ошибка'], correct: 0,
        explain: 'Копия со всеми полями, vip заменён на true. Сегодня так будем менять одно поле формы.', notes: 'Голосование.' },
      { self: 'Управляемое поле похоже на бланк заказа у кассы: приготовят то, что записано в бланке, а экран показывает записанное.\n\nВ React значение поля хранит состояние, а поле только показывает его. Каждая буква меняет состояние через onChange.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Управляемое поле: <em>значение в состоянии</em>',
        lead: 'Как бланк заказа и экран у кассы.', minutes: 2,
        notes: 'Без кода. Спросите: «если кассир не записал букву, что увидит экран?» Так и поле без onChange не печатается.' },
      { self: 'Управляемое поле: `value` берут из состояния, а `onChange` на каждую букву записывает новое значение в состояние.\n\nЗначение живёт в состоянии, а не в поле. Поэтому приветствие обновляется на лету, а очистить поле можно, просто поменяв состояние.\n\nquerySelector не нужен: значение уже в переменной.',
        id: 'controlled', focus: [[3, 6], [8, 8], [11, 11]], type: 'theory', tag: 'тема 1 из 4', section: 'Поле', title: 'value и <em>onChange</em>',
        lead: 'Значение поля в состоянии.', minutes: 3, file: 'Hello.tsx',
        code: 'const [name, setName] = useState("");\n\n<input\n  value={name}\n  onChange={(e) => setName(e.target.value)}\n/>\n\n<p>Привет, {name || "гость"}!</p>   // на лету\n\n// очистить поле: поменять состояние\nsetName("");',
        items: [['value и onChange', 'Поле показывает состояние, каждая буква его меняет.', 'controlled input — управляемое поле'], ['На лету', 'Каждая буква вызывает отрисовку: приветствие, поиск, счётчик сразу.', 're-render — перерисовка'], ['Без querySelector', 'Значение уже в переменной, очистка через сеттер.', 'single source of truth — один источник']],
        notes: 'Связь с JS #17: там читали input.value руками. Здесь значение всегда в name.' },
      { self: 'Попробуйте сами: поле поиска хранит текст в состоянии query.', type: 'try', tag: 'пропуски', section: 'Поле', title: 'Свяжите <em>поле</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// поле поиска:\n//   текст в состоянии query\n//   поле показывает query\n//   каждая буква меняет query']], file: 'Search.tsx',
        task: 'Что вписать вместо каждого ___?', how: 'const [query, setQuery] = useState("");\n\n<input\n  value={___}\n  onChange={(e) => setQuery(___)}\n/>',
        answer: 'const [query, setQuery] = useState("");\n\n<input\n  value={query}\n  onChange={(e) => setQuery(e.target.value)}\n/>',
        lines: [['value={query}', 'поле показывает состояние.'], ['e.target.value', 'то, что сейчас в поле, после новой буквы.']],
        notes: 'Доп. вопрос: «а без onChange?» Поле не печатается: value всегда пустое.' },
      { self: 'Пройдите по шагам круг управляемого поля: нажали клавишу, сработал onChange, изменилось состояние, React нарисовал поле заново.\n\nНа последнем шаге ловушка: value без onChange, и поле не печатается.', type: 'controlled', tag: 'круг', section: 'Управляемое поле', title: 'Круг <em>управляемого поля</em>', lead: 'Нажимайте «Следующий шаг»: где сейчас буква и что в состоянии.', minutes: 3, steps: C.length, notes: 'Последний шаг — ловушка «поле не печатается». В консоли React пишет warning про value без onChange.' },
      { self: 'Проверьте себя до объяснения: у галочки «Сахар» нужно узнать, отмечена ли она. Что взять из события?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Поля', title: 'Отмечена ли <em>галочка</em>?', lead: 'input type="checkbox"', minutes: 2,
        code: '<input type="checkbox"\n  onChange={(e) => setSugar(___)} />', question: 'Что вписать вместо ___?',
        choices: ['e.target.checked', 'e.target.value', 'e.checked', 'e.target.selected'], correct: 0,
        explain: 'У галочки true или false лежит в checked. В value у неё строка "on", отмечена она или нет.', notes: 'Голосование до объяснения.' },
      { self: 'Число: value у поля всегда строка, число получают через `Number(e.target.value)`. Иначе "1" + 1 даст "11".\n\nГалочка: состояние связывают с `checked`, а не с value, и берут `e.target.checked`.\n\nСписок: `value` пишут у самого select, а не selected у option.',
        id: 'fields', focus: [[1, 3], [5, 7], [9, 14]], type: 'theory', tag: 'тема 2 из 4', section: 'Поля', title: 'Число, галочка <em>и список</em>',
        lead: 'У каждого поля своё значение.', minutes: 3, file: 'Order.tsx',
        code: '// число: value это строка, нужен Number\n<input type="number" value={qty}\n  onChange={(e) => setQty(Number(e.target.value))} />\n\n// галочка: checked, а не value\n<input type="checkbox" checked={sugar}\n  onChange={(e) => setSugar(e.target.checked)} />\n\n// список: value у самого select\n<select value={drink}\n  onChange={(e) => setDrink(e.target.value)}>\n  <option>Латте</option>\n  <option>Раф</option>\n</select>',
        items: [['number', '`Number(e.target.value)`, иначе "1" + 1 = "11".', 'type coercion — приведение типа'], ['checkbox', '`checked` и `e.target.checked`: true или false.', 'checked — отмечено'], ['select', '`value` у select, а не selected у option.', 'select value — выбор в списке']],
        notes: 'textarea работает как input: value и onChange.' },
      { self: 'Проверьте себя: в поле type="number" ввели 2. Что лежит в e.target.value?', type: 'quiz', vote: true, tag: 'проверка', section: 'Поля',
        title: 'Что в <em>value</em>?', lead: 'Поле type="number", ввели 2.', minutes: 2, question: 'Что лежит в e.target.value?',
        choices: ['"2", строка', '2, число', 'NaN', 'undefined'], correct: 0,
        explain: 'value у поля всегда строка, даже у числового. Число получают через Number(e.target.value).', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: форму отправили, в обработчике только setSent(true). Что увидит человек?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Отправка', title: 'Форма <em>отправилась</em>', lead: 'onSubmit без preventDefault.', minutes: 2,
        code: '<form onSubmit={() => setSent(true)}>\n  <button>Заказать</button>\n</form>', question: 'Что будет после нажатия?',
        choices: ['Страница перезагрузится, состояние пропадёт', 'Покажется «Отправлено»', 'Ничего', 'Ошибка TypeScript'], correct: 0,
        explain: 'Браузер по умолчанию отправляет форму и перезагружает страницу. Состояние React при этом пропадает. Отменяют это через e.preventDefault().',
        notes: 'Голосование до объяснения. Связь с JS #17.' },
      { self: 'Форму отправляют через `onSubmit` на form, а не onClick на кнопке: так работает и клавиша Enter.\n\nПервой строкой `e.preventDefault()`: иначе браузер перезагрузит страницу.\n\nКнопка внутри формы без type отправляет форму. Кнопке, которая не должна отправлять, пишут `type="button"`.',
        id: 'submit', focus: [[7, 7], [2, 2], [10, 10]], type: 'theory', tag: 'тема 3 из 4', section: 'Отправка', title: 'onSubmit и <em>preventDefault</em>',
        lead: 'Отправить без перезагрузки.', minutes: 3, file: 'Order.tsx',
        code: 'function handleSubmit(e: React.FormEvent) {\n  e.preventDefault();   // без перезагрузки\n  setOrders([...orders, name]);\n  setName("");   // очистить поле\n}\n\n<form onSubmit={handleSubmit}>\n  {/* поля формы */}\n  <button>Заказать</button>\n  <button type="button" onClick={reset}>Очистить</button>\n</form>',
        items: [['onSubmit на form', 'Не onClick на кнопке: тогда работает и Enter.', 'form submit — отправка формы'], ['preventDefault', 'Браузер по умолчанию перезагружает страницу.', 'default action — действие по умолчанию'], ['type="button"', 'Кнопка в форме без type отправляет форму.', 'button type — тип кнопки']],
        notes: 'Покажите: уберите preventDefault, нажмите «Заказать», страница мигнула и всё сбросилось.' },
      { self: 'Попробуйте сами: форма отзыва отправляется без перезагрузки страницы.', type: 'try', tag: 'пропуски', section: 'Отправка',
        title: 'Отправьте <em>форму</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// форма отзыва:\n//   отправка по кнопке и по Enter\n//   страница не перезагружается\n//   после отправки поле пустое']],
        file: 'Review.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'function send(e: React.FormEvent) {\n  e.___();\n  setText("");\n}\n\n<form ___={send}>\n  <button>Отправить</button>\n</form>',
        answer: 'function send(e: React.FormEvent) {\n  e.preventDefault();\n  setText("");\n}\n\n<form onSubmit={send}>\n  <button>Отправить</button>\n</form>',
        lines: [['e.preventDefault()', 'отменить перезагрузку страницы.'], ['onSubmit={send}', 'на форме: сработает и кнопка, и Enter.']],
        notes: 'Доп. вопрос: «а onClick на кнопке?» Enter в поле форму не отправит.' },
      { self: 'Проверьте себя до объяснения: поля формы лежат в одном объекте form. Как поменять только title?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Объект', title: 'Поменять <em>одно поле</em>', lead: 'form = { title, price }', minutes: 2,
        code: 'const [form, setForm] = useState({ title: "", price: "" });', question: 'Как поменять только title?',
        choices: ['setForm({ ...form, title: v })', 'setForm({ title: v })', 'form.title = v', 'setTitle(v)'], correct: 0,
        explain: 'Копия формы со всеми полями, title заменён. setForm({ title: v }) потеряет price, а form.title = v меняет старый объект.',
        notes: 'Голосование до объяснения.' },
      { self: 'Когда полей много, форму держат одним объектом в состоянии. Одно поле меняют копией: `{ ...form, title: e.target.value }`.\n\nОшибки ввода не хранят отдельно, а считают из формы при каждой отрисовке. Пока есть ошибка, кнопку отправки выключают через `disabled`.',
        id: 'object', focus: [[1, 2], [4, 8], [10, 13]], type: 'theory', tag: 'тема 4 из 4', section: 'Объект', title: 'Форма <em>одним объектом</em>',
        lead: 'Одно состояние на всю форму.', minutes: 3, file: 'AddForm.tsx',
        code: 'type Form = { title: string; price: string };\nconst [form, setForm] = useState<Form>(empty);\n\n<input\n  value={form.title}\n  onChange={(e) =>\n    setForm({ ...form, title: e.target.value })}\n/>\n\nconst badTitle = form.title.trim().length < 2;\nconst badPrice = Number(form.price) <= 0;\n\n<button disabled={badTitle || badPrice}>Добавить</button>',
        items: [['Один объект', 'Все поля формы в одном состоянии с типом.', 'form state — состояние формы'], ['Копия с полем', '`{ ...form, title }`: остальные поля на месте.', 'spread — разворот'], ['Проверка', 'Ошибки считают из формы, кнопка выключена, пока они есть.', 'validation — проверка ввода']],
        notes: 'Ошибки показывают после первой попытки отправки, а не с первой буквы: флаг submitted.' },
      { self: 'Проверьте себя: где хранить ошибки ввода формы?', type: 'quiz', vote: true, tag: 'проверка', section: 'Объект', title: 'Где <em>ошибки</em>?',
        lead: 'Название короче двух букв.', minutes: 2, question: 'Где хранить ошибки ввода формы?',
        choices: ['Нигде: считать из формы при каждой отрисовке', 'В отдельном useState', 'В localStorage', 'В props'], correct: 0,
        explain: 'Ошибка зависит от того, что в форме. Её считают из form, и она всегда совпадает с полями. Отдельное состояние легко забыть обновить.',
        notes: 'Голосование. Связь с React #4: отфильтрованный список тоже считают.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем, что случилось, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «где живёт значение поля?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>заказ кофе</em>', lead: 'Поля, галочка, список и отправка.',
        minutes: 35, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: регистрация. Поля имени, возраста и согласия, проверка ввода и отправка без перезагрузки.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>регистрация</em>', lead: 'Поля, проверка и отправка.',
        minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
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
