/* React #4. Списки и ключи */
(() => {
  const K = [
    { items: [['1', 'Латте', 'без сахара'], ['2', 'Раф', 'двойной'], ['3', 'Чай', 'с мёдом']], byIndex: ['без сахара', 'двойной', 'с мёдом'], say: 'Три напитка, в каждой строке — поле с заметкой (это состояние внутри строки).', term: 'list item state — состояние строки' },
    { items: [['2', 'Раф', 'двойной'], ['3', 'Чай', 'с мёдом']], byIndex: ['без сахара', 'двойной'], bad: true, say: 'Удалили Латте. Слева key = индекс: React думает, что удалили ПОСЛЕДНЮЮ строку (key 2), и заметки «съехали». Справа key = id — всё верно.', term: 'key — ключ элемента' },
    { items: [['3', 'Чай', 'с мёдом'], ['2', 'Раф', 'двойной']], byIndex: ['без сахара', 'двойной'], bad: true, say: 'Отсортировали. С индексами опять перепутано. С id React просто переставил строки вместе с их состоянием.', term: 'stable identity — стабильная идентичность' },
  ];

  window.LESSON = {
    track: 'react', n: 4, title: 'Списки и ключи',
    methods: ['map', 'filter', 'key'],
    materials: {
      joint: { title: 'Вместе: меню с фильтром', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      solo: { title: 'Самостоятельно: список дел', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: список с фильтром', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Список с фильтром»

Каталог магазина как список: каждый товар — компонент со своим ключом. Фильтр по категории, сортировка по цене, переключатель «только в наличии», пустое состояние, удаление и итоги — всё вычисляется из состояния.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. Код пишите в src/App.tsx под каждым шагом ТЗ.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• map → список компонентов с key из id;
• фильтр по категории и переключатель «в наличии»;
• сортировка копии массива по возрастанию и убыванию;
• пустое состояние «Ничего не найдено»;
• удаление из списка и итоги: количество и сумма.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Сто товаров —<br><span>одна строка</span>',
      sub: 'Массив данных превращаем в список компонентов через map. Ключ key помогает React понять, какой элемент какой — при удалении и сортировке.',
      pills: ['items.map(…)', 'key={item.id}', 'filter', 'sort копии', 'пустой список', 'вычисление'],
      console: [['menu.map(…)', '[<li/>, <li/>…]', 'array'], ['key={item.id}', 'уникальный', 'string'], ['visible.length', '3', 'number'], ['[...list].sort(…)', 'новый массив', 'array']],
      input: '{menu.map((m) => <li key={m.id}>{m.title}</li>)}',
      caption: 'lists',
    },
    end: {
      h1: 'Данные → map →<br><em>список на экране.</em>',
      p: 'map превращает массив в элементы, key из id помогает React не путать строки. Фильтр, сортировка и итоги — это вычисления из состояния, а не отдельное состояние. Пустой результат показываем отдельным сообщением.',
      tags: ['list.map((x) => <Item key={x.id} … />)', 'list.filter(…)', '[...list].sort(…)', '{visible.length === 0 && …}', 'setList(list.filter(…))'],
      next: 'эффекты и загрузка данных — useEffect и fetch в компоненте.',
    },

    views: {
      // key = индекс против key = id
      keys(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, K.length - 1)), t = K[i];
        const col = (byId) => t.items.map(([id, title, note], k) => {
          const shown = byId ? note : t.byIndex[k];
          const wrong = !byId && shown !== note;
          return '<div class="ky-row ' + (wrong ? 'wrong' : 'ok') + '"><span class="ky-key">key=' + (byId ? id : k) + '</span><b>' + h.esc(title) + '</b><span class="ky-note">' + h.esc(shown) + '</span></div>';
        }).join('');
        return '<div class="ky-wrap"><div class="ky-col"><div class="pane-heading"><span>key={index}</span><span>' + (t.bad ? '✗ заметки съехали' : 'пока всё ок') + '</span></div>' + col(false) + '</div>'
          + '<div class="ky-col"><div class="pane-heading"><span>key={item.id}</span><span>✓ всегда верно</span></div>' + col(true) + '</div>'
          + '<div class="ky-bottom"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, K.length) + '</div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['map без key', 'работает + warning', 'error'], ['key={Math.random()}', '✗ каждый раз новый — всё пересоздаётся', 'error'], ['key={item.id}', '✓ правильно', 'boolean'], ['list.sort(…) в рендере', '✗ мутирует состояние', 'error'],
          ['[...list].sort(…)', '✓ копия', 'array'], ['{[].map(…)}', 'ничего не рисует', 'array'], ['map возвращает строки', 'тоже можно', 'string'], ['отдельный useState для visible', '✗ лишнее — вычисляйте', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #4. Списки — главное в любом приложении: товары, сообщения, задачи. Связь с JS #12: map, filter. Новое — key. План: 5 — разминка, 30 — теория и демо ключей, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>map</em>', lead: 'JS #12.', minutes: 2,
        code: 'const prices = [180, 250];\nconst labels = prices.map((p) => p + " сом");\nconsole.log(labels.length);', question: 'Что выведется?', choices: ['0', '2', '"180 сом250 сом"', 'undefined'], correct: 1,
        explain: 'map делает новый массив той же длины. В React вместо строк будем возвращать JSX — и получим массив элементов.', notes: '' },
      { type: 'theory', tag: 'map', section: 'Списки', title: 'Массив → <em>список элементов</em>', lead: 'В фигурных скобках можно вернуть массив JSX — React нарисует всё.', minutes: 4,
        code: 'const menu = [\n  { id: 1, title: "Латте", price: 250 },\n  { id: 2, title: "Раф", price: 280 },\n];\n\nreturn (\n  <ul>\n    {menu.map((item) => (\n      <li key={item.id}>\n        {item.title} — {item.price} сом\n      </li>\n    ))}\n  </ul>\n);',
        items: [['map → JSX', 'На каждый элемент данных — элемент интерфейса.', 'rendering lists'], ['Скобки', '`(item) => ( <li/> )` — круглые скобки вокруг JSX в стрелке.', 'implicit return'], ['Компонент на элемент', '`<MenuItem key={m.id} item={m} />` — так и пишут.', 'list item component']],
        notes: 'Покажите, что данные меняются — список сам перестраивается. Никакого createElement.' },
      { type: 'theory', tag: 'key', section: 'Ключи', title: 'key — <em>паспорт</em> элемента', lead: 'Уникальная и постоянная метка, по которой React узнаёт элемент.', minutes: 3,
        code: '// ✓ id из данных\n{menu.map((item) => (\n  <MenuItem key={item.id} item={item} />\n))}\n\n// ⚠ индекс — только для неизменных списков\n{menu.map((item, index) => (\n  <MenuItem key={index} item={item} />\n))}\n\n// без key: Warning — unique "key" prop',
        items: [['Уникальный', 'Среди соседей в одном списке ключи не повторяются.', 'unique key'], ['Постоянный', 'У элемента всегда один и тот же ключ — обычно id из базы.', 'stable key'], ['Не индекс', 'Индекс меняется при удалении и сортировке — строки путаются.', 'index as key ⚠']],
        notes: 'key не передаётся в компонент как prop — это служебная метка для React.' },
      { type: 'keys', tag: 'ключи', section: 'Ключи', title: 'Индекс или <em>id</em>?', lead: 'Удаляем и сортируем — смотрим на заметки в строках.', minutes: 4, steps: K.length, notes: 'Это не теоретическая проблема: так ломаются формы в списках, отметки «выполнено», анимации.' },
      { type: 'theory', tag: 'фильтр', section: 'Фильтр и сортировка', title: 'Фильтр — это <em>вычисление</em>', lead: 'Не храним отфильтрованный список в состоянии — считаем его при каждом рендере.', minutes: 4,
        code: 'const [category, setCategory] = useState<Category>("all");\nconst [sortAsc, setSortAsc] = useState(false);\n\n// вычисляем при каждом рендере\nconst filtered = menu.filter(\n  (m) => category === "all" || m.category === category\n);\nconst visible = sortAsc\n  ? [...filtered].sort((a, b) => a.price - b.price)\n  : filtered;\n\nreturn visible.length === 0\n  ? <p>Ничего не найдено</p>\n  : <ul>{visible.map((m) => <MenuItem key={m.id} item={m} />)}</ul>;',
        items: [['Состояние — минимум', 'Храним выбор пользователя (категорию), а не результат.', 'derived state — вычисляемое'], ['sort — по копии', '`[...arr].sort` — sort мутирует (JS #13).', 'immutable sort'], ['Пустой список', 'Отдельное сообщение — пользователь не гадает.', 'empty state']],
        notes: 'Частая ошибка новичков: useState для filtered и синхронизация вручную. Не нужно!' },
      { type: 'theory', tag: 'удаление', section: 'Изменение списка', title: 'Удалить и <em>изменить</em> элемент', lead: 'Список в состоянии — меняем только через новый массив.', minutes: 3,
        code: 'const [tasks, setTasks] = useState<Task[]>(initial);\n\nfunction remove(id: number) {\n  setTasks(tasks.filter((t) => t.id !== id));\n}\n\nfunction toggle(id: number) {\n  setTasks(tasks.map((t) =>\n    t.id === id ? { ...t, done: !t.done } : t\n  ));\n}\n\n<TaskItem key={t.id} task={t} onRemove={remove} onToggle={toggle} />',
        items: [['filter — удалить', 'Новый массив без элемента.', 'remove'], ['map + spread — изменить', 'Нужный элемент — копия с изменением, остальные — как были.', 'update — JS #13'], ['Колбэки в строку', 'Строка сообщает id родителю — родитель меняет состояние.', 'lifting state up']],
        notes: 'Это те же три операции, что в JS #13 «без мутаций». Теперь они вызывают перерисовку.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: Math.random как key и sort без копии.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки со списками.', minutes: 4, notes: 'Warning о key — в консоли, учите туда смотреть.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню с фильтром</em>', lead: 'Список, категории, сортировка, удаление, итоги.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>список дел</em>', lead: 'Задачи: отметить, удалить, фильтр «все / активные / готовые».', minutes: 15, notes: 'Спрашивайте: «что хранить в состоянии, а что вычислить?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: список с фильтром.' },
    ],

    bugs: [
      { title: 'Нет key', problem: 'Список меню выводится, а React предупреждает: нужен уникальный key.', ask: 'Чего не хватает элементам списка?', bad: '{menu.map((m) => <li>{m.title}</li>)}\n// Warning: unique "key" prop', good: '{menu.map((m) => <li key={m.id}>{m.title}</li>)}', why: 'React нужен ключ, чтобы отличать элементы при изменениях.' },
      { title: 'Фигурные без return', problem: 'Хотели список меню, а на странице пусто.', ask: 'Что вернула стрелка в map?', bad: '{menu.map((m) => {\n  <li key={m.id}>{m.title}</li>;\n})}\n// пустой список', good: '{menu.map((m) => (\n  <li key={m.id}>{m.title}</li>\n))}', why: 'С `{}` нужен `return` (JS #12). Короче — круглые скобки.' },
      { title: 'Сортировка состояния', problem: 'Хотели показать меню по цене, а изменилось само состояние menu.', ask: 'Что делает sort с массивом?', bad: 'const visible = menu.sort((a, b) => a.price - b.price);\n// menu в состоянии изменился!', good: 'const visible = [...menu].sort((a, b) => a.price - b.price);', why: 'sort меняет массив на месте — это мутация состояния.' },
      { title: 'Отфильтрованное в состоянии', problem: 'Удалили позицию, а отфильтрованный список её всё ещё показывает.', ask: 'Зачем хранить то, что можно вычислить?', bad: 'const [filtered, setFiltered] = useState(menu);\n// забыли обновить после удаления', good: 'const filtered = menu.filter(…);   // вычисление', why: 'Что можно вычислить — не храните. Иначе две правды разойдутся.' },
      { title: 'key на внутреннем теге', problem: 'Поставили key, а React всё равно предупреждает.', ask: 'На какой элемент ставят key?', bad: '{menu.map((m) => (\n  <MenuItem item={m}>\n    <li key={m.id}>…</li>\n  </MenuItem>\n))}', good: '{menu.map((m) => (\n  <MenuItem key={m.id} item={m} />\n))}', why: 'key ставят на ВНЕШНИЙ элемент, который возвращает map.' },
      { title: 'Повторяющиеся ключи', problem: 'Хотели список тегов, а React пишет «duplicate key».', ask: 'Какими должны быть ключи соседей?', bad: '{tags.map((t) => <span key="tag">{t}</span>)}\n// duplicate key', good: '{tags.map((t) => <span key={t}>{t}</span>)}', why: 'Ключи соседей должны различаться.' },
    ],

    practice: {
      joint: {
        title: 'Меню с фильтром', files: 'src/App.tsx',
        tasks: [
          ['Список', 'map + key', 'НОВОЕ'],
          ['Строка', 'MenuItem', 'компонент'],
          ['Категория', 'filter', 'вычисление'],
          ['Сколько', 'visible.length', 'вычисление'],
          ['Дешёвые', '[...].sort', 'копия'],
          ['Пусто', 'empty state', 'НОВОЕ'],
          ['Удалить', 'setMenu(filter)', 'колбэк'],
          ['Сумма', 'reduce', 'итог'],
        ],
      },
      solo: {
        title: 'Список дел', files: 'src/App.tsx',
        tasks: [
          ['Задачи', 'map + key', 'список'],
          ['Строка', 'TaskItem', 'компонент'],
          ['Отметить', 'map + spread', 'изменить'],
          ['Удалить', 'filter', 'удалить'],
          ['Фильтр', 'all / active / done', 'вычисление'],
          ['Пусто', 'empty state', 'сообщение'],
          ['Добавить', '[...tasks, new]', 'новый id'],
          ['Осталось', 'count', 'итог'],
        ],
      },
    },

    glossary: [
      ['Отрисовка списка', 'list rendering', '«рендер списка»', 'list.map(…)'],
      ['Ключ', 'key', '«кей»', 'key={item.id}'],
      ['Уникальный ключ', 'unique key', '«уникальный»', 'id из базы'],
      ['Ключ-индекс', 'index as key', '«индекс как ключ»', 'key={index} ⚠'],
      ['Вычисляемые данные', 'derived state', '«дерайвд»', 'visible = list.filter(…)'],
      ['Пустое состояние', 'empty state', '«эмпти стейт»', 'Ничего не найдено'],
      ['Фильтрация', 'filtering', '«фильтр»', 'filter'],
      ['Сортировка', 'sorting', '«сортировка»', '[...a].sort()'],
      ['Подъём состояния', 'lifting state up', '«поднять стейт»', 'onRemove(id)'],
      ['Элемент списка', 'list item', '«айтем»', '<MenuItem />'],
      ['Предупреждение', 'warning', '«ворнинг»', 'unique "key" prop'],
      ['Идентичность', 'identity', '«идентичность»', 'тот же элемент'],
      ['Неявный возврат', 'implicit return', '«без return»', '(m) => ( <li/> )'],
      ['Без мутаций', 'immutable update', '«иммутабельно»', 'filter · map · spread'],
    ],

    summary: [
      ['Список', 'map', ['`{list.map((x) => <Item key={x.id} item={x} />)}`.', 'Круглые скобки вокруг JSX.', 'Строка — отдельный компонент.']],
      ['key', 'ключ', ['Уникальный среди соседей.', 'Постоянный: id из данных.', 'На внешнем элементе map.']],
      ['Фильтр и сортировка', 'derived', ['Храним выбор, считаем результат.', '`list.filter(…)` при каждом рендере.', '`[...list].sort(…)` — копия.']],
      ['Пусто', 'empty state', ['`visible.length === 0` — сообщение.', 'Не оставлять пустой экран.', 'Тернарный или &&.']],
      ['Изменение', 'update', ['Удалить: `setList(list.filter(…))`.', 'Изменить: `map` + `{ ...x }`.', 'Добавить: `[...list, x]`.']],
      ['Колбэки', 'callbacks', ['Строка вызывает `onRemove(id)`.', 'Родитель меняет состояние.', 'Данные — сверху, события — снизу.']],
    ],
    exceptions: [
      'Без key — работает, но warning и баги при изменениях.',
      'Индекс как key ломает состояние строк при удалении и сортировке.',
      'Math.random() как key — каждый рендер новый элемент.',
      '`sort` мутирует — сортируйте копию.',
      'В стрелке с `{}` нужен return, иначе список пустой.',
      'Не храните отфильтрованный список в useState.',
      'key не попадает в props компонента.',
      'Ключи должны различаться только среди соседей.',
      'map по пустому массиву ничего не рисует — нужен empty state.',
      'Новый id: Math.max(0, ...ids) + 1 или Date.now().',
    ],
  };
})();
