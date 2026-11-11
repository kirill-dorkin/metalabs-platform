/* React #1. Переход к React: Vite, JSX и условия */
(() => {
  const CASES = [
    { label: 'тег', jsx: 'const el = <h1>Привет</h1>;', js: 'const el = jsx("h1", {\n  children: "Привет",\n});', html: '<h1>Привет</h1>', say: 'JSX — это не HTML и не строка. Vite превращает его в вызов функции, которая создаёт элемент.' },
    { label: 'выражение {}', jsx: 'const price = 250;\nconst el = <p className="price">\n  {price} сом\n</p>;', js: 'const el = jsx("p", {\n  className: "price",\n  children: [price, " сом"],\n});', html: '<p class="price">250 сом</p>', say: 'В фигурных скобках — любое JS-выражение. `className` вместо `class` (class — занятое слово в JS).' },
    { label: 'условие &&', jsx: 'const isOpen = true;\nconst el = <div>\n  {isOpen && <b>Открыто</b>}\n</div>;', js: 'const el = jsx("div", {\n  children: isOpen && jsx("b", {\n    children: "Открыто",\n  }),\n});', html: '<div><b>Открыто</b></div>', say: '`&&` — «если да, то покажи». Если `isOpen` = false — ничего не рисуется.' },
    { label: 'тернарный ? :', jsx: 'const isVip = false;\nconst el = <p>\n  {isVip ? "VIP" : "Гость"}\n</p>;', js: 'const el = jsx("p", {\n  children: isVip ? "VIP" : "Гость",\n});', html: '<p>Гость</p>', say: '`? :` — «или то, или это». Для `if/else` прямо внутри разметки.' },
    { label: 'фрагмент <>', jsx: 'const el = <>\n  <h1>Меню</h1>\n  <p>Свежая выпечка</p>\n</>;', js: 'const el = jsx(Fragment, {\n  children: [\n    jsx("h1", { children: "Меню" }),\n    jsx("p", { children: "Свежая выпечка" }),\n  ],\n});', html: '<h1>Меню</h1><p>Свежая выпечка</p>', say: 'Вернуть можно только ОДИН корень. Фрагмент `<>…</>` объединяет, не добавляя лишний div.' },
    { label: 'style={{}}', jsx: 'const el = <span style={{\n  color: "white",\n  background: "#61dafb",\n  padding: 8,\n}}>Хит</span>;', js: 'const el = jsx("span", {\n  style: { color: "white", background: "#61dafb", padding: 8 },\n  children: "Хит",\n});', html: '<span style="color:white;background:#61dafb;padding:8px;border-radius:8px">Хит</span>', say: 'style — объект: внешние `{}` — выражение, внутренние — объект. Свойства в camelCase, числа = px.' },
  ];

  window.LESSON = {
    track: 'react', n: 1, title: 'Переход к React: Vite, JSX и условия',
    methods: ['jsx', 'className', 'Fragment'],
    materials: {
      joint: { title: 'Вместе: витрина кофейни', files: ['src/App.tsx', 'src/main.tsx', 'src/index.css', 'index.html', 'package.json'] },
      solo: { title: 'Самостоятельно: карточка профиля', files: ['src/App.tsx', 'src/main.tsx', 'src/index.css', 'package.json'] },
      homework: { title: 'Домашнее задание: витрина на JSX', files: ['src/App.tsx', 'src/main.tsx', 'src/index.css', 'package.json'] },
    },
    platform: {
      homework: `«Витрина на JSX»

Первое React-приложение: карточка товара на JSX. Данные — обычный объект, на странице — название, цена, скидка в процентах, наличие, рейтинг и доставка. Всё через выражения в фигурных скобках и условный рендеринг.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала (обычно http://localhost:5173).
4. Код пишите в src/App.tsx под каждым шагом ТЗ. Сохранили — страница обновилась.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• компонент App, возвращающий JSX;
• выражения в {}: данные, вычисления, проценты;
• className и style-объект;
• условия: &&, тернарный оператор, return null;
• маленькие компоненты и фрагменты.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Экран —<br><span>это функция</span>',
      sub: 'React: описываем, КАК должна выглядеть страница при этих данных, — а обновлять DOM React будет сам. Сразу на TypeScript.',
      pills: ['Vite', 'react-ts', 'JSX', '{выражение}', 'className', '&& · ? :', 'компонент'],
      console: [['<h1>Привет</h1>', 'React-элемент', 'object'], ['{price * 2}', '500', 'number'], ['{isOpen && <b/>}', 'или ничего', 'boolean'], ['function App()', 'компонент', 'object']],
      input: 'return <h1>Кофейня «Утро»</h1>;',
      caption: 'jsx',
    },
    end: {
      h1: 'Описали —<br><em>React нарисовал.</em>',
      p: 'Компонент — функция, которая возвращает JSX. В фигурных скобках — любые выражения, className вместо class, style — объект. Условия: && и ? :, а чтобы ничего не рисовать — return null.',
      tags: ['function App() { return … }', '{price} сом', 'className="card"', 'style={{ color: "red" }}', '{ok && <b/>}', '<>…</>'],
      next: 'компоненты и props — передаём данные из одного компонента в другой.',
    },

    views: {
      // JSX → вызов функции → элемент на странице
      jsx(s, st, h) {
        const i = Math.max(0, Math.min(st.pick || 0, CASES.length - 1)), c = CASES[i];
        return '<div class="jx-wrap"><div class="jx-picks"><div class="caps">Пример</div>' + CASES.map((x, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.esc(x.label) + '</button>').join('') + '</div>'
          + '<div class="jx-flow"><div class="jx-col"><div class="pane-heading"><span>App.tsx — пишем</span><span>JSX</span></div>' + h.codeWindow(c.jsx, { caption: 'App.tsx' }) + '</div>'
          + '<div class="jx-arrow">Vite →</div><div class="jx-col"><div class="pane-heading"><span>что на самом деле</span><span>JS</span></div>' + h.codeWindow(c.js, { caption: 'App.js' }) + '</div>'
          + '<div class="jx-arrow">React →</div><div class="jx-col"><div class="pane-heading"><span>на странице</span><span>DOM</span></div><div class="jx-page">' + c.html + '</div></div>'
          + '<div class="mem-step jx-say">' + h.rich(c.say) + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['<div class="a">', '⚠ нужно className', 'error'], ['return <h1/><p/>', '✗ два корня', 'error'], ['{2 + 2}', '4 на странице', 'number'], ['{false && <b>x</b>}', 'ничего', 'boolean'],
          ['{0 && <b>x</b>}', '«0» на странице ⚠', 'number'], ['<img src="a.png">', '✗ нужно />', 'error'], ['style="color: red"', '✗ нужен объект', 'error'], ['function card() {…} <card/>', '✗ компонент — с большой', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #1. Большой переход: вместо ручного DOM — описание экрана. Опирайтесь на JS #19 и TS #6: там мы сами писали render(). React делает это за нас. До урока: проверьте Node.js и что npm install в папке практики проходит. План: 10 — зачем React, 30 — JSX, 30 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>JS #19</em>', lead: 'Цикл приложения.', minutes: 2,
        code: 'cart.push(product);\n// забыли вызвать renderCart()', question: 'Что увидит пользователь?', choices: ['Новый товар в корзине', 'Старую корзину — данные и экран разошлись', 'Ошибку', 'Пустую страницу'], correct: 1,
        explain: 'Данные изменились, а экран — нет: мы забыли перерисовать. React решает именно это: экран всегда собирается из данных автоматически.', notes: '' },
      { type: 'theory', tag: 'зачем', section: 'Зачем React', title: 'Ручной DOM <em>устаёт</em>', lead: 'Чем больше приложение, тем чаще экран расходится с данными.', minutes: 3,
        code: '// JS: КАК изменить страницу (императивно)\nconst li = document.createElement("li");\nli.textContent = product.title;\nlist.append(li);\ntotal.textContent = getTotal() + " сом";\n\n// React: КАКОЙ должна быть страница\nreturn (\n  <ul>\n    {cart.map((p) => <li key={p.id}>{p.title}</li>)}\n  </ul>\n);',
        items: [['Императивно', 'Пошагово говорим браузеру, что поменять. Легко забыть шаг.', 'imperative — императивный'], ['Декларативно', 'Описываем результат для текущих данных. React сам находит разницу.', 'declarative — декларативный'], ['UI = f(данные)', 'Экран — функция от данных. Поменяли данные — экран обновился.', 'UI as a function of state']],
        notes: 'React создали в Facebook (2013). Сейчас на нём — Instagram, Netflix, Airbnb, огромная часть вакансий.' },
      { type: 'theory', tag: 'Vite', section: 'Проект', title: 'Проект за <em>одну команду</em>', lead: 'Vite — тот же, что в TS #6, только шаблон react-ts.', minutes: 3, codeTitle: 'Терминал',
        code: '# создать проект\nnpm create vite@latest coffee -- --template react-ts\ncd coffee\nnpm install\nnpm run dev          # http://localhost:5173\n\n# внутри:\n# index.html     ← <div id="root"></div>\n# src/main.tsx   ← рисует <App /> в #root\n# src/App.tsx    ← наш главный компонент\n# src/index.css  ← стили',
        items: [['react-ts', 'Шаблон React + TypeScript. Файлы компонентов — .tsx.', 'template — шаблон'], ['#root', 'Один пустой div. Всё приложение React рисует внутри него.', 'root — корень'], ['Горячая перезагрузка', 'Сохранили — изменения на странице за долю секунды.', 'HMR — hot module replacement']],
        links: [['React — официальная документация', 'https://react.dev/learn'], ['Vite — начало работы', 'https://vite.dev/guide/']],
        notes: 'В практике проект уже создан — нужно только npm install. Покажите команду создания с нуля для дома.' },
      { type: 'theory', tag: 'компонент', section: 'JSX', title: 'Компонент — <em>функция</em>', lead: 'Принимает данные, возвращает JSX — кусок интерфейса.', minutes: 3,
        code: 'export default function App() {\n  const cafe = "Утро";\n  const price = 250;\n\n  return (\n    <main>\n      <h1>Кофейня «{cafe}»</h1>\n      <p className="price">Латте — {price} сом</p>\n    </main>\n  );\n}',
        items: [['Имя с большой', '`App`, `ProductCard` — так React отличает компонент от тега.', 'component — компонент'], ['return (…)', 'JSX в круглых скобках, если в несколько строк.', 'JSX — разметка в JS'], ['TS выводит тип', 'Тип результата писать не нужно — TS знает: JSX.Element.', 'inference']],
        notes: 'Подчеркните: это обычная функция TS. Всё, что знаем о функциях, работает.' },
      { type: 'jsx', tag: 'JSX', section: 'JSX', title: 'Что такое <em>JSX</em> на самом деле', lead: 'Пишем как HTML — получаем вызовы функций.', minutes: 5, notes: 'Пройдите все шесть. Главное: JSX — это JavaScript. Поэтому className, поэтому выражения в {}, поэтому один корень.' },
      { type: 'cards', tag: 'правила', section: 'JSX', title: 'Пять правил <em>JSX</em>', lead: 'Отличия от HTML, на которых все спотыкаются.', minutes: 3,
        cards: [
          ['{}', 'выражения', '{price * 2} · {user.name}', 'Любое значение JS — в фигурных скобках.', 'не `if` и не `for` — выражения', '#61dafb'],
          ['className', 'вместо class', 'className="card"', 'class — занятое слово JS.', '`htmlFor` вместо `for`', '#c792ea'],
          ['один корень', 'обёртка', '<main>…</main> · <>…</>', 'Функция возвращает один элемент.', 'фрагмент — без лишнего div', '#2caf8b'],
          ['/>', 'закрыть всё', '<img /> · <input /> · <br />', 'Каждый тег закрыт, даже пустой.', 'иначе ошибка сборки', '#e0892c'],
          ['camelCase', 'атрибуты', 'onClick · tabIndex', 'Атрибуты и стили — как в JS.', 'числа в style = px', '#d0569a'],
        ] },
      { type: 'theory', tag: 'условия', section: 'Условия', title: 'Условный <em>рендеринг</em>', lead: 'Показать или спрятать — тремя способами.', minutes: 4,
        code: 'function Status() {\n  const isOpen = true;\n  const hasDiscount = false;\n  const isHoliday = false;\n\n  if (isHoliday) return null;          // 1. ранний return\n\n  return (\n    <section>\n      {isOpen && <p>Открыто</p>}        {/* 2. && */}\n      {hasDiscount\n        ? <b>Скидка 10%</b>\n        : <span>Скидок нет</span>}     {/* 3. ? : */}\n    </section>\n  );\n}',
        items: [['&&', 'Показать, если условие true. Иначе — ничего.', 'logical AND rendering'], ['? :', 'Одно из двух. Внутри JSX нельзя `if`, а тернарный — можно.', 'ternary — тернарный'], ['return null', 'Компонент ничего не рисует.', 'early return — ранний выход']],
        notes: 'Ловушка: {count && <b/>} при count = 0 нарисует «0». Пишите {count > 0 && …}.' },
      { type: 'quiz', tag: 'проверка', section: 'Условия', title: 'Ловушка <em>нуля</em>', lead: 'Товаров в корзине нет.', minutes: 2,
        code: 'const count = 0;\nreturn <div>{count && <b>Товаров: {count}</b>}</div>;', question: 'Что будет на странице?', choices: ['Ничего', '0', 'Товаров: 0', 'Ошибка'], correct: 1,
        explain: '`0 && …` возвращает 0, а React рисует числа. Правильно: `{count > 0 && …}`.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 3, notes: 'Главные ловушки: class, два корня, 0 &&, маленькая буква у компонента.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Читаем ошибку в терминале Vite и в браузере.', minutes: 4, notes: 'Vite показывает ошибку прямо поверх страницы — это удобно, учите читать её.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>витрина кофейни</em>', lead: 'npm install → npm run dev. Пишем App.tsx шаг за шагом.', minutes: 30, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>карточка профиля</em>', lead: 'Данные пользователя, условия и стили.', minutes: 15, notes: 'Спрашивайте: «это выражение? тогда в фигурные скобки».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: витрина на JSX. npm install → npm run dev.' },
    ],

    bugs: [
      { title: 'class вместо className', problem: 'Хотели карточку с классом card, а React пишет предупреждение «Invalid DOM property `class`».', ask: 'Как атрибут класса называется в JSX?', bad: '<div class="card">…</div>\n// Warning: Invalid DOM property `class`', good: '<div className="card">…</div>', why: 'JSX — это JavaScript, а `class` там занятое слово.' },
      { title: 'Два корня', problem: 'Хотели заголовок и абзац, а сборка пишет: «JSX expressions must have one parent».', ask: 'Сколько значений может вернуть компонент?', bad: 'return (\n  <h1>Меню</h1>\n  <p>Выпечка</p>\n);\n// JSX expressions must have one parent', good: 'return (\n  <>\n    <h1>Меню</h1>\n    <p>Выпечка</p>\n  </>\n);', why: 'Функция возвращает одно значение. Оборачиваем во фрагмент.' },
      { title: 'Незакрытый тег', problem: 'Хотели логотип и поле ввода, а JSX не собирается.', ask: 'Что не так с тегами img и input?', bad: '<img src="logo.png">\n<input>', good: '<img src="logo.png" alt="Логотип" />\n<input />', why: 'В JSX закрывается каждый тег.' },
      { title: 'style строкой', problem: 'Хотели красный текст, а React пишет: «style prop expects an object».', ask: 'Как в JSX записывают style?', bad: '<p style="color: red">…</p>\n// style prop expects an object', good: '<p style={{ color: "red" }}>…</p>', why: 'style — объект. Свойства — camelCase: `fontSize`.' },
      { title: 'if внутри JSX', problem: 'Хотели показать «Открыто» по условию, а JSX не собирается.', ask: 'Что можно писать внутри фигурных скобок?', bad: '<div>\n  {if (isOpen) { <p>Открыто</p> }}\n</div>', good: '<div>\n  {isOpen && <p>Открыто</p>}\n</div>', why: 'В `{}` — только выражения. if — инструкция. Используем && или ? :.' },
      { title: 'Компонент с маленькой', problem: 'Хотели показать значок «Хит», а React ищет HTML-тег badge.', ask: 'С какой буквы называют компоненты?', bad: 'function badge() { return <span>Хит</span>; }\n<badge />   // React ищет HTML-тег badge', good: 'function Badge() { … }\n<Badge />', why: 'С маленькой буквы — HTML-тег, с большой — компонент.' },
    ],

    practice: {
      joint: {
        title: 'Витрина кофейни', files: 'src/App.tsx',
        tasks: [
          ['Заголовок', 'return <h1>', 'НОВОЕ: компонент'],
          ['Цена', '{name} — {price}', 'НОВОЕ: выражения'],
          ['Вычисление', '{price * 2}', 'выражение'],
          ['Стиль', 'style={{ }}', 'НОВОЕ'],
          ['Открыто', '&&', 'НОВОЕ: условие'],
          ['Скидка', '? :', 'НОВОЕ'],
          ['Значок', 'function Badge', 'свой компонент'],
          ['Подвал', 'return null', 'ранний выход'],
        ],
      },
      solo: {
        title: 'Карточка профиля', files: 'src/App.tsx',
        tasks: [
          ['Заголовок', '<h1>', 'компонент'],
          ['Имя', '{user.name}', 'объект'],
          ['Город', 'шаблон', 'выражение'],
          ['Подросток', '&&', 'условие'],
          ['Статус', '? :', 'тернарный'],
          ['Аватар', 'style', 'объект стилей'],
          ['Навыки', '.join', 'массив'],
          ['Подвал', 'Footer', 'компонент'],
        ],
      },
    },

    glossary: [
      ['Библиотека интерфейсов', 'React', '«реакт»', 'from "react"'],
      ['Компонент', 'component', '«компонент»', 'function App()'],
      ['Разметка в JS', 'JSX · TSX', '«джей-эс-икс»', '<h1>Привет</h1>'],
      ['Выражение', 'expression', '«в фигурных»', '{price * 2}'],
      ['Класс CSS', 'className', '«класснейм»', 'className="card"'],
      ['Фрагмент', 'Fragment', '«фрагмент»', '<>…</>'],
      ['Условный рендеринг', 'conditional rendering', '«условный рендер»', '{ok && <b/>}'],
      ['Тернарный оператор', 'ternary', '«тернарник»', 'a ? b : c'],
      ['Отрисовка', 'render', '«рендер»', 'return (…)'],
      ['Декларативно', 'declarative', '«декларативно»', 'UI = f(данные)'],
      ['Корневой элемент', 'root', '«рут»', '<div id="root">'],
      ['Сборщик', 'Vite', '«вит»', 'npm run dev'],
      ['Горячая перезагрузка', 'HMR', '«эйч-эм-ар»', 'сохранил — обновилось'],
      ['Встроенные стили', 'inline style', '«инлайн стиль»', 'style={{ color: "red" }}'],
    ],

    summary: [
      ['Зачем React', 'declarative', ['Описываем, какой должна быть страница.', 'React сам обновляет DOM.', 'Экран = функция от данных.']],
      ['Проект', 'Vite react-ts', ['`npm create vite@latest app -- --template react-ts`.', '`npm install`, `npm run dev`.', 'Код — в `src/App.tsx`.']],
      ['Компонент', 'component', ['Функция с большой буквы.', 'Возвращает JSX.', 'Используем как тег: `<Badge />`.']],
      ['JSX', 'правила', ['Выражения — в `{}`.', '`className`, закрытые теги `/>`.', 'Один корень или фрагмент `<>…</>`.']],
      ['Стили', 'style', ['`className` + CSS-файл — основной способ.', '`style={{ fontSize: 20 }}` — объект.', 'Свойства — camelCase.']],
      ['Условия', 'conditional', ['`{ok && <p/>}` — показать, если.', '`{ok ? <a/> : <b/>}` — одно из двух.', '`return null` — ничего не рисовать.']],
    ],
    exceptions: [
      '`class` → `className`, `for` → `htmlFor`.',
      'Только один корень — или фрагмент `<>…</>`.',
      'Каждый тег закрыт: `<img />`, `<br />`.',
      'style — объект, а не строка.',
      'В `{}` нельзя `if` и `for` — только выражения.',
      '`{0 && <b/>}` нарисует «0» — пишите `count > 0 &&`.',
      'Компонент — с большой буквы, иначе React примет его за тег.',
      'Комментарий в JSX: `{/* … */}`.',
      'Открыли index.html двойным кликом — ничего не будет. Нужен `npm run dev`.',
      'Vite показывает ошибку поверх страницы — читайте её.',
    ],
  };
})();
