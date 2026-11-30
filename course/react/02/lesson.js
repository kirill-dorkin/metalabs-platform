/* React #2. Компоненты, props и CSS Modules
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (рисунок «ценники»), у каждой темы вопрос до объяснения и действие после.
   «Дерево компонентов» (свой вид ctree) оставлено финалом объяснения. Задания практики и домашнее задание прежние. */
(() => {
  const NODES = [
    { id: 'app', name: 'App', depth: 0, props: [], data: 'products, onAdd', code: 'export default function App() {\n  const handleAdd = (title: string) =>\n    console.log("В корзину:", title);\n\n  return (\n    <main>\n      <Header title="Кофейня «Утро»" />\n      <ProductCard title="Латте" price={250} onAdd={handleAdd} />\n      <ProductCard title="Раф" price={280} isHit onAdd={handleAdd} />\n    </main>\n  );\n}', say: 'App — родитель. Он знает данные и решает, что передать каждому дочернему компоненту.' },
    { id: 'header', name: 'Header', depth: 1, props: [['title', '"Кофейня «Утро»"']], code: 'type HeaderProps = { title: string };\n\nfunction Header({ title }: HeaderProps) {\n  return (\n    <header>\n      <h1>{title}</h1>\n    </header>\n  );\n}', say: 'Header получил одну строку. Он не знает, откуда она, — просто показывает.' },
    { id: 'card1', name: 'ProductCard', depth: 1, props: [['title', '"Латте"'], ['price', '250'], ['onAdd', 'функция']], code: 'type ProductCardProps = {\n  title: string;\n  price: number;\n  isHit?: boolean;\n  onAdd: (title: string) => void;\n};\n\nfunction ProductCard({ title, price, isHit = false, onAdd }: ProductCardProps) {\n  return (\n    <article className={styles.card}>\n      <h3>{title}</h3>\n      {isHit && <Badge>Хит</Badge>}\n      <p>{price} сом</p>\n      <button onClick={() => onAdd(title)}>В корзину</button>\n    </article>\n  );\n}', say: 'Один компонент — разные данные. isHit не передали — сработало значение по умолчанию false.' },
    { id: 'card2', name: 'ProductCard', depth: 1, props: [['title', '"Раф"'], ['price', '280'], ['isHit', 'true'], ['onAdd', 'функция']], code: '<ProductCard\n  title="Раф"\n  price={280}\n  isHit           // то же, что isHit={true}\n  onAdd={handleAdd}\n/>', say: 'Тот же ProductCard, но с isHit — и значок «Хит» появился. Числа и булевы — в {}, строки — в кавычках.' },
    { id: 'badge', name: 'Badge', depth: 2, props: [['children', '"Хит"']], code: 'type BadgeProps = { children: React.ReactNode };\n\nfunction Badge({ children }: BadgeProps) {\n  return <span className={styles.badge}>{children}</span>;\n}\n\n// использование:\n<Badge>Хит</Badge>', say: 'children — всё, что между открывающим и закрывающим тегом. Так делают обёртки: карточки, модалки, кнопки.' },
  ];

  window.LESSON = {
    track: 'react', n: 2, title: 'Компоненты, props и CSS Modules', standard: 2,
    methods: ['props', 'children', 'ReactNode'],
    materials: {
      joint: { title: 'Практика: карточки меню', files: ['src/App.tsx', 'src/main.tsx', 'src/index.css', 'package.json'] },
      solo: { title: 'Дополнительно: команда проекта', files: ['src/App.tsx', 'src/main.tsx', 'package.json'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Передать данные в компонент через props', 'props', '`<Card title="Латте" price={250} />`: компонент получает данные'],
        ['Сделать prop необязательным со значением по умолчанию', 'defaults', '`isHit?: boolean` в типе и `isHit = false` в параметрах'],
        ['Передать содержимое между тегами через children', 'children', 'Всё между тегами компонента приходит в `children`'],
        ['Сообщить родителю о клике через функцию в props', 'callback', 'Родитель даёт функцию `onAdd`, ребёнок вызывает её при клике'],
        ['Подключить стили компонента через CSS Modules', 'css', '`styles.card` из `Card.module.css`: класс не путается с чужими'],
      ],
    },
    end: {
      next: 'React #3: useState, данные, которые меняются: счётчик, корзина, переключатели.',
    },

    // «Без кода» (шаблон движка scene): бланк ценника один, ценники с разными данными; компонент так же
    scene: { main: { steps: [{ art: 'tags', label: 'Бланк ценника', items: [['', '']], say: 'В кофейне один бланк ценника: место для названия и место для цены. Его не рисуют заново для каждого напитка.' }, { art: 'tags', label: 'Ценники', items: [['Латте', '250'], ['Раф', '280'], ['Чай', '120']], say: 'В бланк вписывают данные: латте за 250, раф за 280. Бланк один, ценники разные.' }, { art: 'editor', label: 'React', ok: true, lines: ['<Card title="Латте" />', '<Card title="Раф" />'], bad: [2, 6, 17], tip: 'данные: props', say: 'Компонент как бланк: написан один раз. Данные для каждой карточки передают атрибутами, это props.' }], sum: 'Компонент пишут один раз, данные приходят в него через props.', term: 'props — данные компонента' } },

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

    slides: [
      { self: 'Тема урока: компоненты и props. Передаём данные в компонент, делаем их необязательными, вкладываем содержимое, сообщаем родителю о клике и подключаем стили компонента.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Связь с React #1: там App был один и данные жили внутри. Сегодня компоненты получают данные снаружи.' },
      { self: 'Разминка по уроку React #1: условие && внутри JSX. isHit равно true, значит значок «Хит» появится.\n\nСегодня такой значок станет отдельным компонентом, а isHit придёт в него снаружи.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>условие в JSX</em>',
        lead: 'Урок React #1: && внутри фигурных скобок.', minutes: 2, code: 'const isHit = true;\nreturn <h3>Раф {isHit && <span>Хит</span>}</h3>;',
        question: 'Что на странице?', choices: ['Раф', 'Раф Хит', 'Раф true', 'Ошибка'], correct: 1,
        explain: 'isHit равно true, поэтому && показывает span. Сегодня isHit придёт в компонент снаружи, через props.', notes: 'Голосование.' },
      { self: 'Разминка по уроку JS #20: деструктуризация достаёт поля объекта в переменные с теми же именами.\n\nСегодня так компонент будет доставать свои данные: `({ title, price })`.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>деструктуризацию</em>',
        lead: 'Урок JS #20: поля объекта в переменные.', minutes: 2,
        code: 'const product = { title: "Латте", price: 250 };\nconst { title, price } = product;\nconsole.log(price);', question: 'Что выведется?',
        choices: ['250', '{ title, price }', 'undefined', 'Латте'], correct: 0,
        explain: 'В скобках имена полей: price получила значение product.price. Компонент так же достаёт свои props.', notes: 'Голосование.' },
      { self: 'Компонент похож на бланк ценника: его рисуют один раз, а название и цену вписывают для каждого напитка.\n\nДанные, которые передают в компонент, называют props.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Props: <em>один бланк, разные данные</em>',
        lead: 'Один бланк ценника, много ценников.', minutes: 2, notes: 'Без кода. Спросите: «сколько бланков нужно для ста напитков?» Один.' },
      { self: 'Props это данные, которые компонент получает снаружи, как параметры функции. Тип props описывают через type, как объект в TS #2.\n\nКомпонент достаёт их деструктуризацией: `({ title, price })`.\n\nПри использовании props пишут атрибутами: строку в кавычках, число и всё остальное в фигурных скобках.',
        id: 'props', focus: [[1, 4], [6, 8], [10, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'Props', title: 'Props: <em>данные компонента</em>',
        lead: 'Один компонент, разные данные.', minutes: 3, file: 'ProductCard.tsx',
        code: 'type ProductCardProps = {\n  title: string;\n  price: number;\n};\n\nfunction ProductCard({ title, price }: ProductCardProps) {\n  return <h3>{title}: {price} сом</h3>;\n}\n\n<ProductCard title="Латте" price={250} />\n<ProductCard title="Раф" price={280} />',
        items: [['Тип props', 'Что компонент принимает. TypeScript проверит каждый вызов.', 'props type — тип props'], ['Деструктуризация', '`({ title, price })`: поля props в переменные, как в JS #20.', 'destructuring — деструктуризация'], ['Строка или {}', 'Строку пишут в кавычках, число и остальное в фигурных скобках.', 'attribute — атрибут']],
        notes: 'Props только читают: менять их внутри компонента нельзя, ими управляет родитель.' },
      { self: 'Попробуйте сами: карточка рафа за 280 сом. Как передать название и цену?', type: 'try', tag: 'пропуски', section: 'Props',
        title: 'Передайте <em>props</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// карточка товара:\n//   название: Раф (текст)\n//   цена: 280 (число)\n// тип ProductCardProps:\n//   title: string\n//   price: number']],
        file: 'App.tsx', task: 'Что вписать вместо каждого ___?', how: '<ProductCard title=___ price=___ />', answer: '<ProductCard title="Раф" price={280} />',
        lines: [['title="Раф"', 'строка: в кавычках.'], ['price={280}', 'число: в фигурных скобках. В кавычках была бы строка "280".']],
        notes: 'Доп. вопрос: «а price="280"?» TypeScript подчеркнёт: строку нельзя туда, где ждут число.' },
      { self: 'Проверьте себя до объяснения: в типе ProductCard есть обязательный price, а его не передали. Что скажет TypeScript?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'По умолчанию', title: 'Забыли <em>prop</em>', lead: 'price в типе есть, а при вызове нет.', minutes: 2,
        code: 'type ProductCardProps = { title: string; price: number };\n\n<ProductCard title="Латте" />', question: 'Что скажет TypeScript?',
        choices: ['Ошибка: обязательный price не передан', 'Ничего, price будет 0', 'Ничего, price будет undefined', 'Ошибка только в браузере'], correct: 0,
        explain: 'Обязательный prop нужно передать: TypeScript проверяет каждый вызов. Если prop нужен не всегда, его делают необязательным.',
        notes: 'Голосование до объяснения.' },
      { self: 'Знак `?` в типе делает prop необязательным, как в TS #2.\n\nЗначение по умолчанию пишут прямо в деструктуризации: `isHit = false`. Не передали prop, и он равен этому значению.\n\nАтрибут без значения означает true: `<ProductCard isHit />` то же, что `isHit={true}`.',
        id: 'defaults', focus: [[4, 4], [7, 9], [14, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'По умолчанию',
        title: 'Необязательные и <em>по умолчанию</em>', lead: 'Можно не передавать, есть значение по умолчанию.', minutes: 2, file: 'ProductCard.tsx',
        code: 'type ProductCardProps = {\n  title: string;\n  price: number;\n  isHit?: boolean;\n};\n\nfunction ProductCard({\n  title, price, isHit = false,\n}: ProductCardProps) {\n  return <p>{title}: {price} сом {isHit && "Хит"}</p>;\n}\n\n<ProductCard title="Латте" price={250} />\n<ProductCard title="Раф" price={280} isHit />',
        items: [['?', 'Prop можно не передавать, как необязательное поле в TS #2.', 'optional prop — необязательный prop'], ['= значение', 'Значение по умолчанию прямо в деструктуризации.', 'default value — значение по умолчанию'], ['isHit без значения', 'Атрибут без значения равен `true`.', 'boolean shorthand — краткая запись']],
        notes: 'Покажите: у латте isHit не передали, значок не появился.' },
      { self: 'Проверьте себя: isHit передали атрибутом без значения. Чему он равен внутри компонента?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'По умолчанию', title: 'Чему <em>равен</em> isHit?', lead: 'Атрибут без значения.', minutes: 2,
        code: '<ProductCard title="Раф" price={280} isHit />', question: 'Чему равен isHit внутри ProductCard?',
        choices: ['true', 'undefined', '"isHit"', 'false'], correct: 0,
        explain: 'Атрибут без значения означает true. Если isHit не написать совсем, сработает значение по умолчанию false.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: внутрь компонента Section положили абзац. Где он окажется?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'children', title: 'Что <em>между тегами</em>?', lead: 'Компонент с содержимым внутри.', minutes: 2,
        code: '<Section title="Кофе">\n  <p>Латте 250 сом</p>\n</Section>', question: 'Куда попадёт <p>Латте 250 сом</p>?',
        choices: ['В props компонента Section, он сам решит, где показать', 'Никуда: React его выбросит', 'Ошибка: у компонента нет содержимого', 'Перед компонентом Section'],
        correct: 0, explain: 'Всё между тегами компонента приходит в специальный prop children. Компонент показывает его там, где напишет {children}.',
        notes: 'Голосование до объяснения.' },
      { self: 'Всё, что написано между открывающим и закрывающим тегом компонента, приходит в prop `children`.\n\nКомпонент-обёртка задаёт рамку (заголовок, отступы), а содержимое передают снаружи.\n\nТип содержимого `React.ReactNode`: текст, элементы, другие компоненты.',
        id: 'children', focus: [[3, 10], [1, 1], [12, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'children', title: 'children: <em>содержимое</em>',
        lead: 'Всё между тегами компонента.', minutes: 3, file: 'Section.tsx',
        code: 'type Props = { title: string; children: React.ReactNode };\n\nfunction Section({ title, children }: Props) {\n  return (\n    <section>\n      <h2>{title}</h2>\n      {children}\n    </section>\n  );\n}\n\n<Section title="Кофе">\n  <ProductCard title="Латте" price={250} />\n</Section>',
        items: [['Обёртка', 'Компонент задаёт рамку, а содержимое передают снаружи.', 'composition — композиция'], ['React.ReactNode', 'Тип «всё, что можно нарисовать»: текст, элементы, компоненты.', 'ReactNode — содержимое'], ['Между тегами', 'Карточки внутри Section придут в его children.', 'children — содержимое']],
        notes: 'Где это нужно: карточки, окна, кнопки, макет страницы.' },
      { self: 'Попробуйте сами: значок Badge показывает то, что положили между его тегами.', type: 'try', tag: 'пропуски', section: 'children',
        title: 'Сделайте <em>значок</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// значок Badge:\n//   показывает содержимое между тегами\n//   <Badge>Хит</Badge> → «Хит»\n//   <Badge>-10%</Badge> → «-10%»']],
        file: 'Badge.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'type BadgeProps = { children: ___ };\n\nfunction Badge({ children }: BadgeProps) {\n  return <span className="badge">{___}</span>;\n}',
        answer: 'type BadgeProps = { children: React.ReactNode };\n\nfunction Badge({ children }: BadgeProps) {\n  return <span className="badge">{children}</span>;\n}',
        lines: [['React.ReactNode', 'тип содержимого: всё, что можно нарисовать.'], ['{children}', 'место, где появится содержимое.']],
        notes: 'Доп. вопрос: «а можно <Badge><b>Хит</b></Badge>?» Да: ReactNode это и элементы.' },
      { self: 'Проверьте себя до объяснения: в onClick написали вызов alert в фигурных скобках. Когда появится сообщение?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Колбэк', title: 'Когда <em>сработает</em>?', lead: 'onClick и вызов функции.', minutes: 2,
        code: '<button onClick={alert("В корзину")}>\n  Купить\n</button>', question: 'Когда появится сообщение?',
        choices: ['Сразу при отрисовке, без клика', 'При клике', 'Никогда', 'Ошибка TypeScript'], correct: 0,
        explain: 'В фигурных скобках вызов: alert выполнился, пока React рисовал кнопку. onClick ждёт функцию: `onClick={() => alert("В корзину")}`.',
        notes: 'Голосование до объяснения.' },
      { self: 'Данные идут сверху вниз: от родителя к детям. А как ребёнку сообщить родителю, что нажали кнопку?\n\nРодитель передаёт функцию в props, ребёнок вызывает её при клике. Тип функции в props пишут, как в TS #4.\n\nВ onClick передают функцию, а не её вызов: `() => onAdd(title)`.',
        id: 'callback', focus: [[1, 4], [6, 8], [10, 13]], type: 'theory', tag: 'тема 4 из 5', section: 'Колбэк', title: 'Ребёнок <em>сообщает</em> родителю',
        lead: 'Функция в props.', minutes: 3, file: 'App.tsx',
        code: 'type ProductCardProps = {\n  title: string;\n  onAdd: (title: string) => void;\n};\n\nfunction ProductCard({ title, onAdd }: ProductCardProps) {\n  return <button onClick={() => onAdd(title)}>+</button>;\n}\n\nfunction App() {\n  const handleAdd = (title: string) => alert(title);\n  return <ProductCard title="Латте" onAdd={handleAdd} />;\n}',
        items: [['Тип функции', '`onAdd: (title: string) => void`, как колбэки в TS #4.', 'callback prop — функция в props'], ['onClick', 'Обработчик клика. Передают функцию, а не её вызов.', 'event handler — обработчик'], ['Родитель решает', 'App передал handleAdd: что делать при клике, решает он.', 'lifting — подъём события']],
        notes: 'Связь с JS #16: addEventListener("click", fn). В React то же, только атрибутом onClick.' },
      { self: 'Попробуйте сами: кнопка карточки сообщает родителю название товара.', type: 'try', tag: 'пропуски', section: 'Колбэк',
        title: 'Передайте <em>функцию</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// кнопка «+» на карточке:\n//   onAdd получает название товара\n//   и ничего не возвращает\n//   вызывается только при клике']],
        file: 'ProductCard.tsx', task: 'Что вписать вместо каждого ___?',
        how: 'type Props = {\n  title: string;\n  onAdd: (title: string) => ___;\n};\n\nfunction ProductCard({ title, onAdd }: Props) {\n  return <button onClick={___}>+</button>;\n}',
        answer: 'type Props = {\n  title: string;\n  onAdd: (title: string) => void;\n};\n\nfunction ProductCard({ title, onAdd }: Props) {\n  return <button onClick={() => onAdd(title)}>+</button>;\n}',
        lines: [['=> void', 'функция ничего не возвращает.'], ['() => onAdd(title)', 'стрелка: вызов случится только при клике.']],
        notes: 'Доп. вопрос: «а onClick={onAdd(title)}?» Вызовется сразу при отрисовке.' },
      { self: 'Проверьте себя до объяснения: в двух CSS-файлах есть класс .title с разным цветом. Какого цвета будут заголовки?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'CSS Modules', title: 'Два <em>.title</em>', lead: 'Шапка и карточка, у каждой свой CSS-файл.', minutes: 2,
        code: '/* Header.css */\n.title { color: white; }\n\n/* Card.css */\n.title { color: black; }', question: 'Какого цвета будут заголовки?', lang: 'css',
        choices: ['Оба одного цвета: правила перепутаются', 'Каждый своего', 'Ошибка сборки', 'Без цвета'], correct: 0,
        explain: 'Обычный CSS общий на всю страницу: последнее правило .title победит. CSS Modules дают каждому файлу свои имена классов.',
        notes: 'Голосование до объяснения.' },
      { self: 'Файл с окончанием `.module.css` Vite превращает в объект: имя класса становится его полем, `styles.card`.\n\nВ браузер уходит уникальное имя, например `_card_1x8k2`: у шапки и карточки может быть свой `.title`, и они не перепутаются.\n\nФайл стилей кладут рядом с компонентом: `Card.tsx` и `Card.module.css`.',
        id: 'css', focus: [[1, 3], [5, 10], [12, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'CSS Modules', title: 'CSS Modules: <em>свои стили</em>',
        lead: 'Классы компонента не путаются с чужими.', minutes: 2, file: 'стили и компонент',
        code: '/* ProductCard.module.css */\n.card { border-radius: 16px; padding: 16px; }\n.price { font-weight: 800; }\n\n// ProductCard.tsx\nimport styles from "./ProductCard.module.css";\n\n<article className={styles.card}>\n  <p className={styles.price}>{price} сом</p>\n</article>\n\n// в браузере: class="_card_1x8k2"',
        items: [['.module.css', 'Файл с таким окончанием Vite превращает в объект классов.', 'CSS Modules — модули стилей'], ['styles.card', 'Имя класса берут из объекта styles, а не пишут строкой.', 'scoped styles — свои стили'], ['Уникальное имя', 'В браузере класс переименован: `.title` шапки и карточки разные.', 'hash — уникальная приписка']],
        notes: 'Связь с JS #21: import. Здесь импортируем не код, а объект классов.' },
      { self: 'Проверьте себя: стили подключили через CSS Modules. Как написать класс .card у элемента?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'CSS Modules', title: 'Как подключить <em>класс</em>?', lead: 'import styles from "./Card.module.css"', minutes: 2,
        code: 'import styles from "./Card.module.css";\n\n<article ___>', question: 'Что вписать вместо ___?',
        choices: ['className={styles.card}', 'className="card"', 'class={styles.card}', 'style={styles.card}'], correct: 0,
        explain: 'Имя класса берут из объекта styles. Строка "card" не сработает: в браузере класс переименован.', notes: 'Голосование.' },
      { self: 'Весь урок на одной схеме: App передаёт данные в шапку и карточки, карточка вкладывает значок через children, а кнопка сообщает App о клике.\n\nНажимайте на компоненты: внизу props, которые он получил, справа его код.',
        type: 'ctree', tag: 'дерево', section: 'Всё вместе', title: 'Дерево <em>компонентов</em>', lead: 'Данные идут сверху вниз, от родителя к детям.',
        minutes: 2, notes: 'Пройдите узлы сверху вниз. Главное: props идут вниз, о клике ребёнок сообщает вверх через функцию.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ошибку TypeScript, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «что ждёт компонент? что мы передали?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>карточки меню</em>',
        lead: 'Компоненты с props, children и CSS Modules.', minutes: 30, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: команда проекта. Карточки участников с props, необязательными полями и стилями.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>команда проекта</em>',
        lead: 'Карточки участников с props.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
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
