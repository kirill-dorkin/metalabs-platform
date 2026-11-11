/* HTML&CSS #6. Классы, селекторы, приоритеты — class, id, вложенные и групповые селекторы, специфичность, микро-БЭМ. */
(() => {
  // Свой вид «Весы специфичности»: два правила спорят за цвет цены
  const HEX = { gray: '#8a8f99', green: '#2f8a3c', orange: '#d9731a', purple: '#7b45d6', blue: '#1a56c9', red: '#c8364a', teal: '#0f8f8f', brown: '#7a4a1c' };
  // a, b: [селектор, [id, классы, теги], цвет]; win — кто победил; html — если меняется разметка
  const STEPS = [
    { a: ['p', [0, 0, 1], 'gray'], b: ['.price', [0, 1, 0], 'green'], win: 'b', say: 'Класс сильнее тега. Сравниваем слева направо: у `.price` один класс, у `p` — ноль.', term: 'specificity — специфичность' },
    { a: ['.price', [0, 1, 0], 'green'], b: ['.card .price', [0, 2, 0], 'orange'], win: 'b', say: 'Два класса сильнее одного. `.card .price` — цена внутри карточки: точнее, значит сильнее.', term: 'descendant selector — вложенный селектор' },
    { a: ['.card .price', [0, 2, 0], 'orange'], b: ['#hit .price', [1, 1, 0], 'purple'], win: 'b', say: 'id сильнее любого числа классов: первая цифра решает. Поэтому id для стилей — тяжёлая артиллерия, используем редко.', term: 'id selector — селектор по id' },
    { a: ['.price', [0, 1, 0], 'green'], b: ['.price', [0, 1, 0], 'blue'], win: 'b', say: 'Вес одинаковый — побеждает правило ниже в файле. Это каскад из урока 5.', term: 'source order — порядок в файле' },
    { a: ['p.price', [0, 1, 1], 'red'], b: ['.price', [0, 1, 0], 'green'], win: 'a', say: '`p.price` выше в файле, но тяжелее: класс + тег. Вес важнее порядка.', term: 'compound selector — составной селектор' },
    { a: ['#hit .price', [1, 1, 0], 'purple'], b: ['style="…"', [9, 9, 9], 'teal'], win: 'b', inline: true, say: 'Атрибут `style` в теге сильнее любых селекторов. Поэтому его и не пишем: потом не перебить.', term: 'inline style — встроенный стиль' },
    { a: ['.card', [0, 1, 0], 'brown'], b: ['p', [0, 0, 1], 'gray'], win: 'b', inh: true, say: 'Цвет `.card` до цены доходит только по наследству. Любое правило прямо для p — даже слабый тег — сильнее унаследованного.', term: 'inheritance — наследование' },
  ];
  const ruleCode = (t) => '/* <article class="card" id="hit">\n     <p class="price">180 сом</p> */\n\n' + [t.a, t.b].filter((r) => r[0] !== 'style="…"').map(([sel, , c]) => sel + ' { color: ' + c + '; }').join('\n')
    + (t.inline ? '\n/* в HTML: style="color: teal" */' : '') + (t.inh ? '\n/* .card — родитель цены */' : '');
  const MENU = '<h1>Меню</h1><article class="card"><h2 class="card__title">Латте</h2><p class="card__price">220 сом</p></article><article class="card card--hit"><h2 class="card__title">Какао</h2><p class="card__price">180 сом</p></article><p id="note">Цены за 300 мл.</p>';
  const MENU_CSS = 'h1{margin:0 0 8px}.card{padding:6px 12px;margin:6px 0;border-radius:10px;background:#fffaf3}.card__title{margin:0;font-size:20px}.card__price{margin:0}#note{font-size:13px;color:#888}';
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Шаг 1 — классы в <b>index.html</b>, дальше — <b>style.css</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 6, title: 'Классы, селекторы, приоритеты',
    materials: {
      joint: { title: 'Вместе: карточки меню по БЭМ', files: ['style.css', 'index.html'] },
      solo: { title: 'Самостоятельно: плейлист по БЭМ', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: команда по БЭМ', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Команда по БЭМ»

Страница «Наша команда» с тремя карточками. Расставляем классы по правилам БЭМ (блок, элемент, модификатор), оформляем карточки через классы и разбираемся со специфичностью: чужое правило перебивает наш цвет — делаем свой селектор сильнее, не удаляя чужой.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере.
3. Шаг 1 — классы в index.html, шаги 2–7 — в style.css.
4. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». Спорные цвета смотрите в F12 → Styles.

Что нужно сделать (7 шагов):
• классы по БЭМ в HTML;
• блок member, элементы name и role;
• модификатор member--lead;
• групповой селектор;
• победить чужое правило более сильным селектором.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Кто здесь<br><span>главный</span>',
      sub: 'Стилизуем не все p сразу, а нужные — по классу. Называем классы по БЭМ, чтобы не путаться. И считаем, какое правило сильнее, когда они спорят.',
      pills: ['class', '.card', '#id', '.card .price', 'h1, h2', 'специфичность', 'наследование', 'БЭМ'],
      caption: 'style.css',
      html: '<div class="sk-cover"><code><span class="token keyword">.card__price</span> { … }</code><code><span class="token keyword">.card--hit .card__price</span> { … }</code><code><span class="token keyword">#hit</span> { … }</code><div class="sk-cover-arrow">↓ вес: id · классы · теги</div><div class="sk-cover-page"><b style="font-size:26px">0 · 1 · 0 &lt; 0 · 2 · 0 &lt; 1 · 0 · 0</b></div></div>',
    },
    end: {
      h1: 'Класс — для стиля.<br><em>Вес — для спора.</em>',
      p: 'Стили вешаем на классы, имена — по БЭМ: блок, блок__элемент, блок--модификатор. В споре правил сначала вес: inline > id > классы > теги, при равенстве — порядок. Унаследованное слабее любого прямого правила.',
      tags: ['class="card"', '.card__title', '.card--hit', '#id', 'вес 0 · 1 · 0'],
      next: 'Box Model: из чего состоит любой блок — содержимое, padding, border и margin. Карточки получат отступы и рамки.',
    },

    page: {
      selectors: {
        zoom: 1.35, sayRight: true, heading: 'КОГО ВЫБРАЛ СЕЛЕКТОР',
        steps: [
          { lang: 'css', file: 'style.css', html: MENU, css: MENU_CSS, code: 'p {\n  color: gray;\n}', sel: 'p', all: true, label: 'По тегу `p` — ВСЕ абзацы: и цены, и примечание. Часто это слишком много.', term: 'type selector — селектор по тегу' },
          { code: '.card {\n  background: #fffaf3;\n}', sel: '.card', all: true, label: 'По классу — точка и имя: `.card`. Только элементы с `class="card"`.', term: 'class selector — селектор по классу' },
          { code: '.card--hit {\n  background: #fff1d6;\n}', sel: '.card--hit', all: true, label: 'У элемента может быть несколько классов через пробел: `class="card card--hit"`.', term: 'multiple classes — несколько классов' },
          { code: '.card--hit .card__price {\n  color: #c2531d;\n}', sel: '.card--hit .card__price', all: true, label: 'Пробел — «внутри». Цена, но только внутри хита.', term: 'descendant — потомок' },
          { code: '#note {\n  font-style: italic;\n}', sel: '#note', label: 'По id — решётка: `#note`. id уникален: один на странице.', term: 'id — идентификатор' },
          { code: 'h1,\n.card__title {\n  font-family: Georgia;\n}', sel: 'h1, .card__title', all: true, label: 'Через запятую — группа: одно правило сразу для нескольких селекторов.', term: 'selector list — группа селекторов' },
        ],
      },
    },

    views: {
      // Два правила спорят: вес id · классы · теги, победитель и итоговый цвет цены
      weights(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const side = (r, key) => {
          const [sel, w, c] = r, won = t.win === key;
          const boxes = r[0] === 'style="…"' ? '<div class="wt-inline">в теге — сильнее всех</div>' : '<div class="wt-score">' + ['id', 'классы', 'теги'].map((n, k) => '<span><b>' + w[k] + '</b><i>' + n + '</i></span>').join('') + '</div>';
          return '<div class="wt-side' + (won ? ' win' : ' lose') + '"><div class="wt-sel">' + h.esc(sel) + (t.inh && key === 'a' ? '<em>наследство</em>' : '') + '</div>' + boxes + '<div class="wt-col"><i style="background:' + HEX[c] + '"></i>' + c + (won ? '<b>победил</b>' : '') + '</div></div>';
        };
        const win = t[t.win][2];
        return '<div class="pair wt-pair"><div class="pane left"><div class="pane-heading"><span>style.css</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(ruleCode(t), { lang: 'css' }) + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div><div class="wt-vs">' + side(t.a, 'a') + '<div class="wt-mid">VS</div>' + side(t.b, 'b') + '</div>'
          + '<div class="wt-result"><span class="caps">цена на странице</span><b style="color:' + HEX[win] + '">180 сом</b></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'ваш ответ?', cols: 4,
        items: [['p  vs  .price', '.price', 'string'], ['.a .b  vs  .b', '.a .b', 'string'], ['#id  vs  .a.b.c', '#id', 'string'], ['.b  vs  .b ниже', 'нижний', 'number'],
          ['style  vs  #id', 'style', 'error'], ['class=".card"', 'ошибка: без точки', 'error'], ['.card--hit', 'модификатор', 'element'], ['.card__title', 'элемент блока', 'element']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'Урок, после которого CSS становится управляемым: стили — на классы, имена — по БЭМ, споры — по весу. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 5</em>', lead: 'Два правила для абзацев.', minutes: 2, lang: 'css', file: 'style.css',
        code: 'p {\n  color: gray;\n  font-size: 18px;\n}\np {\n  color: brown;\n}', question: 'Какие будут абзацы?', choices: ['Коричневые, 18px', 'Серые, 18px', 'Коричневые, обычного размера', 'Серые и коричневые вперемешку'], correct: 0,
        explain: 'Одинаковые селекторы: нижнее правило побеждает в споре за color, а font-size остаётся. Но что, если нужно покрасить не ВСЕ p? Сегодня — классы.', notes: 'Подводка: «а если серой должна быть только цена?» — нужен способ выбрать нужные элементы.' },
      { type: 'theory', tag: 'класс', section: 'Классы', title: 'Класс: <em>метка для стиля</em>', lead: 'В HTML — атрибут class, в CSS — точка.', minutes: 4, lang: 'html', file: 'index.html', codeTitle: 'HTML + CSS',
        code: '<p class="price">220 сом</p>\n<p>Цены за 300 мл.</p>\n\n<!-- style.css -->\n<!-- .price { color: #c2531d; } -->\n<!-- красная только цена -->\n\n<article class="card card--hit">',
        items: [['class', 'Атрибут-метка: `class="price"`. В HTML — без точки.', 'class — класс'], ['.price', 'Селектор класса в CSS — с точкой. Выбирает все элементы с этим классом.', 'class selector — селектор класса'], ['Несколько классов', 'Через пробел: `class="card card--hit"` — у элемента два класса.', 'multiple classes — несколько классов']],
        notes: 'План месяца: «почему стилизуем не по тегам» — стиль по тегу p задевает ВСЕ абзацы сайта, даже те, что добавят через год. Класс — точечно.' },
      { type: 'page', demo: 'selectors', tag: 'кого выбрал', section: 'Классы', title: 'Кого выбрал <em>селектор</em>?', lead: 'Меняем селектор — смотрим, какие элементы подсветились.', minutes: 5, notes: 'Перед каждым шагом спрашивайте: «что подсветится?». Цифры на подсветке — сколько элементов выбрано.' },
      { type: 'theory', tag: 'бэм', section: 'БЭМ', title: 'Имена классов: <em>БЭМ</em>', lead: 'Блок, элемент, модификатор — договорённость, как называть классы.', minutes: 4, lang: 'html', file: 'index.html',
        code: '<article class="card card--hit">\n  <h2 class="card__title">Какао</h2>\n  <p class="card__price">180 сом</p>\n</article>\n\n<!-- card        — блок\n     card__title — элемент блока (__)\n     card--hit   — модификатор (--) -->',
        items: [['Блок', 'Самостоятельный кусок интерфейса: `card`, `menu`, `header`.', 'block — блок'], ['Элемент', 'Часть блока, без него не живёт: `card__title`, два подчёркивания.', 'element — элемент'], ['Модификатор', 'Вариант блока: `card--hit`, два дефиса. Ставится ВМЕСТЕ с основным классом.', 'modifier — модификатор']],
        notes: 'БЭМ — от Яндекса, на нём работают тысячи команд. Сразу видно по имени, чей это класс и где лежит. Имена — латиницей, строчными, через дефис: card-list, не CardList.' },
      { type: 'theory', tag: 'селекторы', section: 'Селекторы', title: 'id, вложенность <em>и группа</em>', lead: 'Ещё три способа выбрать элементы.', minutes: 3, lang: 'css', file: 'style.css',
        code: '#note { font-style: italic; }   /* id: один */\n\n.card .card__price { … }       /* внутри */\n\n.card.card--hit { … }          /* оба класса */\n\nh1, .card__title { … }         /* группа */',
        items: [['#id', 'Уникальный: на странице один такой. Для стилей — редко, он слишком сильный.', 'id selector — селектор id'], ['Пробел и без пробела', '`.a .b` — b ВНУТРИ a. `.a.b` — у ОДНОГО элемента оба класса.', 'descendant / compound — вложенный / составной'], ['Запятая', 'Одно правило для нескольких селекторов.', 'selector list — группа']],
        notes: 'Разница «с пробелом / без» — частая ошибка. Нарисуйте: .card .price — матрёшка; .card.hit — один элемент с двумя наклейками.' },
      { type: 'weights', tag: 'весы', section: 'Приоритеты', title: 'Весы <em>специфичности</em>', lead: 'Два правила спорят за цвет цены. Кто сильнее?', minutes: 7, steps: 7, notes: 'Перед каждым шагом — голосование «левый или правый?». Вес сравнивают слева направо, как числа: 1·0·0 больше, чем 0·9·9.' },
      { type: 'theory', tag: 'вес', section: 'Приоритеты', title: 'Как считать <em>вес</em>', lead: 'Три цифры: id · классы · теги. Сравниваем слева направо.', minutes: 3, lang: 'css', file: 'style.css',
        code: 'p                  /* 0 · 0 · 1 */\n.price             /* 0 · 1 · 0 */\np.price            /* 0 · 1 · 1 */\n.card .price       /* 0 · 2 · 0 */\n#hit .price        /* 1 · 1 · 0 */\nstyle="…"          /* сильнее всех */',
        items: [['Порядок проверки', 'Сначала вес. Равный вес — побеждает правило ниже в файле.', 'specificity — специфичность'], ['Не разгоняйте', 'Держите вес низким: один класс на правило. Тогда спорить почти не придётся.', 'low specificity — низкий вес'], ['!important', 'Перебивает всё — но ломает каскад. Пока не используем.', 'important — «важно»']],
        notes: 'Важное правило практики: стиль по классу, без id и без style в тегах — и проблем со специфичностью почти нет.' },
      { type: 'quiz', tag: 'проверка', section: 'Приоритеты', title: 'Кто <em>победит</em>?', lead: 'Цена внутри карточки.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card .price {\n  color: orange;\n}\n.price {\n  color: green;\n}', question: 'Какого цвета цена?', choices: ['Оранжевая', 'Зелёная', 'Смешается', 'Чёрная'], correct: 0,
        explain: 'Вес `.card .price` — два класса, `.price` — один. Вес важнее порядка: побеждает оранжевый, хотя он выше.', notes: '' },
      { type: 'theory', tag: 'наследование', section: 'Приоритеты', title: 'Что <em>наследуется</em>', lead: 'Дети берут у родителя текстовые свойства — но не всё.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.card {\n  color: #3a2a1a;        /* ✓ наследуется */\n  font-family: Georgia;  /* ✓ */\n  background: #fffaf3;   /* ✗ у детей своего нет */\n}\n/* p внутри .card — тёмный и Georgia */',
        items: [['Наследуются', 'Свойства текста: color, font-family, font-size, line-height, text-align.', 'inherited — наследуемые'], ['Не наследуются', 'Фон, рамки, отступы, размеры — у каждого свои (урок 7).', 'non-inherited — ненаследуемые'], ['Слабее всех', 'Унаследованное значение уступает любому правилу прямо для элемента.', 'inheritance — наследование']],
        notes: 'Поэтому шрифт задают один раз в body — его получит вся страница.' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Цена не становится оранжевой.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<p class=".price">220 сом</p>\n\n<!-- style.css: -->\n<!-- .price { color: orange; } -->', question: 'В чём ошибка?', choices: ['В HTML класс пишут без точки', 'В CSS нужна решётка', 'Нужен id', 'Класс должен быть на article'], correct: 0,
        explain: 'Точка — только в CSS-селекторе. В атрибуте: `class="price"`.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Кто <em>сильнее</em>?', lead: 'Верхний ряд — спор правил. Нижний — что не так или что это.', minutes: 4, notes: 'Пусть называют веса вслух: «ноль-один-ноль против ноль-ноль-один».' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему класс <em>не работает</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Порядок проверки: класс есть в HTML? Имя совпадает буква в букву? В F12 → Styles правило есть, но зачёркнуто — значит, проиграло по весу.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>карточки меню</em>', lead: 'Классы по БЭМ в HTML, стили по классам, спор правил — в F12.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Шаг 1 в HTML, остальное в style.css.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>плейлист</em>', lead: 'Классы по БЭМ и активный трек — модификатором.', minutes: 15, notes: 'Подсказка для застрявших: «что здесь блок? что его элементы? какой трек особенный?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают стили в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: команда по БЭМ и спор с чужим правилом. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Класс не сработал', problem: 'Хотели оранжевую цену, а цена обычного цвета.', ask: 'Что не так в атрибуте class?', task: 'Цена — оранжевая.', got: 'Цена обычного цвета.', lang: 'html', bad: '<p class=".price">220 сом</p>', good: '<p class="price">220 сом</p>', why: 'Точка — часть CSS-селектора, а не имени класса. В атрибуте — просто имя.' },
      { title: 'Правило не сработало', problem: 'Хотели все цены оранжевыми, а правило не применилось ни к одной.', ask: 'Почему селектор никого не нашёл?', task: 'Все цены — оранжевые.', got: 'Цены обычного цвета, правило никому не применилось.', file: 'style.css', bad: 'price {\n  color: orange;\n}', good: '.price {\n  color: orange;\n}', why: 'Без точки `price` — селектор ТЕГА `<price>`. Такого тега нет — правило никому не применится.' },
      { title: 'Пропал один класс', problem: 'Карточке нужны и общие стили, и выделение хита, а работает только один класс.', ask: 'Почему пропал второй класс?', task: 'Карточка-хит: общие стили карточки и выделение хита.', got: 'Работает только один из классов.', lang: 'html', bad: '<article class="card" class="card--hit">', good: '<article class="card card--hit">', why: 'Атрибут class у тега один. Второй браузер выбросит. Несколько классов — через пробел в одном атрибуте.' },
      { title: 'Хит не выделился', problem: 'Хотели светло-оранжевый фон у карточки-хита, а фон прежний.', ask: 'Что значит пробел в селекторе?', task: 'Фон карточки-хита — светло-оранжевый.', got: 'Фон прежний.', file: 'style.css', bad: '.card .card--hit {\n  background: #fff1d6;\n}', good: '.card.card--hit {\n  background: #fff1d6;\n}', why: 'С пробелом — «hit ВНУТРИ card», а это один и тот же элемент. Без пробела — оба класса у одного.' },
      { title: 'Цвет не поменялся', problem: 'Хотели серую подпись роли, а она всё равно красная.', ask: 'Почему правило с классом проиграло?', task: 'Роль в команде — серая.', got: 'Роль всё равно красная.', file: 'style.css', bad: '.team p { color: red; }\n.role { color: gray; }\n/* роль всё равно красная */', good: '.team p { color: red; }\n.member .role { color: gray; }', why: '`.team p` — класс + тег, `.role` — один класс. Чтобы победить, поднимаем вес: два класса.' },
      { title: 'Карточка без стилей', problem: 'Выделение хита есть, а рамки, отступов и фона карточки нет.', ask: 'Какого класса не хватает?', task: 'Карточка-хит выглядит как карточка, только выделена.', got: 'Выделение есть, а рамки, отступов и фона карточки нет.', lang: 'html', bad: '<article class="card--hit">', good: '<article class="card card--hit">', why: 'Модификатор добавляет отличие к блоку. Без основного класса `card` карточка теряет все общие стили.' },
    ],

    practice: {
      joint: {
        title: 'Карточки меню по БЭМ', files: 'index.html · style.css', flow: FLOW, tip: 'Шаг 1 — классы в <b>index.html</b>. Дальше — правила по классам в <b>style.css</b>.',
        tasks: [
          ['Классы по БЭМ', 'class="card__title"', 'НОВОЕ: class'],
          ['Блок', '.card { … }', 'НОВОЕ: селектор класса'],
          ['Элементы', '.card__title · .card__price', 'НОВОЕ: БЭМ'],
          ['Модификатор', '.card--hit .card__price', 'НОВОЕ: вложенный'],
          ['Кто сильнее', 'F12 → Styles', 'НОВОЕ: вес'],
          ['id и группа', '#note · h1, .card__title', 'НОВОЕ: # и запятая'],
        ],
      },
      solo: {
        title: 'Плейлист по БЭМ', files: 'index.html · style.css', flow: FLOW, tip: 'Блок — playlist. Расставьте классы, потом оформите по ним.',
        tasks: [
          ['Классы', 'playlist__track', 'блок__элемент'],
          ['Название', '.playlist__name', 'жирное'],
          ['Длительность', '.playlist__time', 'цвет и размер'],
          ['Играет сейчас', 'playlist__track--active', 'модификатор'],
        ],
      },
    },

    glossary: [
      ['Класс', 'class', '«класс»', 'class="card"'],
      ['Селектор класса', 'class selector', '«точка-кард»', '.card'],
      ['Идентификатор', 'id', '«ай-ди»', '#note'],
      ['Вложенный селектор', 'descendant selector', '«через пробел»', '.card .price'],
      ['Составной селектор', 'compound selector', '«слитно»', '.card.card--hit'],
      ['Группа селекторов', 'selector list', '«через запятую»', 'h1, h2'],
      ['Специфичность', 'specificity', '«вес селектора»', '0 · 1 · 0'],
      ['Наследование', 'inheritance', '«наследование»', '.card → p'],
      ['Встроенный стиль', 'inline style', '«инлайн»', 'style="…"'],
      ['Блок', 'block', '«блок»', 'card'],
      ['Элемент блока', 'element', '«элемент»', 'card__title'],
      ['Модификатор', 'modifier', '«модификатор»', 'card--hit'],
      ['БЭМ', 'BEM', '«бэм»', 'блок__элемент--мод'],
      ['Важно', '!important', '«импортант»', 'не используем'],
    ],

    summary: [
      ['Класс', 'class', ['HTML: `class="card"` — без точки.', 'CSS: `.card { … }` — с точкой.', 'Несколько — через пробел.']],
      ['Селекторы', 'selectors', ['`#id` — один на странице.', '`.a .b` — b внутри a.', '`.a.b` — оба у одного; `h1, h2` — группа.']],
      ['БЭМ', 'BEM', ['Блок: `card`.', 'Элемент: `card__title` (два _).', 'Модификатор: `card--hit` (два -), вместе с блоком.']],
      ['Вес', 'specificity', ['id · классы · теги — слева направо.', 'Равный вес — побеждает нижнее.', '`style="…"` сильнее всех.']],
      ['Наследование', 'inheritance', ['Текстовые свойства наследуются.', 'Фон, рамки, отступы — нет.', 'Унаследованное слабее любого прямого правила.']],
      ['Правила практики', 'best practice', ['Стили — по классам.', 'Без id и style в тегах.', 'Спор — смотрим F12 → Styles.']],
    ],
    exceptions: [
      'В HTML класс без точки: `class="price"`, не `class=".price"`.',
      'В CSS без точки `price` — это тег, а не класс.',
      'Атрибут class один: несколько классов — через пробел внутри.',
      '`.card .hit` (внутри) ≠ `.card.hit` (оба у одного).',
      'Класс сильнее тега, id сильнее любого числа классов.',
      'Вес важнее порядка: тяжёлое правило выше в файле всё равно победит.',
      '`style="…"` в теге перебивает любые селекторы.',
      'Унаследованный цвет проигрывает даже правилу `p { … }`.',
      'Модификатор `card--hit` без `card` теряет общие стили блока.',
      'Имя класса — точно как в CSS: `card__title` ≠ `card_title`.',
    ],
  };
})();
