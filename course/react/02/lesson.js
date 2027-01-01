/* React #2. Компоненты, props и CSS Modules
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (рисунок «ценники»), у каждой темы вопрос до объяснения и действие после.
   «Дерево компонентов» (свой вид ctree) оставлено финалом объяснения. Задания практики и домашнее задание прежние.
   23.12: темы строятся от React #1 (раньше данные внутри компонента, теперь снаружи), у всех пяти тем по 3 минуты,
   «без кода» с ценой в коде, имена классов CSS Modules сверены со сборкой Vite, дерево: значок под своей карточкой.
   01.01.2027: вместо «Печатаем код» проект урока «Лента друзей» (project/), домашнее задание короче, с подсказками у новых тем.
   Практика: колбэк стал шагом 6, раздел и подвал для тех, кто успел; дополнительное не повторяет практику. */
(() => {
  const NODES = [
    { id: 'app', name: 'App', depth: 0, props: [], data: 'products, onAdd', code: 'export default function App() {\n  const handleAdd = (title: string) =>\n    console.log("В корзину:", title);\n\n  return (\n    <main>\n      <Header title="Кофейня «Утро»" />\n      <ProductCard title="Латте" price={250} onAdd={handleAdd} />\n      <ProductCard title="Раф" price={280} isHit onAdd={handleAdd} />\n    </main>\n  );\n}', say: 'App это родитель: в нём написаны названия и цены, и он решает, что передать каждой карточке.' },
    { id: 'header', name: 'Header', depth: 1, props: [['title', '"Кофейня «Утро»"']], code: 'type HeaderProps = { title: string };\n\nfunction Header({ title }: HeaderProps) {\n  return (\n    <header>\n      <h1>{title}</h1>\n    </header>\n  );\n}', say: 'Header получил одну строку и только показывает её. Менять props внутри нельзя: ими управляет родитель.' },
    { id: 'card1', name: 'ProductCard', depth: 1, props: [['title', '"Латте"'], ['price', '250'], ['onAdd', 'функция']], code: 'type ProductCardProps = {\n  title: string;\n  price: number;\n  isHit?: boolean;\n  onAdd: (title: string) => void;\n};\n\nfunction ProductCard({ title, price, isHit = false, onAdd }: ProductCardProps) {\n  return (\n    <article className={styles.card}>\n      <h3>{title}</h3>\n      {isHit && <Badge>Хит</Badge>}\n      <p>{price} сом</p>\n      <button onClick={() => onAdd(title)}>В корзину</button>\n    </article>\n  );\n}', say: 'Один компонент, разные данные. isHit не передали, поэтому сработало значение по умолчанию false.' },
    { id: 'card2', name: 'ProductCard', depth: 1, props: [['title', '"Раф"'], ['price', '280'], ['isHit', 'true'], ['onAdd', 'функция']], code: '<ProductCard\n  title="Раф"\n  price={280}\n  isHit           // то же, что isHit={true}\n  onAdd={handleAdd}\n/>', say: 'Тот же ProductCard, но с isHit, и значок «Хит» появился. Строки пишут в кавычках, числа в {}.' },
    { id: 'badge', name: 'Badge', depth: 2, props: [['children', '"Хит"']], code: 'type BadgeProps = { children: React.ReactNode };\n\nfunction Badge({ children }: BadgeProps) {\n  return <span className={styles.badge}>{children}</span>;\n}\n\n// использование:\n<Badge>Хит</Badge>', say: 'children это всё между открывающим и закрывающим тегом. Так делают обёртки: карточки, окна, кнопки.' },
  ];

  window.LESSON = {
    track: 'react', n: 2, title: 'Компоненты, props и CSS Modules', standard: 2,
    methods: ['props', 'children', 'ReactNode'],
    materials: {
      joint: { title: 'Практика: карточки меню', files: ['src/App.tsx', 'src/main.tsx', 'src/index.css', 'package.json'] },
      solo: { title: 'Дополнительно: команда проекта', files: ['src/App.tsx', 'src/components/Group.tsx', 'src/components/Tag.tsx', 'src/index.css'] },
      homework: { title: 'Домашнее задание: карточки товаров', files: ['src/TASK.ts', 'src/App.tsx', 'src/components/ProductCard.tsx', 'src/components/Summary.tsx', 'src/products.ts'] },
    },
    platform: {
      homework: `«Карточки товаров»

Собираем витрину магазина из компонентов: карточка получает товар через props, внутри неё цена и рамка «Нет в наличии». У карточки свои стили (CSS Modules), а о клике «В корзину» она сообщает родителю через функцию.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала.
4. Задание по шагам в файле src/TASK.ts. Код пишите в src/App.tsx и в папке src/components/. В шагах с новой темой есть «Как» с пропусками ___, остальное пишете сами.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• шаг 1: три карточки, товар передаём через props;
• шаги 2 и 3: цена и старая цена, необязательный prop;
• шаг 4: рамка «Нет в наличии», children;
• шаг 5: стили карточки, CSS Modules;
• шаг 6: кнопка «В корзину» сообщает родителю о клике;
• шаг 7: сколько товаров в наличии, значение по умолчанию.
Бонус по желанию: рейтинг товара.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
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
    scene: { main: { steps: [{ art: 'tags', label: 'Бланк ценника', items: [['', '']], say: 'В кофейне один бланк ценника: место для названия и место для цены. Его не рисуют заново для каждого напитка.' }, { art: 'tags', label: 'Ценники', items: [['Латте', '250'], ['Раф', '280'], ['Чай', '120']], say: 'В бланк вписывают название и цену: латте за 250, раф за 280. Бланк один, ценники разные.' }, { art: 'editor', label: 'Компонент', ok: true, lines: ['<Card title="Латте"', '      price={250} />', '<Card title="Раф"', '      price={280} />'], bad: [3, 6, 17], tip: 'данные: props', say: 'Компонент Card как бланк: его пишут один раз. Название и цену каждой карточке передают атрибутами, это props.' }], sum: 'Компонент пишут один раз, данные приходят в него через props.', term: 'props — данные компонента' } },

    views: {
      // Дерево компонентов: кто кому что передаёт
      ctree(s, st, h) {
        const i = Math.max(0, Math.min(st.pick || 0, NODES.length - 1)), n = NODES[i];
        // выбранный узел цветом прямо в разметке: в светлой теме правило body.light .ct-node перебивало .ct-node.on, белый текст на светлом
        const node = (k) => { const x = NODES[k]; return '<button class="ct-node d' + x.depth + ' ' + (k === i ? 'on" style="background:#087ea4;border-color:#0b6e8a' : '') + '" data-action="conv" data-value="' + k + '"><b>&lt;' + h.esc(x.name) + ' /&gt;</b>' + (x.props.length ? '<span>' + x.props.map((p) => h.esc(p[0])).join(' · ') + '</span>' : '<span>корень</span>') + '</button>'; };
        // значок Badge стоит под своей карточкой (Раф, isHit), а не посередине ряда
        const col = (k, child) => '<div style="display:flex;flex-direction:column;align-items:center">' + node(k) + (child ? '<i style="display:block;width:3px;height:16px;background:#61dafb"></i>' + child : '') + '</div>';
        const tree = '<div class="ct-tree"><div class="ct-row">' + node(0) + '</div><div class="ct-lines"></div><div class="ct-row" style="align-items:flex-start">' + col(1) + col(2) + col(3, node(4)) + '</div></div>';
        const props = n.props.length ? n.props.map(([k, v]) => '<div class="ct-prop"><code>' + h.esc(k) + '</code><span>' + h.hlJS(v) + '</span></div>').join('') : '<div class="ct-prop"><code>нет</code><span>корень: данные написаны в нём самом</span></div>';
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
      { self: 'В React #1 компонент сам держал текст внутри и рисовал всегда одно и то же. Теперь данные приходят снаружи, как параметры функции.\n\nПри использовании их пишут атрибутами: строку в кавычках, число в фигурных скобках. React собирает атрибуты в один объект, это props.\n\nТип props описывают через type, как объект в TS #2. Компонент достаёт поля деструктуризацией: `({ title, price })`.',
        id: 'props', focus: [[10, 14], [1, 4], [6, 8]], type: 'theory', tag: 'тема 1 из 5', section: 'Props', title: 'Props: <em>данные компонента</em>',
        lead: 'Данные приходят снаружи.', minutes: 3, file: 'ProductCard.tsx',
        code: 'type ProductCardProps = {\n  title: string;\n  price: number;\n};\n\nfunction ProductCard({ title, price }: ProductCardProps) {\n  return <h3>{title}: {price} сом</h3>;\n}\n\n// в App: один компонент, две карточки\n<>\n  <ProductCard title="Латте" price={250} />\n  <ProductCard title="Раф" price={280} />\n</>',
        items: [['Атрибуты', 'Строка в кавычках, число в `{}`.', 'attribute — атрибут'], ['Тип props', 'Что ждёт карточка: TypeScript проверит вызов.', 'props type — тип props'], ['Деструктуризация', 'Атрибуты собраны в объект, `{ title, price }` достаёт поля.', 'destructuring — деструктуризация']],
        notes: 'Начните со строк 10–14: это знакомо по атрибутам HTML. Потом покажите, где данные оказываются. Спросите: «Сколько функций нужно для ста напитков?» Одна. Props только читают: менять их внутри компонента нельзя, ими управляет родитель (вопрос об этом есть в тесте).' },
      { self: 'Попробуйте сами: карточка рафа за 280 сом. Как передать название и цену?', type: 'try', tag: 'пропуски', section: 'Props',
        title: 'Передайте <em>props</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', 'type ProductCardProps = {\n  title: string;\n  price: number;\n};\n\n// нужна карточка: Раф за 280 сом']],
        file: 'App.tsx', task: 'Что вписать вместо каждого ___?', how: '<ProductCard title=___ price=___ />', answer: '<ProductCard title="Раф" price={280} />',
        lines: [['title="Раф"', 'строка: в кавычках.'], ['price={280}', 'число: в фигурных скобках. В кавычках была бы строка "280".']],
        notes: 'Доп. вопрос: «а price="280"?» TypeScript подчеркнёт: строку нельзя туда, где ждут число.' },
      { self: 'Проверьте себя до объяснения: в типе ProductCard есть обязательный price, а его не передали. Что скажет TypeScript?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'По умолчанию', title: 'Забыли <em>prop</em>', lead: 'price в типе есть, а при вызове нет.', minutes: 2,
        code: 'type ProductCardProps = { title: string; price: number };\n\n<ProductCard title="Латте" />', question: 'Что скажет TypeScript?',
        choices: ['Ошибка: обязательный price не передан', 'Ничего, price будет 0', 'Ничего, price будет undefined', 'Ошибка только в браузере'], correct: 0,
        explain: 'Обязательный prop нужно передать: TypeScript проверяет каждый вызов. Если prop нужен не всегда, его делают необязательным.',
        notes: 'Голосование до объяснения.' },
      { self: 'Значок «Хит» есть не у каждого товара. Чтобы не писать `isHit={false}` в каждой карточке, prop делают необязательным.\n\nЗнак `?` в типе: prop можно не передавать, как поле в TS #2. Значение по умолчанию пишут прямо в деструктуризации: `isHit = false`.\n\nАтрибут без значения означает true: `<ProductCard isHit />` то же, что `isHit={true}`.',
        id: 'defaults', focus: [[3, 3], [6, 6], [12, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'По умолчанию',
        title: 'Необязательные и <em>по умолчанию</em>', lead: 'Передают не всегда.', minutes: 3, file: 'ProductCard.tsx',
        code: 'type ProductCardProps = {\n  title: string;\n  isHit?: boolean;\n};\n\nfunction ProductCard({ title, isHit = false }: ProductCardProps) {\n  return <h3>{title} {isHit && "Хит"}</h3>;\n}\n\n<>\n  <ProductCard title="Латте" />\n  <ProductCard title="Раф" isHit />\n</>',
        items: [['?', 'Можно не передавать, как поле в TS #2.', 'optional — необязательный'], ['= значение', 'Не передали: равен значению после `=`.', 'default — значение по умолчанию'], ['Без значения', 'Атрибут без значения равен `true`.', 'shorthand — краткая запись']],
        notes: 'Покажите: у латте isHit не передали, значок не появился; у рафа написали isHit, значок есть.' },
      { self: 'Проверьте себя: три карточки, ProductCard тот же, что на слайде темы, с `isHit = false`. Сколько будет значков «Хит»?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'По умолчанию', title: 'Сколько <em>значков «Хит»</em>?', lead: 'ProductCard с прошлого слайда: по умолчанию isHit = false.', minutes: 2,
        code: '<ProductCard title="Латте" />\n<ProductCard title="Раф" isHit />\n<ProductCard title="Чай" isHit={false} />', question: 'Сколько значков «Хит» на странице?',
        choices: ['1', '2', '3', '0'], correct: 0,
        explain: 'Латте: isHit не передали, сработало значение по умолчанию false. Раф: атрибут без значения, это true. Чай: передали false. Значок один, у рафа.', notes: 'Голосование. Разберите по строке на карточку.' },
      { self: 'Проверьте себя до объяснения: внутрь компонента Section положили абзац. Где он окажется?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'children', title: 'Что <em>между тегами</em>?', lead: 'Компонент с содержимым внутри.', minutes: 2,
        code: '<Section title="Кофе">\n  <p>Латте 250 сом</p>\n</Section>', question: 'Куда попадёт <p>Латте 250 сом</p>?',
        choices: ['В props компонента Section, он сам решит, где показать', 'Никуда: React его выбросит', 'Ошибка: у компонента нет содержимого', 'Перед компонентом Section'],
        correct: 0, explain: 'Всё между тегами компонента приходит в специальный prop children. Компонент показывает его там, где напишет {children}.',
        notes: 'Голосование до объяснения.' },
      { self: 'В HTML вы клали теги внутрь `<section>`. Свой компонент умеет так же: всё, что написано между его открывающим и закрывающим тегом, приходит в prop `children`.\n\nКомпонент-обёртка задаёт рамку (заголовок, отступы), а содержимое передают снаружи.\n\nТип содержимого `React.ReactNode`: текст, элементы, другие компоненты.',
        id: 'children', focus: [[12, 14], [3, 10], [1, 1]], type: 'theory', tag: 'тема 3 из 5', section: 'children', title: 'children: <em>содержимое</em>',
        lead: 'Всё между тегами компонента.', minutes: 3, file: 'Section.tsx',
        code: 'type Props = { title: string; children: React.ReactNode };\n\nfunction Section({ title, children }: Props) {\n  return (\n    <section>\n      <h2>{title}</h2>\n      {children}\n    </section>\n  );\n}\n\n<Section title="Кофе">\n  <ProductCard title="Латте" price={250} />\n</Section>',
        items: [['Между тегами', 'Карточки внутри Section придут в его children.', 'children — содержимое'], ['Обёртка', 'Компонент задаёт рамку, а содержимое передают снаружи.', 'composition — композиция'], ['React.ReactNode', 'Тип «всё, что можно нарисовать»: текст, элементы, компоненты.', 'ReactNode — содержимое']],
        notes: 'Начните со строк 12–14: это похоже на теги внутри section в HTML. Потом покажите, где Section ставит {children}. Где это нужно: карточки, окна, кнопки, макет страницы.' },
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
        choices: ['Сразу при отрисовке, без клика', 'При клике', 'Никогда', 'При наведении мыши'], correct: 0,
        explain: 'В фигурных скобках вызов: alert выполнился, пока React рисовал кнопку. TypeScript это подчеркнёт, onClick ждёт функцию: `onClick={() => alert("В корзину")}`.',
        notes: 'Голосование до объяснения.' },
      { self: 'Данные идут сверху вниз: от родителя к детям. А как карточке сообщить родителю, что нажали «+»?\n\nРодитель передаёт функцию в props, карточка вызывает её при клике. Такую функцию называют колбэком (callback): её отдают, чтобы её вызвали потом. Тип пишут, как у колбэков в TS #4.\n\nКарточка не знает, что такое корзина: она только сообщает «нажали на Латте». Что делать дальше, решает App. В React #3 App будет класть товар в корзину.',
        id: 'callback', focus: [[1, 4], [6, 8], [10, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Колбэк', title: 'Ребёнок <em>сообщает</em> родителю',
        lead: 'Функция в props.', minutes: 3, file: 'App.tsx',
        code: 'type ProductCardProps = {\n  title: string;\n  onAdd: (title: string) => void;\n};\n\nfunction ProductCard({ title, onAdd }: ProductCardProps) {\n  return <button onClick={() => onAdd(title)}>+</button>;\n}\n\nfunction App() {\n  const handleAdd = (title: string) =>\n    console.log("В корзину:", title);\n  return <ProductCard title="Латте" onAdd={handleAdd} />;\n}',
        items: [['Тип функции', 'Получает строку, ничего не возвращает (`void`).', 'callback — функция в props'], ['onClick', 'Передают функцию: `() => onAdd(title)`.', 'event handler — обработчик'], ['Родитель', 'Что делать при клике, решает App.', 'one-way data flow — данные сверху вниз']],
        notes: 'Связь с JS #16: addEventListener("click", fn). В React то же, только атрибутом onClick. Проговорите по шагам: нажали «+» на латте, карточка вызвала onAdd("Латте"), в консоли «В корзину: Латте».' },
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
        explain: 'Обычный CSS общий на всю страницу: победит .title из файла, подключённого последним. Если это Card.css, оба заголовка станут чёрными. CSS Modules дают каждому файлу свои имена классов.',
        notes: 'Голосование до объяснения.' },
      { self: 'Файл с окончанием `.module.css` Vite превращает в объект: имя класса становится его полем, `styles.title`.\n\nВ браузер уходит уникальное имя, например у карточки `_title_8u8g7_2`, у шапки `_title_1txw1_1`. Два `.title` больше не спорят.\n\nФайл стилей кладут рядом с компонентом: `ProductCard.tsx` и `ProductCard.module.css`.',
        id: 'css', focus: [[1, 3], [5, 10], [12, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'CSS Modules', title: 'CSS Modules: <em>свои стили</em>',
        lead: 'Классы не путаются.', minutes: 3, file: 'стили и компонент',
        code: '/* ProductCard.module.css */\n.card { border-radius: 16px; padding: 16px; }\n.title { font-weight: 800; }\n\n// ProductCard.tsx\nimport styles from "./ProductCard.module.css";\n\n<article className={styles.card}>\n  <h3 className={styles.title}>{title}</h3>\n</article>\n\n// в браузере: <h3 class="_title_8u8g7_2">',
        items: [['.module.css', 'Vite делает из файла объект классов.', 'CSS Modules — модули стилей'], ['styles.title', 'Класс берут из объекта styles.', 'scoped styles — свои стили'], ['Уникальное имя', 'У шапки свой: `_title_1txw1_1`.', 'hash — уникальная приписка']],
        notes: 'Связь с JS #21: import. Здесь импортируем объект с именами классов. Имена в примере настоящие: так их назвала сборка Vite (приписка зависит от файла, у вас будет своя).' },
      { self: 'Проверьте себя: стили подключили через CSS Modules. Как написать класс .card у элемента?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'CSS Modules', title: 'Как подключить <em>класс</em>?', lead: 'import styles from "./Card.module.css"', minutes: 2,
        code: 'import styles from "./Card.module.css";\n\n<article ___>', question: 'Что вписать вместо ___?',
        choices: ['className={styles.card}', 'className="card"', 'class={styles.card}', 'style={styles.card}'], correct: 0,
        explain: 'Имя класса берут из объекта styles. Строка "card" не сработает: в браузере класс переименован.', notes: 'Голосование.' },
      { self: 'Весь урок на одной схеме: App передаёт данные в шапку и карточки, карточка вкладывает значок через children, а кнопка сообщает App о клике.\n\nНажимайте на компоненты: внизу props, которые он получил, справа его код.',
        type: 'ctree', tag: 'дерево', section: 'Всё вместе', title: 'Дерево <em>компонентов</em>', lead: 'Данные идут сверху вниз, от родителя к детям.',
        minutes: 1, notes: 'Пройдите три узла: App, ProductCard «Раф» и Badge. Главное: props идут вниз, о клике карточка сообщает вверх через функцию. Остальные узлы ученики откроют сами.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Сначала читаем ошибку TypeScript, потом исправляем.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «что ждёт компонент? что мы передали?»' },
      { type: 'type', project: 'Лента друзей', tag: 'проект урока', section: 'Практика', title: 'Страница <em>«Лента друзей»</em>', lead: 'Печатаете код и сразу видите, как он работает.', minutes: 14, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. Первый шаг на странице не виден: в нём пишут компонент Author, а вставляют его во втором. В конце проект можно скачать и написать в ленте свой пост.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Кто закончил, пусть найдёт в коде children, значение по умолчанию и функцию onLike: где её передают, где вызывают.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>карточки меню</em>',
        lead: 'Компоненты с props, children и CSS Modules.', minutes: 21, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Шаги 7 и 8 для тех, кто успел: новые темы закончились на шаге 6. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: команда проекта. Карточки участников с props, необязательными полями и стилями.\n\nПосле каждого шага сохраняйте файл и смотрите страницу. В конце npm run check: 0 ошибок.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>команда проекта</em>',
        lead: 'Карточки участников с props.', minutes: 15, notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Число строкой', problem: 'Хотели передать цену 250, а TS пишет: string нельзя положить в number.', ask: 'Как передать в prop число, а не строку?', bad: '<ProductCard title="Латте" price="250" />\n// TS2322: string → number', good: '<ProductCard title="Латте" price={250} />', why: 'В кавычках пишут строку. Число, boolean и объект пишут в фигурных скобках.' },
      { title: 'Забыли проп', problem: 'Хотели карточку латте, а TS пишет: «Property \'price\' is missing».', ask: 'Чего не хватает при использовании компонента?', bad: '<ProductCard title="Латте" />\n// Property \'price\' is missing', good: '<ProductCard title="Латте" price={250} />\n// или price?: number в типе', why: 'Обязательный prop нужно передать. Если он нужен не всегда, сделайте его необязательным.' },
      { title: 'Меняем props', problem: 'Хотели показать двойную цену, а в консоли: «Cannot assign to read only property \'price\'».', ask: 'Можно ли менять props внутри компонента?', bad: 'function Card(props: Props) {\n  props.price = props.price * 2;\n  …\n}\n// TypeError: read only property', good: 'function Card({ price }: Props) {\n  const doubled = price * 2;\n  …\n}', why: 'Props только для чтения: ими управляет родитель, и React не даёт их менять. Считаем в новую переменную.' },
      { title: 'Вызов вместо функции', problem: 'Хотели добавлять товар по клику, а функция срабатывает сразу при отрисовке.', ask: 'Что передали в onClick?', bad: '<button onClick={onAdd(title)}>\n// вызовется при отрисовке!', good: '<button onClick={() => onAdd(title)}>', why: 'onClick ждёт функцию, а `onAdd(title)` это уже результат вызова.' },
      { title: 'Обычный класс из модуля', problem: 'Подключили CSS Module, а стили карточки не применились.', ask: 'Откуда берут имена классов в CSS Modules?', bad: 'import styles from "./Card.module.css";\n<article className="card">', good: '<article className={styles.card}>', why: 'В CSS Modules имена переименовываются. Берём их из объекта styles.' },
      { title: 'children без типа', problem: 'Хотели компонент-обёртку, а TS пишет: «children implicitly has an any type».', ask: 'Какой тип у содержимого компонента?', bad: 'function Box({ children }) { … }\n// implicitly has an any type', good: 'function Box({ children }: { children: React.ReactNode }) { … }', why: 'В строгом режиме у props нужен тип. Для содержимого это React.ReactNode.' },
    ],

    practice: {
      joint: {
        title: 'Карточки меню', files: 'src/App.tsx · src/components/',
        tasks: [
          ['Шапка', 'Header({ title })', 'НОВОЕ: props'],
          ['Карточка', 'ProductCard', 'НОВОЕ: тип props'],
          ['Значок', 'Badge + children', 'НОВОЕ: children'],
          ['Хит', 'isHit = false', 'по умолчанию'],
          ['Стили', 'CSS Modules', 'НОВОЕ'],
          ['Выбор', 'onSelect', 'НОВОЕ: колбэк'],
          ['Раздел', 'Section', 'кто успел'],
          ['Подвал', 'year = 2026', 'кто успел'],
        ],
      },
      solo: {
        title: 'Команда проекта', files: 'src/App.tsx · src/components/',
        tasks: [
          ['Группа', 'готовый Group', 'children'],
          ['Участник', 'Member', 'тип props'],
          ['О себе', '{children}', 'children'],
          ['Метка', 'label?', 'необязательный'],
          ['Аватар', 'size = 48', 'по умолчанию'],
          ['Стили', 'Member.module.css', 'CSS Modules'],
          ['Написать', 'onContact?', 'колбэк'],
          ['Количество', 'names.length', 'вычисление'],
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
      ['Переиспользование', 'reusability', '«переиспользовать»', 'одна карточка на 100 товаров'],
      ['Дерево компонентов', 'component tree', '«дерево»', 'App → Card → Badge'],
      ['Изолированные стили', 'scoped styles', '«скоуп»', '_card_8u8g7_1'],
    ],

    summary: [
      ['Props', 'параметры', ['`<Card title="Латте" price={250} />`.', 'Принимаем: `({ title, price }: Props)`.', 'Строки в кавычках, остальное в `{}`.']],
      ['Тип props', 'type Props', ['`type Props = { title: string; price: number }`.', 'TS проверяет каждое использование.', 'Забыли обязательный: ошибка TypeScript.']],
      ['По умолчанию', 'defaults', ['`isHit?: boolean` в типе.', '`isHit = false` в деструктуризации.', '`<Card isHit />` = `isHit={true}`.']],
      ['children', 'содержимое', ['`children: React.ReactNode`.', 'Всё между тегами.', 'Обёртки: секции, карточки, модалки.']],
      ['Колбэк', 'callback', ['`onAdd: (title: string) => void`.', '`onClick={() => onAdd(title)}`.', 'Ребёнок сообщает родителю.']],
      ['CSS Modules', 'styles', ['`Card.module.css` рядом с компонентом.', '`import styles from "./Card.module.css"`.', '`className={styles.card}`.']],
    ],
    exceptions: [
      '`price="250"` это строка. Число: `price={250}`.',
      'Props нельзя менять внутри компонента.',
      '`onClick={fn()}` вызовет функцию сразу, нужно `() => fn()`.',
      'Данные идут только сверху вниз.',
      'children нужно явно описать в типе props.',
      'Из CSS-модуля классы берём как `styles.имя`.',
      'Имя компонента и файла пишут с большой буквы.',
      'Атрибут без значения означает `true`.',
      'Компонент из файла экспортируют: `export default` или именованный export.',
      'Необязательный prop без значения по умолчанию равен `undefined`.',
    ],
  };
})();
