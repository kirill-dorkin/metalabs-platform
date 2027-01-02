/* React #6. Управляемые формы
   Переделан 27.11 по порядку слайдов docs/STANDARD.md §2.6.0. 23.12 доработан для новичков: пять тем вместо четырёх
   (проверка ввода отдельной темой, она нужна в практике и ДЗ), «без кода» в четыре шага с ловушкой «кассир не записал»,
   круг управляемого поля только про поле и состояние (без отправки и ошибок, их ещё не проходили), у каждой темы вопрос
   до объяснения и действие после.
   01.01: проект урока «Ночь игр» вместо набора кода, домашнее по ступени 3 (docs/PRACTICE.md). Темы 4 и 5 на записи на экскурсию,
   а не на товаре: товар в домашнем. Практика держит заказ в одном объекте, ошибки стоят под полями. */
(() => {
  // Круг управляемого поля: тот же код, что в теме 1. BAD — тот же компонент без onChange (ловушка на последнем шаге)
  const CODE = 'function OrderName() {\n  const [name, setName] = useState("");\n  return (\n    <div>\n      <input\n        value={name}\n        onChange={(e) => setName(e.target.value)}\n      />\n      <p>Заказ для: {name}</p>\n    </div>\n  );\n}';
  const BAD = 'function OrderName() {\n  const [name, setName] = useState("");\n  return (\n    <div>\n      <input\n        value={name}\n        // onChange забыли\n      />\n      <p>Заказ для: {name}</p>\n    </div>\n  );\n}';
  // node: key | change | state | render — где сейчас «шарик» в круге
  const C = [
    { node: 'render', line: [2, 6], mem: '""', ui: '', ev: 'первый показ',
      say: 'Сначала `name` = "". Поле показывает то, что лежит в состоянии: `value={name}`. Поэтому поле пустое.', term: 'controlled input — управляемое поле' },
    { node: 'key', line: [5], mem: '""', ui: '', key: 'А', ev: 'нажали «А»',
      say: 'Нажали «А». Само поле букву не впишет: оно показывает только то, что в состоянии.', term: 'user input — ввод с клавиатуры' },
    { node: 'change', line: [7], mem: '""', ui: '', key: 'А', ev: 'onChange', chip: 'e.target.value = "А"',
      say: 'Сработал `onChange`. В `e.target.value` весь текст поля вместе с новой буквой: "А".', term: 'event — событие' },
    { node: 'state', line: [7, 2], mem: '"А"', ui: '', ev: 'setName("А")',
      say: '`setName("А")` записал букву в состояние. Состояние изменилось, и React рисует компонент заново (React #3).', term: 'state update — изменение состояния' },
    { node: 'render', line: [6, 9], mem: '"А"', ui: 'А', ev: 'отрисовка',
      say: 'Новая отрисовка: `value={name}` ставит в поле «А», строка «Заказ для: А» обновилась сама.', term: 're-render — перерисовка' },
    { node: 'render', line: [6, 9], mem: '"Ая"', ui: 'Ая', ev: 'ещё «я»: тот же круг',
      say: 'Нажали «я»: тот же круг за доли секунды. В состоянии "Ая", в поле и в строке тоже «Ая».', term: 'single source of truth — один источник данных' },
    { node: 'key', line: [6, 7], mem: '""', ui: '', key: 'А', ev: 'onChange нет', bad: true, code: BAD,
      say: 'Ловушка: `value` есть, а `onChange` забыли. Нажимаем «А», состояние не меняется, React снова ставит "". Поле не печатается.', term: 'read-only — поле только для чтения' },
  ];
  const NODES = [['key', '⌨ Ввод'], ['change', 'onChange'], ['state', 'setName'], ['render', 'value={name}']];
  // Свой цвет активного узла прямо в разметке: в светлой теме общее правило body.light .cf-node красит все узлы белым
  const ON = 'background:#087ea4;border:2.5px solid #0b6e8a;color:#fff', ON_BAD = 'background:#fde8ea;border:2.5px solid #e0525a;color:#2b2742', OFF = 'background:#eef3f8;border:2.5px solid #cdd5e1;color:#2b2742';

  window.LESSON = {
    track: 'react', n: 6, title: 'Управляемые формы', standard: 2,
    methods: ['useState', 'onChange', 'onSubmit', 'preventDefault', 'value', 'checked'],
    materials: {
      joint: { title: 'Практика: заказ кофе', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Дополнительно: регистрация', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: форма добавления товара', files: ['src/App.tsx', 'src/form.ts', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Форма добавления товара»

Форма нового товара на React: все поля лежат в одном объекте состояния, карточка товара меняется на лету, ошибки видны под полями после первой попытки, а готовые товары попадают в список с общей суммой.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. Код пишите в конце src/App.tsx, под строкой «ВАШ КОД». Типы и пустая форма готовы в src/form.ts. Подсказок с кодом нет, пишете сами. После каждого шага сверяйте страницу со строкой «Страница» или «Проверка».
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (8 шагов):
• шаги 1 и 2: форма с названием и карточка товара;
• шаги 3–5: цена, галочка «В наличии», описание со счётчиком;
• шаг 6: ошибки под полями после первого нажатия «Добавить»;
• шаг 7: товар попадает в список, форма снова пустая;
• шаг 8: сколько товаров и на какую сумму.
Бонус по желанию: категория и удаление товара.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Связать поле ввода с состоянием', 'controlled', '`value={name}` показывает состояние, `onChange` его меняет'],
        ['Взять из формы число, галочку и выбор из списка', 'fields', 'Число через `Number(…)`, у галочки `checked`, `value` у select'],
        ['Отправить форму без перезагрузки страницы', 'submit', '`onSubmit` на форме, первой строкой `e.preventDefault()`'],
        ['Собрать поля формы в один объект', 'object', '`setForm({ ...form, name })` меняет одно поле, остальные целы'],
        ['Показать ошибку ввода под нужным полем', 'errors', 'Ошибки считают из формы и показывают под своим полем'],
      ],
    },
    end: {
      next: 'React #7: React Router, несколько страниц, ссылки и параметры в адресе.',
    },

    // «Без кода» (шаблон движка scene): бланк у кассы это состояние, экран над кассой это поле. Не записали в бланк: экран пустой
    scene: { main: { steps: [
      { art: 'form', label: 'Бланк', rows: [['Имя', 'Ая'], ['Напиток', 'Латте'], ['Сахар', 'нет']], edit: 1,
        say: 'Гость диктует заказ, кассир вписывает каждое слово в бланк. Готовят только то, что записано в бланке.' },
      { art: 'board', label: 'Экран', screen: true, title: 'ЗАКАЗ', rows: [['Имя', 'Ая'], ['Напиток', 'Латте'], ['Сахар', 'нет']],
        say: 'Экран над кассой показывает то, что записано в бланке. Исправят строку в бланке, и экран сразу покажет новое.' },
      { art: 'form', label: 'Не записали', rows: [['Имя', ''], ['Напиток', 'Латте'], ['Сахар', 'нет']], edit: 1,
        say: 'Гость назвал имя, а кассир его не вписал. Строка «Имя» в бланке пустая, и на экране имени нет, сколько гость ни повторяй.' },
      { art: 'editor', label: 'React', ok: true, lines: ['<input value={name}', '  onChange={(e) => …} />'], bad: [1, 7, 19], tip: 'из состояния',
        say: 'В React бланк это состояние `name`. Поле показывает `value={name}`, а `onChange` вписывает в состояние каждую букву.' },
    ], sum: 'Значение поля хранит состояние, поле только показывает его.', term: 'controlled input — управляемое поле' } },

    views: {
      // Круг управляемого поля: ввод → onChange → setName → value
      controlled(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, C.length - 1)), t = C[i];
        const ring = NODES.map(([k, label], n) => { const on = t.node === k; return '<div class="cf-node n' + n + (on ? ' on' + (t.bad ? ' bad' : '') : '') + '" style="' + (on ? (t.bad ? ON_BAD : ON) : OFF) + '">' + h.esc(label) + '</div>'; }).join('');
        return '<div class="pair cf-pair"><div class="pane left"><div class="pane-heading"><span>КОД</span><span>ШАГ ' + (i + 1) + ' / ' + C.length + '</span></div>' + h.codeWindow(t.code || CODE, { active: t.line, caption: 'OrderName.tsx' }) + h.stepButtons(i, C.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="cf-main"><div class="cf-ring m-keep">' + ring + '<div class="cf-center"><span class="caps">' + h.esc(t.ev) + '</span>' + (t.chip ? '<code>' + h.esc(t.chip) + '</code>' : '') + (t.key ? '<kbd' + (t.bad ? ' class="bad"' : '') + '>' + h.esc(t.key) + '</kbd>' : '') + '</div></div>'
          + '<div class="cf-side"><div class="rr-box mem"><span class="caps">состояние</span><code>name = ' + h.esc(t.mem) + '</code></div>'
          + '<div class="cf-page"><span class="caps">страница</span><div class="cf-input' + (t.bad ? ' bad' : '') + '">' + (h.esc(t.ui) || '<i>пусто</i>') + '<b>|</b></div><p style="margin:0;font:600 20px Inter,sans-serif">Заказ для: ' + h.esc(t.ui) + '</p></div></div></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: формы в React. Связываем поле с состоянием, берём число, галочку и выбор из списка, отправляем форму без перезагрузки, собираем поля в один объект и показываем ошибки под полями.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Связь с JS #17: там значение поля доставали через querySelector в момент отправки. В React значение поля всё время лежит в состоянии.' },
      { self: 'Разминка по уроку JS #17: value у поля ввода всегда строка, даже если ввели цифру. "5" + 1 даёт "51".\n\nСегодня это пригодится: число из поля получают через Number.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>input</em>', lead: 'Урок JS #17: что лежит в value.', minutes: 2,
        file: 'script.js', code: 'const input = document.querySelector("input");\n// пользователь ввёл 5\nconsole.log(input.value + 1);', question: 'Что выведется?',
        choices: ['6', '51', 'NaN', 'undefined'], correct: 1,
        explain: 'value это строка "5", а строка плюс число склеивается: выйдет строка "51", не число. Число получают через Number(input.value).', notes: 'Голосование. После ответа скажите: в React поле отдаёт ту же строку, это вернётся в теме 2.' },
      { self: 'Разминка по уроку React #3: spread копирует все поля объекта, а поле, написанное после, заменяет старое.\n\nСегодня так будем менять одно поле формы, не теряя остальные.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>spread</em>', lead: 'Урок React #3: копия объекта.', minutes: 2,
        code: 'const user = { name: "Ая", vip: false };\nconst next = { ...user, vip: true };\nconsole.log(next);', question: 'Что выведется?',
        choices: ['Ошибка', '{ vip: true }', '{ name: "Ая", vip: false }', '{ name: "Ая", vip: true }'], correct: 3,
        explain: 'Копия со всеми полями, vip заменён на true. Сегодня так будем менять одно поле формы.', notes: 'Голосование. Это понадобится в теме 4.' },
      { self: 'Управляемое поле похоже на бланк заказа у кассы. Готовят то, что записано в бланке, а экран над кассой показывает записанное. Не вписали имя в бланк: на экране его нет.\n\nВ React бланк это состояние, экран это поле ввода, а кассир это onChange: он вписывает в состояние каждую букву.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Управляемое поле: <em>значение в состоянии</em>',
        lead: 'Как бланк заказа и экран у кассы.', minutes: 2,
        notes: 'Без кода. На третьем шаге спросите: «гость назвал имя, а кассир не записал. Что на экране?» Пусто. Так и поле без onChange не печатается: это главная ошибка урока.' },
      { self: 'Управляемое поле: `value` берут из состояния, а `onChange` на каждую букву записывает новое значение в состояние.\n\nЗначение живёт в переменной name. Поэтому строка «Заказ для» обновляется на лету, а чтобы очистить поле, достаточно поменять состояние: `setName("")`.\n\nquerySelector не нужен: значение уже в переменной.',
        id: 'controlled', focus: [[1, 4], [5, 5], [7, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'Поле', title: 'value и <em>onChange</em>',
        lead: 'Поле показывает состояние.', minutes: 3, file: 'OrderName.tsx',
        code: 'const [name, setName] = useState("");\n\n<input\n  value={name}\n  onChange={(e) => setName(e.target.value)}\n/>\n<p>Заказ для: {name}</p>\n\n<button onClick={() => setName("")}>\n  Очистить\n</button>',
        items: [['value={name}', 'Поле показывает то, что в состоянии name.', 'controlled input — управляемое поле'], ['onChange', 'Срабатывает на каждую букву: `e.target.value` текст поля.', 'event — событие'], ['setName("")', 'Поменяли состояние, поле опустело само.', 'state — состояние']],
        notes: 'Связь с JS #17: там читали input.value руками при отправке. Здесь значение всегда в name. Спросите: «что покажет строка „Заказ для“, пока поле пустое?»' },
      { self: 'Попробуйте сами: поле поиска по меню хранит текст в состоянии query.', type: 'try', tag: 'пропуски', section: 'Поле', title: 'Свяжите <em>поле поиска</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// поле поиска по меню:\n//   текст в состоянии query\n//   поле показывает query\n//   каждая буква меняет query']], file: 'Search.tsx',
        task: 'Что вписать вместо каждого ___?', how: 'const [query, setQuery] = useState("");\n\n<input\n  value={___}\n  onChange={(e) => setQuery(___)}\n/>',
        answer: 'const [query, setQuery] = useState("");\n\n<input\n  value={query}\n  onChange={(e) => setQuery(e.target.value)}\n/>',
        lines: [['value={query}', 'поле показывает состояние.'], ['e.target.value', 'текст поля вместе с новой буквой.']],
        notes: 'Доп. вопрос: «а если забыть onChange?» Поле не печатается: value всегда пустое.' },
      { self: 'Пройдите по шагам круг управляемого поля: нажали клавишу, сработал onChange, изменилось состояние, React нарисовал поле заново.\n\nНа последнем шаге ловушка: value без onChange, и поле не печатается.', type: 'controlled', tag: 'круг', section: 'Поле', title: 'Круг <em>управляемого поля</em>', lead: 'Нажимайте «Следующий шаг»: где сейчас буква и что в состоянии.', minutes: 3, steps: C.length,
        notes: 'Перед каждым шагом спрашивайте: «что сейчас в состоянии?» Последний шаг: в консоли браузера React в этом случае пишет предупреждение про value без onChange.' },
      { self: 'Проверьте себя до объяснения: у галочки «Сахар» нужно узнать, отмечена ли она. Что взять из события?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Поля', title: 'Отмечена ли <em>галочка</em>?', lead: 'input type="checkbox"', minutes: 1.5,
        code: '<input type="checkbox"\n  onChange={(e) => setSugar(___)} />', question: 'Что вписать вместо ___?',
        choices: ['e.target.selected', 'e.target.value', 'e.checked', 'e.target.checked'], correct: 3,
        explain: 'У галочки true или false лежит в checked. В value у неё строка "on", отмечена она или нет.', notes: 'Голосование до объяснения. Кто выбрал value, тот прав для текстового поля: у галочки по-другому.' },
      { self: 'Число: value у поля всегда строка, число получают через `Number(e.target.value)`. Иначе "1" + 1 даст "11".\n\nГалочка: состояние связывают с `checked`, а не с value, и берут `e.target.checked`.\n\nСписок: `value` пишут у самого select, а не selected у option.',
        id: 'fields', focus: [[1, 3], [5, 7], [9, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Поля', title: 'Число, галочка <em>и список</em>',
        lead: 'Три вида полей.', minutes: 3, file: 'Order.tsx',
        code: '// число: value это строка, нужен Number\n<input type="number" value={qty}\n  onChange={(e) => setQty(Number(e.target.value))} />\n\n// галочка: checked, а не value\n<input type="checkbox" checked={sugar}\n  onChange={(e) => setSugar(e.target.checked)} />\n\n// список: value у самого select\n<select value={drink}\n  onChange={(e) => setDrink(e.target.value)}>\n  <option>Латте</option>\n  <option>Раф</option>\n</select>',
        items: [['number', '`Number(e.target.value)`, иначе "1" + 1 = "11".', 'type conversion — приведение типа'], ['checkbox', '`checked` и `e.target.checked`: true или false.', 'checked — отмечено'], ['select', '`value` пишут у самого select.', 'select — выпадающий список']],
        notes: 'textarea работает как обычное поле: value и onChange. Покажите: без Number после «1» и «+1» в состоянии будет "11".' },
      { self: 'Попробуйте сами: заказ кофе. Напиток выбирают в списке, количество вводят числом.', type: 'try', tag: 'пропуски', section: 'Поля', title: 'Напиток <em>и количество</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// заказ кофе:\n//   drink: строка, "Латте" или "Раф"\n//   qty: число чашек']], file: 'Order.tsx',
        task: 'Что вписать вместо каждого ___?', how: '<select value={drink}\n  onChange={(e) => setDrink(___)}>\n  <option>Латте</option>\n  <option>Раф</option>\n</select>\n\n<input type="number" value={qty}\n  onChange={(e) => setQty(___)} />',
        answer: '<select value={drink}\n  onChange={(e) => setDrink(e.target.value)}>\n  <option>Латте</option>\n  <option>Раф</option>\n</select>\n\n<input type="number" value={qty}\n  onChange={(e) => setQty(Number(e.target.value))} />',
        lines: [['setDrink(e.target.value)', 'название напитка нужно строкой, как есть.'], ['Number(e.target.value)', 'qty число: строку из поля переводим в число.']],
        notes: 'Спросите: «почему во втором пропуске не просто e.target.value?» Состояние qty число, а поле отдаёт строку.' },
      { self: 'Проверьте себя до объяснения: форму отправили, в обработчике только setSent(true). Что увидит человек?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Отправка', title: 'Форма <em>отправилась</em>', lead: 'onSubmit без preventDefault.', minutes: 1.5,
        code: '<form onSubmit={() => setSent(true)}>\n  <button>Заказать</button>\n</form>', question: 'Что будет после нажатия?',
        choices: ['Покажется «Отправлено»', 'Страница перезагрузится, состояние пропадёт', 'Ничего', 'Ошибка TypeScript'], correct: 1,
        explain: 'Браузер по умолчанию отправляет форму и перезагружает страницу. Состояние React при этом пропадает. Отменяют это через e.preventDefault().',
        notes: 'Голосование до объяснения. Связь с JS #17: там тоже писали preventDefault.' },
      { self: 'Форму отправляют через `onSubmit` на form: это событие самой формы, оно приходит и по кнопке, и по клавише Enter.\n\nПервой строкой `e.preventDefault()`: иначе браузер перезагрузит страницу. `React.FormEvent` это тип события отправки формы для TypeScript.\n\nКнопка внутри формы без type отправляет форму. Кнопке, которая не должна отправлять, пишут `type="button"`.',
        id: 'submit', focus: [[7, 7], [1, 2], [10, 10]], type: 'theory', tag: 'тема 3 из 5', section: 'Отправка', title: 'onSubmit и <em>preventDefault</em>',
        lead: 'Отправить без перезагрузки.', minutes: 3, file: 'Order.tsx',
        code: 'function handleSubmit(e: React.FormEvent) {\n  e.preventDefault();   // без перезагрузки\n  setOrders([...orders, name]);\n  setName("");   // очистить поле\n}\n\n<form onSubmit={handleSubmit}>\n  {/* поля формы */}\n  <button>Заказать</button>\n  <button type="button" onClick={reset}>Очистить</button>\n</form>',
        items: [['onSubmit', 'Срабатывает и от кнопки, и от Enter.', 'form submit — отправка формы'], ['preventDefault', 'Отменяет перезагрузку. `React.FormEvent` это тип события.', 'default — по умолчанию'], ['type="button"', 'Без type кнопка отправляет форму.', 'button type — тип кнопки']],
        notes: 'Покажите вживую: уберите preventDefault, нажмите «Заказать», страница мигнула и список заказов пропал.' },
      { self: 'Попробуйте сами: форма отзыва отправляется без перезагрузки страницы.', type: 'try', tag: 'пропуски', section: 'Отправка',
        title: 'Отправьте <em>форму</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// форма отзыва:\n//   отправка по кнопке и по Enter\n//   страница не перезагружается\n//   после отправки поле пустое']],
        file: 'Review.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'function send(e: React.FormEvent) {\n  e.___();\n  setText("");\n}\n\n<form ___={send}>\n  <button>Отправить</button>\n</form>',
        answer: 'function send(e: React.FormEvent) {\n  e.preventDefault();\n  setText("");\n}\n\n<form onSubmit={send}>\n  <button>Отправить</button>\n</form>',
        lines: [['e.preventDefault()', 'отменить перезагрузку страницы.'], ['onSubmit={send}', 'на форме: сработает и кнопка, и Enter.']],
        notes: 'Доп. вопрос: «а если onClick на кнопке?» Клик сработает раньше проверки полей (required), и перезагрузку страницы он не отменит. Поэтому onSubmit.' },
      { self: 'Проверьте себя до объяснения: поля формы лежат в одном объекте form. Как поменять только name?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Объект', title: 'Поменять <em>одно поле</em>', lead: 'form = { name, people }', minutes: 1.5,
        code: 'const [form, setForm] = useState({ name: "", people: "" });', question: 'Как поменять только name?',
        choices: ['form.name = v', 'setForm({ name: v })', 'setForm({ ...form, name: v })', 'setName(v)'], correct: 2,
        explain: 'Копия формы со всеми полями, name заменён. setForm({ name: v }) потеряет people, а form.name = v меняет старый объект, и React не перерисует.',
        notes: 'Голосование до объяснения. Напомните вторую разминку: там был тот же spread.' },
      { self: 'Когда полей много, форму держат одним объектом в состоянии. Тип `Form` описывает все поля.\n\nОдно поле меняют копией: `{ ...form, name: e.target.value }`, остальные поля остаются.\n\nПример: запись на экскурсию. Сколько человек, в форме храним строкой: так её отдаёт поле. В число переводим, когда считаем: `Number(form.people)`. Сброс всей формы: `setForm(empty)`.',
        id: 'object', focus: [[1, 3], [5, 10], [12, 12]], type: 'theory', tag: 'тема 4 из 5', section: 'Объект', title: 'Форма <em>одним объектом</em>',
        lead: 'useState на всю форму.', minutes: 3, file: 'Trip.tsx',
        code: 'type Form = { name: string; people: string; lunch: boolean };\nconst empty: Form = { name: "", people: "", lunch: false };\nconst [form, setForm] = useState<Form>(empty);\n\n<input value={form.name}\n  onChange={(e) => setForm({ ...form, name: e.target.value })} />\n<input type="number" value={form.people}\n  onChange={(e) => setForm({ ...form, people: e.target.value })} />\n<input type="checkbox" checked={form.lunch}\n  onChange={(e) => setForm({ ...form, lunch: e.target.checked })} />\n\nsetForm(empty);   // сброс после отправки',
        items: [['Один объект', 'Тип `Form` описывает все поля.', 'form state — состояние формы'], ['{ ...form, name }', 'Копия, в которой заменено одно поле.', 'spread — разворот объекта'], ['setForm(empty)', 'Сброс всей формы одной строкой.', 'reset — сброс формы']],
        notes: 'Спросите: «почему people строка, а не число?» Поле отдаёт строку, а пустое поле это "", не 0. В число переводим, когда считаем: о том же вопрос 3 в ДЗ.' },
      { self: 'Попробуйте сами: форма записи хранит имя и телефон в одном объекте. Поле телефона меняет только phone.', type: 'try', tag: 'пропуски', section: 'Объект', title: 'Поменяйте <em>только телефон</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// форма записи на урок:\n//   name и phone в одном объекте\n//   поле телефона меняет только phone,\n//   имя остаётся']], file: 'SignUp.tsx',
        task: 'Что вписать вместо каждого ___?', how: 'const [form, setForm] = useState({ name: "", phone: "" });\n\n<input value={form.phone}\n  onChange={(e) => setForm({ ___, phone: ___ })} />',
        answer: 'const [form, setForm] = useState({ name: "", phone: "" });\n\n<input value={form.phone}\n  onChange={(e) => setForm({ ...form, phone: e.target.value })} />',
        lines: [['...form', 'копия всех полей: имя не пропадёт.'], ['phone: e.target.value', 'новое значение только для телефона.']],
        notes: 'Доп. вопрос: «что будет без ...form?» Имя сотрётся при первой цифре телефона.' },
      { self: 'Проверьте себя до объяснения: в форме записи не вписали имя, а без него записать нельзя. Где хранить текст ошибки?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Неверный ввод', title: 'Где <em>ошибки</em>?',
        lead: 'Имя не вписано.', minutes: 1.5, question: 'Где хранить ошибки ввода формы?',
        choices: ['В localStorage', 'В отдельном useState', 'Нигде: считать из формы при каждой отрисовке', 'В props'], correct: 2,
        explain: 'Ошибка зависит только от того, что в форме. Её считают из form, и она всегда совпадает с полями. Отдельное состояние легко забыть обновить.',
        notes: 'Голосование до объяснения. Связь с React #4: отфильтрованный список тоже не хранили, а считали.' },
      { self: 'Ошибки ввода не хранят в состоянии, а считают из формы при каждой отрисовке. Объект `errors`: ключ это имя поля, значение это текст ошибки.\n\nПод каждым полем показывают его ошибку: `{errors.name && <p>…</p>}`. Так сразу видно, какое поле исправить.\n\nПока ошибки есть, кнопку выключают: `disabled={!ok}`. В домашнем задании ошибки показывают после первой попытки отправки: флаг submitted.',
        id: 'errors', focus: [[1, 4], [6, 8], [10, 10]], type: 'theory', tag: 'тема 5 из 5', section: 'Неверный ввод', title: 'Ошибки <em>под полями</em>',
        lead: 'Ошибки считают из формы.', minutes: 3, file: 'Trip.tsx',
        code: 'const errors: { name?: string; people?: string } = {};\nif (form.name.trim() === "") errors.name = "Введите имя";\nif (Number(form.people) < 1) errors.people = "Минимум 1 человек";\nconst ok = !errors.name && !errors.people;\n\n<input value={form.name}\n  onChange={(e) => setForm({ ...form, name: e.target.value })} />\n{errors.name && <p className="error">{errors.name}</p>}\n\n<button disabled={!ok}>Записаться</button>',
        items: [['Объект errors', 'Считают из form, без useState.', 'validation — проверка ввода'], ['Под полем', '`errors.name` стоит под полем имени.', 'inline error — ошибка у поля'], ['disabled={!ok}', 'Кнопка выключена, пока есть ошибки.', 'disabled — выключенная кнопка']],
        notes: 'Напечатайте в поле имени первую букву: ошибка исчезла сама, никто её не убирал. Спросите: «почему?» Её посчитали заново при отрисовке.' },
      { self: 'Проверьте себя: форму только что открыли, поля пустые. Что человек увидит под полем имени и на кнопке?', type: 'quiz', vote: true, tag: 'проверка', section: 'Неверный ввод', title: 'Пустая <em>форма</em>',
        lead: 'Код из темы 5, поля пустые.', minutes: 2,
        code: '{errors.name && <p className="error">{errors.name}</p>}\n<button disabled={!ok}>Записаться</button>', question: 'Что видно сразу после открытия?',
        choices: ['Ничего, кнопка включена', '«Введите имя», кнопка выключена', 'Ошибку TypeScript', 'Пустой красный абзац'], correct: 1,
        explain: 'Имя пустое, ошибка считается сразу. Чтобы не пугать красным с порога, в ДЗ ошибки показывают после первой попытки: submitted && errors.name.',
        notes: 'Голосование. Это мостик к шагу 6 домашнего задания (флаг submitted).' },
      { self: 'Шесть типичных ошибок с формами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем, что случилось, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «где живёт значение поля?»' },
      { type: 'type', project: 'Турнир «Ночь игр»', tag: 'проект урока', section: 'Практика', title: 'Турнир <em>«Ночь игр»</em>', lead: 'Анкета команды: печатаете код и сразу видите, как он работает.', minutes: 19, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Первый шаг на странице не виден: он готовит память анкеты. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, на том же устройстве продолжат с того же места. Кто закончил, пусть найдёт в коде value, checked, Number и preventDefault и скажет, зачем каждый.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>заказ кофе</em>', lead: 'Поля в одном объекте, ошибки и отправка.',
        minutes: 21, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя по пунктам на слайде. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Все слайды»).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Весь урок одной страницей: откройте кнопкой ниже или сохраните в PDF.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: регистрация. Email, пароль, повтор пароля и согласие, проверка ввода и отправка без перезагрузки.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>регистрация</em>', lead: 'Поля, проверка и отправка.',
        minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Поле не печатается', problem: 'Хотели поле ввода имени, а в нём ничего не печатается.', ask: 'Кто меняет value?', bad: '<input value={name} />\n// Warning: value without onChange', good: '<input value={name}\n  onChange={(e) => setName(e.target.value)} />', why: 'React всё время ставит в поле value из состояния, а оно не меняется.' },
      { title: 'Страница мигнула', problem: 'Отправили форму, страница мигнула, и всё сбросилось.', ask: 'Что форма делает по умолчанию?', bad: 'function handleSubmit() {\n  setOrders([...orders, name]);\n}\n// всё сбросилось', good: 'function handleSubmit(e: React.FormEvent) {\n  e.preventDefault();\n  …\n}', why: 'Отправка формы по умолчанию перезагружает страницу.' },
      { title: '"1" + 1 = "11"', problem: 'Ввели количество 1 и прибавили 1, а получилось «11».', ask: 'Что лежит в e.target.value?', bad: 'onChange={(e) => setQty(e.target.value)}\n// qty + 1 → "11"', good: 'onChange={(e) => setQty(Number(e.target.value))}', why: 'value всегда строка. TypeScript тоже подскажет: string не number.' },
      { title: 'Галочка всегда "on"', problem: 'Хотели галочку «сахар», а в состоянии всегда "on".', ask: 'Где у чекбокса true и false?', bad: '<input type="checkbox" value={sugar}\n  onChange={(e) => setSugar(e.target.value)} />', good: '<input type="checkbox" checked={sugar}\n  onChange={(e) => setSugar(e.target.checked)} />', why: 'Отмечена галочка или нет, лежит в checked: true или false.' },
      { title: 'Пропали поля', problem: 'Поменяли имя в форме, и поля people и lunch исчезли.', ask: 'Что делает setForm с объектом?', bad: 'setForm({ name: e.target.value });\n// people и lunch исчезли', good: 'setForm({ ...form, name: e.target.value });', why: 'setForm заменяет объект целиком. Остальные поля копируют через spread.' },
      { title: '«Очистить» отправляет', problem: 'Нажали «Очистить», а форма отправилась.', ask: 'Какой type у кнопки внутри формы по умолчанию?', bad: '<form onSubmit={send}>\n  <button onClick={reset}>Очистить</button>\n</form>', good: '<button type="button" onClick={reset}>\n  Очистить\n</button>', why: 'Кнопка внутри формы по умолчанию type="submit".' },
    ],

    practice: {
      joint: {
        title: 'Заказ кофе', files: 'src/App.tsx',
        tasks: [
          ['Имя', '{ ...form, name }', 'НОВОЕ'],
          ['Напиток', 'select', 'поле'],
          ['Количество', 'Number(…)', 'строка → число'],
          ['Сахар', 'checked', 'checkbox'],
          ['Комментарий', 'textarea + счётчик', 'поле'],
          ['Проверка', 'errors · disabled', 'под полями'],
          ['Отправка', 'onSubmit + preventDefault', 'НОВОЕ'],
          ['Сброс', 'setForm(empty)', 'type="button"'],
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
      ['Сброс формы', 'reset', '«ресет»', 'setForm(empty)'],
      ['Тип события', 'React.FormEvent', '«форм ивент»', 'handleSubmit(e)'],
      ['Неактивная кнопка', 'disabled', '«дизейблд»', 'disabled={!ok}'],
    ],

    summary: [
      ['Поле', 'controlled', ['`value={x}` из состояния.', '`onChange={(e) => setX(e.target.value)}`.', 'Очистить: `setX("")`.']],
      ['Типы полей', 'inputs', ['number: `Number(e.target.value)`.', 'checkbox: `checked` и `e.target.checked`.', 'select и textarea: `value` и `onChange`.']],
      ['Отправка', 'submit', ['`<form onSubmit={handleSubmit}>`.', '`e.preventDefault()` первой строкой.', 'Кнопка, которая не отправляет: `type="button"`.']],
      ['Объект формы', 'form state', ['`useState<Form>(empty)`.', '`setForm({ ...form, name })`.', 'Сброс: `setForm(empty)`.']],
      ['Ошибки', 'validation', ['`errors` считают из формы, без useState.', '`{errors.name && <p>…</p>}` под полем.', '`disabled={!ok}` или показ после попытки: `submitted`.']],
      ['На лету', 'live', ['Счётчик символов, предпросмотр.', 'Всё считается из состояния формы.', 'Каждая буква вызывает отрисовку.']],
    ],
    exceptions: [
      'value без onChange: поле не печатается, в консоли предупреждение.',
      'e.target.value всегда строка, даже у type="number".',
      'У галочки checked, а не value.',
      'Без preventDefault страница перезагрузится, состояние пропадёт.',
      'Кнопка в form без type отправляет форму.',
      'setForm({ name }) стирает остальные поля: нужен spread.',
      'onSubmit пишут на form, а не onClick на кнопке: клик срабатывает раньше проверки полей.',
      'У select value пишут на самом select, а не selected на option.',
      'Ошибки не хранят в useState, а считают из формы.',
      'value={undefined} делает поле неуправляемым: начинайте с "".',
    ],
  };
})();
