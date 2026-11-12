/* React #2. Компоненты, props и CSS Modules */
(() => {
  const NODES = [
    { id: 'app', name: 'App', depth: 0, props: [], data: 'products, onAdd', code: 'export default function App() {\n  const handleAdd = (title: string) =>\n    console.log("В корзину:", title);\n\n  return (\n    <main>\n      <Header title="Кофейня «Утро»" />\n      <ProductCard title="Латте" price={250} onAdd={handleAdd} />\n      <ProductCard title="Раф" price={280} isHit onAdd={handleAdd} />\n    </main>\n  );\n}', say: 'App — родитель. Он знает данные и решает, что передать каждому дочернему компоненту.' },
    { id: 'header', name: 'Header', depth: 1, props: [['title', '"Кофейня «Утро»"']], code: 'type HeaderProps = { title: string };\n\nfunction Header({ title }: HeaderProps) {\n  return (\n    <header>\n      <h1>{title}</h1>\n    </header>\n  );\n}', say: 'Header получил одну строку. Он не знает, откуда она, — просто показывает.' },
    { id: 'card1', name: 'ProductCard', depth: 1, props: [['title', '"Латте"'], ['price', '250'], ['onAdd', 'функция']], code: 'type ProductCardProps = {\n  title: string;\n  price: number;\n  isHit?: boolean;\n  onAdd: (title: string) => void;\n};\n\nfunction ProductCard({ title, price, isHit = false, onAdd }: ProductCardProps) {\n  return (\n    <article className={styles.card}>\n      <h3>{title}</h3>\n      {isHit && <Badge>Хит</Badge>}\n      <p>{price} сом</p>\n      <button onClick={() => onAdd(title)}>В корзину</button>\n    </article>\n  );\n}', say: 'Один компонент — разные данные. isHit не передали — сработало значение по умолчанию false.' },
    { id: 'card2', name: 'ProductCard', depth: 1, props: [['title', '"Раф"'], ['price', '280'], ['isHit', 'true'], ['onAdd', 'функция']], code: '<ProductCard\n  title="Раф"\n  price={280}\n  isHit           // то же, что isHit={true}\n  onAdd={handleAdd}\n/>', say: 'Тот же ProductCard, но с isHit — и значок «Хит» появился. Числа и булевы — в {}, строки — в кавычках.' },
    { id: 'badge', name: 'Badge', depth: 2, props: [['children', '"Хит"']], code: 'type BadgeProps = { children: React.ReactNode };\n\nfunction Badge({ children }: BadgeProps) {\n  return <span className={styles.badge}>{children}</span>;\n}\n\n// использование:\n<Badge>Хит</Badge>', say: 'children — всё, что между открывающим и закрывающим тегом. Так делают обёртки: карточки, модалки, кнопки.' },
  ];

  window.LESSON = {
    track: 'react', n: 2, title: 'Компоненты, props и CSS Modules',
    methods: ['props', 'children', 'ReactNode'],
    materials: {
      joint: { title: 'Вместе: карточки меню', files: ['src/App.tsx', 'src/main.tsx', 'src/index.css', 'package.json'] },
      solo: { title: 'Самостоятельно: команда проекта', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
      homework: { title: 'Домашнее задание: карточки товаров', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
    },
    platform: {
      homework: `«Карточки товаров»

Разбиваем страницу магазина на компоненты: карточка товара получает объект Product через props, внутри — компоненты цены, рейтинга и значка. Стили — через CSS Modules, кнопка «В корзину» сообщает родителю через функцию-колбэк.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала.
4. Компоненты — в src/components/, App — в src/App.tsx. В App.tsx — ТЗ по шагам.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• тип props для каждого компонента;
• компонент ProductCard с объектом Product в props;
• PriceTag, Rating и Badge с children;
• необязательные props со значениями по умолчанию;
• CSS Modules и колбэк onAdd.

В конце App.tsx письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Детали<br><span>конструктора</span>',
      sub: 'Компоненты — как детали LEGO: одна карточка товара, сто разных товаров. Данные передаём через props, стили изолируем CSS Modules.',
      pills: ['<Card title="…" />', 'props', 'type Props', 'children', 'по умолчанию', 'CSS Modules', 'колбэк'],
      console: [['<Card title="Латте" />', 'props.title', 'string'], ['price={250}', 'number', 'number'], ['<Badge>Хит</Badge>', 'children', 'object'], ['styles.card', '"_card_x7f"', 'string']],
      input: '<ProductCard title="Раф" price={280} />',
      caption: 'props',
    },
    end: {
      h1: 'Один компонент —<br><em>много данных.</em>',
      p: 'Props — параметры компонента с типом и значениями по умолчанию. children — содержимое между тегами, функция в props — способ сообщить родителю. CSS Modules изолируют стили.',
      tags: ['type Props = { … }', '({ title, price }: Props)', 'isHit = false', 'children: React.ReactNode', 'onAdd: (t: string) => void', 'styles.card'],
      next: 'useState — данные, которые меняются: счётчик, корзина, переключатели.',
    },

    views: {
      // Дерево компонентов: кто кому что передаёт
      ctree(s, st, h) {
        const i = Math.max(0, Math.min(st.pick || 0, NODES.length - 1)), n = NODES[i];
        const node = (k) => { const x = NODES[k]; return '<button class="ct-node d' + x.depth + ' ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '"><b>&lt;' + h.esc(x.name) + ' /&gt;</b>' + (x.props.length ? '<span>' + x.props.map((p) => h.esc(p[0])).join(' · ') + '</span>' : '<span>корень</span>') + '</button>'; };
        const tree = '<div class="ct-tree"><div class="ct-row">' + node(0) + '</div><div class="ct-lines"></div><div class="ct-row">' + node(1) + node(2) + node(3) + '</div><div class="ct-lines small"></div><div class="ct-row">' + node(4) + '</div></div>';
        const props = n.props.length ? n.props.map(([k, v]) => '<div class="ct-prop"><code>' + h.esc(k) + '</code><span>' + h.hlJS(v) + '</span></div>').join('') : '<div class="ct-prop"><code>—</code><span>сам хранит данные</span></div>';
        return '<div class="ct-wrap"><div class="ct-left"><div class="pane-heading"><span>ДЕРЕВО КОМПОНЕНТОВ</span><span>нажмите на компонент</span></div>' + tree + '<div class="caps">props, которые он получил</div><div class="ct-props">' + props + '</div><div class="mem-step">' + h.rich(n.say) + '</div></div>'
          + '<div class="ct-right"><div class="pane-heading"><span>' + h.esc(n.name) + '.tsx</span><span>код</span></div>' + h.codeWindow(n.code, { caption: n.name + '.tsx' }) + '</div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что не так?', cols: 4,
        items: [['<Card price="250" />', 'строка, а нужно {250}', 'error'], ['<Card price={250} />', '✓ число', 'boolean'], ['props.title = "Новое"', '✗ props только читаем', 'error'], ['<Card /> без обязательного title', '✗ TS: title missing', 'error'],
          ['<Card isHit />', '✓ isHit = true', 'boolean'], ['<Badge>Хит</Badge>', 'children = "Хит"', 'string'], ['className="card" из module.css', '✗ нужно styles.card', 'error'], ['onAdd={handleAdd()}', '✗ вызвали сразу', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'React #2. Компоненты и props — главная идея React. Покажите любой сайт (например, магазин) и найдите на нём повторяющиеся блоки: карточки, кнопки, отзывы. Каждый — компонент. План: 5 — разминка, 35 — теория с деревом, 30 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>React #1</em>', lead: 'Условный рендеринг.', minutes: 2,
        code: 'const isHit = true;\nreturn <h3>Раф {isHit && <span>Хит</span>}</h3>;', question: 'Что на странице?', choices: ['Раф', 'Раф Хит', 'Раф true', 'Ошибка'], correct: 1,
        explain: 'isHit — true, поэтому значок показан. А как сделать так, чтобы у каждой карточки был свой isHit? Передать через props!', notes: '' },
      { type: 'theory', tag: 'props', section: 'Props', title: 'Props — <em>параметры</em> компонента', lead: 'Как аргументы функции, только записываются как атрибуты.', minutes: 4,
        code: 'type ProductCardProps = {\n  title: string;\n  price: number;\n};\n\nfunction ProductCard({ title, price }: ProductCardProps) {\n  return (\n    <article>\n      <h3>{title}</h3>\n      <p>{price} сом</p>\n    </article>\n  );\n}\n\n<ProductCard title="Латте" price={250} />\n<ProductCard title="Раф" price={280} />',
        items: [['Тип props', 'Описываем, что компонент принимает. TS проверит каждый вызов.', 'props type'], ['Деструктуризация', '`({ title, price })` — урок JS #20.', 'destructuring'], ['Строка или {}', 'Строки — в кавычках, числа, булевы, объекты — в фигурных.', 'attribute values']],
        notes: 'Аналогия: компонент — шаблон визитки, props — данные конкретного человека.' },
      { type: 'ctree', tag: 'дерево', section: 'Props', title: 'Дерево <em>компонентов</em>', lead: 'Данные текут сверху вниз — от родителя к детям.', minutes: 5, notes: 'Пройдите все узлы. Главное: props идут ТОЛЬКО сверху вниз. Ребёнок не может изменить props — только попросить родителя через функцию.' },
      { type: 'theory', tag: 'по умолчанию', section: 'Props', title: 'Необязательные и <em>по умолчанию</em>', lead: 'Не всё нужно передавать каждый раз.', minutes: 3,
        code: 'type ProductCardProps = {\n  title: string;\n  price: number;\n  isHit?: boolean;       // необязательный\n  currency?: string;\n};\n\nfunction ProductCard({\n  title, price, isHit = false, currency = "сом",\n}: ProductCardProps) {\n  return <p>{title} — {price} {currency} {isHit && "🔥"}</p>;\n}\n\n<ProductCard title="Латте" price={250} />\n<ProductCard title="Раф" price={280} isHit />',
        items: [['?', 'Можно не передавать — как в TS #2.', 'optional prop'], ['= значение', 'Значение по умолчанию прямо в деструктуризации.', 'default value'], ['isHit', 'Атрибут без значения = `true`.', 'boolean shorthand']],
        notes: 'Обязательные props TS не даст забыть — ошибка прямо в App.tsx.' },
      { type: 'theory', tag: 'children', section: 'children', title: 'children — <em>содержимое</em>', lead: 'Всё, что между открывающим и закрывающим тегом.', minutes: 3,
        code: 'type SectionProps = {\n  title: string;\n  children: React.ReactNode;\n};\n\nfunction Section({ title, children }: SectionProps) {\n  return (\n    <section>\n      <h2>{title}</h2>\n      {children}\n    </section>\n  );\n}\n\n<Section title="Кофе">\n  <ProductCard title="Латте" price={250} />\n  <ProductCard title="Раф" price={280} />\n</Section>',
        items: [['Обёртка', 'Компонент задаёт рамку, а содержимое передают снаружи.', 'composition — композиция'], ['React.ReactNode', 'Тип «что угодно, что можно нарисовать»: текст, элементы, массивы.', 'ReactNode'], ['Где нужно', 'Карточки, модальные окна, кнопки, макет страницы.', 'layout — макет']],
        notes: 'Это тот же приём, что в HTML: <ul> содержит <li>. Только теперь обёртку пишем сами.' },
      { type: 'theory', tag: 'колбэк', section: 'Колбэки', title: 'Ребёнок <em>сообщает</em> родителю', lead: 'Props идут вниз. Чтобы «наверх» — передаём функцию.', minutes: 3,
        code: 'type ProductCardProps = {\n  title: string;\n  onAdd: (title: string) => void;   // TS #4\n};\n\nfunction ProductCard({ title, onAdd }: ProductCardProps) {\n  return <button onClick={() => onAdd(title)}>В корзину</button>;\n}\n\nfunction App() {\n  const handleAdd = (title: string) => console.log("В корзину:", title);\n  return <ProductCard title="Латте" onAdd={handleAdd} />;\n}',
        items: [['Функция в props', 'Родитель даёт функцию, ребёнок вызывает её при клике.', 'callback prop'], ['onClick', 'Обработчик клика в JSX — camelCase, передаём ФУНКЦИЮ.', 'event handler'], ['() => onAdd(title)', 'Стрелка, чтобы вызвать с аргументом только при клике.', 'arrow wrapper']],
        notes: 'onClick={onAdd(title)} — частая ошибка: функция вызовется сразу при отрисовке.' },
      { type: 'theory', tag: 'CSS Modules', section: 'Стили', title: 'CSS Modules — <em>стили без конфликтов</em>', lead: 'У каждого компонента — свой CSS-файл, имена классов не пересекаются.', minutes: 3,
        code: '/* ProductCard.module.css */\n.card { border-radius: 16px; padding: 16px; }\n.price { font-weight: 800; }\n\n// ProductCard.tsx\nimport styles from "./ProductCard.module.css";\n\n<article className={styles.card}>\n  <p className={styles.price}>{price} сом</p>\n</article>\n\n// в браузере: class="_card_1x8k2"',
        items: [['.module.css', 'Файл с таким окончанием Vite превращает в объект классов.', 'CSS Modules'], ['styles.card', 'Уникальное имя класса — у Header и Card может быть свой .title.', 'scoped styles — изолированные стили'], ['Рядом с компонентом', 'Card.tsx + Card.module.css — в одной папке.', 'colocation']],
        notes: 'Покажите в DevTools: класс превратился в _card_xxxx. Это и есть изоляция.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: price="250" — строка; onAdd={fn()} — вызов сразу.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Типичные ошибки с props.', minutes: 4, notes: 'Большинство из них TS подчеркнёт — учите читать.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>карточки меню</em>', lead: 'Header, ProductCard, Badge и Section — на props.', minutes: 30, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>команда проекта</em>', lead: 'Карточки участников с ролями и значком лидера.', minutes: 15, notes: 'Спрашивайте: «какие props у этого компонента? какие необязательные?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: карточки товаров — Product в props, Price, Rating, Badge, CSS Modules.' },
    ],

    bugs: [
      { title: 'Число строкой', problem: 'Хотели передать цену 250, а TS пишет: string нельзя положить в number.', ask: 'Как передать в prop число, а не строку?', bad: '<ProductCard title="Латте" price="250" />\n// TS2322: string → number', good: '<ProductCard title="Латте" price={250} />', why: 'В кавычках — строка. Число, boolean, объект — в фигурных скобках.' },
      { title: 'Забыли проп', problem: 'Хотели карточку латте, а TS пишет: «Property \'price\' is missing».', ask: 'Чего не хватает при использовании компонента?', bad: '<ProductCard title="Латте" />\n// Property \'price\' is missing', good: '<ProductCard title="Латте" price={250} />\n// или price?: number в типе', why: 'Обязательный prop нужно передать. Если не всегда — сделайте его необязательным.' },
      { title: 'Меняем props', problem: 'Хотели показать двойную цену, а меняем сам prop.', ask: 'Можно ли менять props внутри компонента?', bad: 'function Card({ price }: Props) {\n  price = price * 2;\n  …\n}', good: 'function Card({ price }: Props) {\n  const doubled = price * 2;\n  …\n}', why: 'Props только для чтения — ими управляет родитель. Считаем в новую переменную.' },
      { title: 'Вызов вместо функции', problem: 'Хотели добавлять товар по клику, а функция срабатывает сразу при отрисовке.', ask: 'Что передали в onClick?', bad: '<button onClick={onAdd(title)}>\n// вызовется при отрисовке!', good: '<button onClick={() => onAdd(title)}>', why: 'onClick ждёт функцию. `onAdd(title)` — уже результат вызова.' },
      { title: 'Обычный класс из модуля', problem: 'Подключили CSS Module, а стили карточки не применились.', ask: 'Откуда берут имена классов в CSS Modules?', bad: 'import styles from "./Card.module.css";\n<article className="card">', good: '<article className={styles.card}>', why: 'В CSS Modules имена переименовываются. Берём их из объекта styles.' },
      { title: 'children без типа', problem: 'Хотели компонент-обёртку, а TS пишет: «children implicitly has an any type».', ask: 'Какой тип у содержимого компонента?', bad: 'function Box({ children }) { … }\n// implicitly has an any type', good: 'function Box({ children }: { children: React.ReactNode }) { … }', why: 'Тип props обязателен в strict-режиме. Для содержимого — React.ReactNode.' },
    ],

    practice: {
      joint: {
        title: 'Карточки меню', files: 'src/App.tsx · src/components/',
        tasks: [
          ['Шапка', 'Header({ title })', 'НОВОЕ: props'],
          ['Карточка', 'ProductCard', 'НОВОЕ: тип props'],
          ['Хит', 'isHit = false', 'по умолчанию'],
          ['Значок', 'Badge + children', 'НОВОЕ: children'],
          ['Стили', 'CSS Modules', 'НОВОЕ'],
          ['Раздел', 'Section', 'обёртка'],
          ['Выбор', 'onSelect', 'НОВОЕ: колбэк'],
          ['Подвал', 'year = 2026', 'по умолчанию'],
        ],
      },
      solo: {
        title: 'Команда проекта', files: 'src/App.tsx',
        tasks: [
          ['Заголовок', 'Title({ text })', 'props'],
          ['Участник', 'Member', 'тип props'],
          ['Лидер', 'isLead?', 'необязательный'],
          ['Роль', 'Tag + children', 'children'],
          ['Цвет', 'color = "#61dafb"', 'по умолчанию'],
          ['Группа', 'Group', 'обёртка'],
          ['Написать', 'onContact', 'колбэк'],
          ['Количество', 'count', 'вычисление'],
        ],
      },
    },

    glossary: [
      ['Свойства компонента', 'props', '«пропсы»', '<Card title="…" />'],
      ['Родитель', 'parent component', '«родитель»', 'App'],
      ['Дочерний компонент', 'child component', '«дочерний»', 'ProductCard'],
      ['Содержимое', 'children', '«чилдрен»', '<Badge>Хит</Badge>'],
      ['Тип для отрисовки', 'React.ReactNode', '«реакт нод»', 'children: React.ReactNode'],
      ['Значение по умолчанию', 'default prop', '«дефолт»', 'isHit = false'],
      ['Функция в props', 'callback prop', '«колбэк»', 'onAdd={handleAdd}'],
      ['Обработчик события', 'event handler', '«хэндлер»', 'onClick={…}'],
      ['CSS-модули', 'CSS Modules', '«цэ-эс-эс модули»', 'styles.card'],
      ['Композиция', 'composition', '«композиция»', '<Section>…</Section>'],
      ['Односторонний поток', 'one-way data flow', '«сверху вниз»', 'parent → child'],
      ['Переиспользование', 'reusability', '«переиспользовать»', 'одна карточка — 100 товаров'],
      ['Дерево компонентов', 'component tree', '«дерево»', 'App → Card → Badge'],
      ['Изолированные стили', 'scoped styles', '«скоуп»', '_card_x7f'],
    ],

    summary: [
      ['Props', 'параметры', ['`<Card title="Латте" price={250} />`.', 'Принимаем: `({ title, price }: Props)`.', 'Строки — в кавычках, остальное — в `{}`.']],
      ['Тип props', 'type Props', ['`type Props = { title: string; price: number }`.', 'TS проверяет каждое использование.', 'Забыли обязательный — ошибка.']],
      ['По умолчанию', 'defaults', ['`isHit?: boolean` в типе.', '`isHit = false` в деструктуризации.', '`<Card isHit />` = `isHit={true}`.']],
      ['children', 'содержимое', ['`children: React.ReactNode`.', 'Всё между тегами.', 'Обёртки: секции, карточки, модалки.']],
      ['Колбэк', 'callback', ['`onAdd: (title: string) => void`.', '`onClick={() => onAdd(title)}`.', 'Ребёнок сообщает родителю.']],
      ['CSS Modules', 'styles', ['`Card.module.css` рядом с компонентом.', '`import styles from "./Card.module.css"`.', '`className={styles.card}`.']],
    ],
    exceptions: [
      '`price="250"` — строка. Число: `price={250}`.',
      'Props нельзя менять внутри компонента.',
      '`onClick={fn()}` вызовет функцию сразу — нужно `() => fn()`.',
      'Данные идут только сверху вниз.',
      'children нужно явно описать в типе props.',
      'Из CSS-модуля классы берём как `styles.имя`.',
      'Имя компонента и файла — с большой буквы.',
      'Атрибут без значения — это `true`.',
      'Каждый файл-компонент — `export default` или именованный export.',
      'Необязательный prop без значения по умолчанию — `undefined`.',
    ],
  };
})();
