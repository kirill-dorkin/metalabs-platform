/* HTML&CSS #9. Flexbox: контейнер, оси, justify-content, align-items, перенос, gap и деление места.
   Переделан 27.11 по образцу TypeScript #1 (docs/STANDARD.md §2.6.0): цели и главное для итога, две разминки голосованием по уроку 8,
   «без кода» шаблоном движка (товары на полке), у каждой темы вопрос до объяснения и действие после.
   Свои виды «оси» и «justify по шагам» оставлены внутри тем. Задания практики и домашнее задание прежние. */
(() => {
  // Свой вид «Оси flex»: контейнер, элементы и стрелки осей; justify — по главной, align — по поперечной
  const STEPS = [
    { code: '.box {\n  display: flex;\n}', line: 2, box: 'display:flex', n: 3, say: '`display: flex` у родителя: дети встают в ряд вдоль ГЛАВНОЙ оси: слева направо.', term: 'main axis — главная ось' },
    { code: '.box {\n  display: flex;\n  justify-content: space-between;\n}', line: 3, box: 'display:flex;justify-content:space-between', n: 3, say: '`justify-content` раскладывает элементы по главной оси. `space-between`: крайние к краям, остальное поровну.', term: 'justify-content — выравнивание по главной оси' },
    { code: '.box {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}', line: 4, box: 'display:flex;justify-content:space-between;align-items:center', n: 3, say: '`align-items` выравнивает по ПОПЕРЕЧНОЙ оси: сверху вниз. center: посередине по высоте.', term: 'cross axis — поперечная ось' },
    { code: '.box {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n}', line: 3, box: 'display:flex;flex-direction:column;justify-content:center;align-items:center', n: 3, col: true, say: '`flex-direction: column`: главная ось повернулась вниз. Теперь justify: по вертикали, align: по горизонтали.', term: 'flex-direction — направление' },
    { code: '.box {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n.item { width: 150px; }', line: [3, 4], box: 'display:flex;flex-wrap:wrap;gap:12px;align-content:flex-start', item: 'width:150px', n: 7, say: 'Не помещаются: `flex-wrap: wrap` переносит на новую строку. `gap`: расстояние между элементами, без margin.', term: 'wrap · gap — перенос · промежуток' },
    { code: '.box {\n  display: flex;\n  gap: 12px;\n}\n.item:nth-child(2) {\n  flex-grow: 1;\n}', line: 6, box: 'display:flex;gap:12px', grow: 1, n: 3, say: '`flex-grow: 1`: элемент забирает всё свободное место. У двух с grow 1: делят поровну.', term: 'flex-grow — коэффициент роста' },
    { code: '.box {\n  display: flex;\n  gap: 12px;\n}\n.item:last-child {\n  margin-left: auto;\n}', line: 6, box: 'display:flex;gap:12px', push: true, n: 3, say: '`margin-left: auto` во flex съедает свободное место слева: элемент уезжает вправо. Так в шапке прижимают телефон или кнопку.', term: 'auto margin — автоотступ' },
  ];
  const ITEMS = ['Лого', 'Меню', 'Вход', 'Кофе', 'Чай', 'Какао', 'Раф'];
  const J_HTML = '<div class="box"><span>Лого</span><span>Меню</span><span>Вход</span></div>';
  const J_BASE = '.box{display:flex;padding:10px;background:#f6f3ee;border:2px dashed #9aa0ad;border-radius:10px}.box span{padding:8px 14px;background:#8cb6c0;border-radius:8px;color:#12313a;font-weight:700}';
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги в <b>style.css</b>; flex пишем родителю', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 9, title: 'Flexbox', standard: 2,
    materials: {
      joint: { title: 'Практика: главная кофейни на flex', files: ['style.css', 'index.html'] },
      solo: { title: 'Дополнительно: профиль на flex', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: шапка и услуги', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Шапка и услуги»

Страница автосервиса: шапка с логотипом, меню и телефоном, прижатым вправо, и три карточки услуг в ряд. Текст в карточках разной длины, а кнопки «Записаться» должны стоять на одной линии внизу: это делаем вложенным flex и margin-top: auto.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html: в браузере. HTML готов, все шаги: в style.css.
3. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». Во F12 → Elements у flex-контейнера есть значок flex: нажмите, увидите оси.

Что нужно сделать (5 шагов):
• шапка на flex;
• меню в ряд с gap;
• телефон прижать вправо;
• три услуги делят ширину поровну;
• кнопки: внизу карточек на одной линии.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Две оси<br><span>и всё ровно</span>',
      sub: 'Flexbox раскладывает элементы в ряд или в столбик, выравнивает их и делит между ними место.',
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Отличить контейнер от его элементов', 'container', 'Свойства раскладки пишут контейнеру, в ней участвуют только его дети'],
        ['Выровнять элементы вдоль и поперёк', 'axes', '`justify-content` раскладывает вдоль оси, `align-items` поперёк'],
        ['Перенести лишние элементы на новую строку', 'wrap', '`flex-wrap: wrap` переносит лишнее, `gap` задаёт промежутки'],
        ['Разделить ширину между элементами', 'items', '`flex: 1` у каждого элемента делит место поровну'],
      ],
    },
    end: {
      next: 'Flexbox и Grid: сетки из колонок и строк, fr, repeat и gap. Когда flex, а когда grid.',
    },

    page: {
      justify: {
        zoom: 1.7,
        sayRight: true,
        heading: 'JUSTIFY-CONTENT',
        steps: [
          {
            lang: 'css',
            file: 'style.css',
            html: '<div class="box"><span>Лого</span><span>Меню</span><span>Вход</span></div>',
            css: '.box{display:flex;padding:10px;background:#f6f3ee;border:2px dashed #9aa0ad;border-radius:10px}.box span{padding:8px 14px;background:#8cb6c0;border-radius:8px;color:#12313a;font-weight:700}',
            code: '.box {\n  display: flex;\n}',
            line: 2,
            label: 'По умолчанию: `flex-start`: всё прижато к началу главной оси.',
            term: 'flex-start — к началу',
          },
          {
            css: '.box{display:flex;padding:10px;background:#f6f3ee;border:2px dashed #9aa0ad;border-radius:10px}.box span{padding:8px 14px;background:#8cb6c0;border-radius:8px;color:#12313a;font-weight:700}.box{justify-content:center}',
            code: '.box {\n  display: flex;\n  justify-content: center;\n}',
            line: 3,
            label: '`center`: группа по центру.',
            term: 'center — по центру',
          },
          {
            css: '.box{display:flex;padding:10px;background:#f6f3ee;border:2px dashed #9aa0ad;border-radius:10px}.box span{padding:8px 14px;background:#8cb6c0;border-radius:8px;color:#12313a;font-weight:700}.box{justify-content:flex-end}',
            code: '.box {\n  display: flex;\n  justify-content: flex-end;\n}',
            line: 3,
            label: '`flex-end`: к концу оси.',
            term: 'flex-end — к концу',
          },
          {
            css: '.box{display:flex;padding:10px;background:#f6f3ee;border:2px dashed #9aa0ad;border-radius:10px}.box span{padding:8px 14px;background:#8cb6c0;border-radius:8px;color:#12313a;font-weight:700}.box{justify-content:space-between}',
            code: '.box {\n  display: flex;\n  justify-content: space-between;\n}',
            line: 3,
            label: '`space-between`: крайние к краям, промежутки поровну. Шапки сайтов: почти всегда так.',
            term: 'space-between — промежутки между',
          },
          {
            css: '.box{display:flex;padding:10px;background:#f6f3ee;border:2px dashed #9aa0ad;border-radius:10px}.box span{padding:8px 14px;background:#8cb6c0;border-radius:8px;color:#12313a;font-weight:700}.box{justify-content:space-around}',
            code: '.box {\n  display: flex;\n  justify-content: space-around;\n}',
            line: 3,
            label: '`space-around`: поровну вокруг каждого: у краёв половина промежутка.',
            term: 'space-around — промежутки вокруг',
          },
        ],
      },
    },
    views: {
      // Живой flex-контейнер со стрелками осей: какое свойство по какой оси работает
      axes(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const items = ITEMS.slice(0, t.n).map((name, k) => '<span class="fx-item' + (t.grow && k === 1 ? ' grow' : '') + (t.push && k === t.n - 1 ? ' push' : '') + '" style="' + (t.item || '') + (t.grow && k === 1 ? ';flex-grow:1' : '') + (t.push && k === t.n - 1 ? ';margin-left:auto' : '') + '">' + name + '</span>').join('');
        const mainLbl = '<b>главная ось</b><i>justify-content</i>', crossLbl = '<b>поперечная</b><i>align-items</i>';
        return '<div class="pair fx-pair"><div class="pane left"><div class="pane-heading"><span>style.css</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.code, { lang: 'css', active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="fx-stage' + (t.col ? ' col' : '') + '"><div class="fx-ax fx-top">' + (t.col ? crossLbl : mainLbl) + '<span class="fx-arrow h"></span></div><div class="fx-ax fx-left">' + (t.col ? mainLbl : crossLbl) + '<span class="fx-arrow v"></span></div>'
          + '<div class="fx-box" style="' + t.box + '">' + items + '</div></div></div></div>';
      },
    },

    // «Без кода» (шаблон движка scene): шаги с рисунками из библиотеки движка
    scene: {
      main: {
        steps: [
          {
            art: 'cells',
            label: 'В ряд',
            title: 'ПОЛКА',
            items: ['Лого', 'Меню', 'Войти'],
            nums: false,
            say: 'Flex ставит детей контейнера в ряд, как товары на одной полке.',
          },
          {
            art: 'cells',
            label: 'Раздвинуть',
            title: 'ПОЛКА',
            items: ['Лого', 'Меню', '', '', 'Войти'],
            nums: false,
            mark: 4,
            say: 'Как разложить товары, решает хозяин полки: прижать к краям, собрать в центр или раздвинуть.',
          },
          {
            art: 'editor',
            label: 'CSS',
            ok: true,
            lines: ['.header {', '  display: flex;', '  justify-content:', '    space-between; }'],
            bad: [4, 4, 17],
            tip: 'лого слева, вход справа',
            say: 'В CSS хозяин полки это контейнер: ему пишут display: flex и правила раскладки.',
          },
        ],
        sum: 'Flex у контейнера: дети в ряд, а justify и align их раскладывают.',
        term: 'flexbox — гибкая раскладка',
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      main: {
        prompt: 'какое свойство?',
        cols: 3,
        items: [
          ['лого ↔ меню', 'justify-content: space-between', 'string', 'Какое свойство?', 'Крайние к краям, остальные поровну между ними.'],
          ['всё по центру ряда', 'justify-content: center', 'string', 'Какое свойство?', 'Раскладка вдоль главной оси: по центру.'],
          ['всё к правому краю', 'justify-content: flex-end', 'string', 'Какое свойство?', 'Вдоль оси к её концу.'],
          ['центр по высоте', 'align-items: center', 'string', 'Какое свойство?', 'Поперёк оси: по вертикали в ряду.'],
          ['в столбик', 'flex-direction: column', 'string', 'Какое свойство?', 'Главная ось поворачивается вниз.'],
          ['центр по двум осям', 'justify + align: center', 'string', 'Какое свойство?', 'Вдоль и поперёк по центру: идеальный центр.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: Flexbox. Раскладка в ряд и в столбик, выравнивание, перенос и деление ширины. Шапка сайта за пять строк.\n\nНа обложке то, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух 4 пункта «вы сможете». Flex сегодня главный инструмент раскладки: шапки, меню, карточки.' },
      { self: 'Разминка по уроку 8: display: flex пишут родителю. Тогда в ряд встают его дети.\n\nСегодня разберём, как именно они встают и как их раскладывать.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>первый flex</em>', lead: 'Урок 8: хотели ссылки в ряд.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.promo__text,\n.promo__link {\n  display: flex;\n}', question: 'Почему они всё ещё столбиком?',
        choices: ['flex задают родителю .promo', 'Нужен inline-block', 'Нужен flex-direction', 'Ссылки не умеют в flex'], correct: 0,
        explain: 'display: flex пишут контейнеру, тогда его дети встают в ряд. Сегодня всё о том, как именно они встают.', notes: 'Голосование.' },
      { self: 'Разминка по уроку 8: ссылка-кнопка шириной 200px в строке с текстом это inline-block.\n\nСегодня кнопки и меню будем раскладывать flex.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>inline-block</em>', lead: 'Урок 8: кнопка из ссылки.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.button {\n  display: ___;\n  width: 200px;\n}\n/* кнопка в строке с текстом */',
        question: 'Какое значение display нужно?', choices: ['inline-block', 'block', 'inline', 'none'], correct: 0,
        explain: 'inline-block стоит в строке, а ширина у него работает. block ушёл бы на новую строку, у inline ширина не работает.', notes: 'Голосование.' },
      { self: 'Flexbox похож на полку с товарами. Товары стоят в ряд, а хозяин полки решает, как их разложить: прижать к краям, собрать в центр или раздвинуть.\n\nВ CSS хозяин полки это контейнер. Ему пишут display: flex и правила раскладки.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Flexbox: <em>товары на полке</em>',
        lead: 'В ряд, а раскладывает хозяин полки.', minutes: 2,
        notes: 'Без кода. Спросите: «кто решает, где стоит товар: сам товар или хозяин полки?» Хозяин. Во flex раскладку задаёт контейнер.' },
      { self: 'Проверьте себя до объяснения: хотели логотип слева, а меню справа. Написали justify-content, а они всё равно друг под другом. Что забыли?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Основа', title: 'Что <em>забыли</em>?', lead: 'Хотели: лого слева, меню справа.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.header {\n  justify-content: space-between;\n}\n/* лого и меню друг под другом */', question: 'Что забыли?',
        choices: ['display: flex', 'flex-wrap: wrap', 'align-items: center', 'gap: 20px'], correct: 0,
        explain: 'justify-content, align-items и gap работают только у flex-контейнера. Сначала `display: flex`.', notes: 'Голосование до объяснения.' },
      { self: 'Свойства flex делятся на две группы. Контейнер это тот, кому написали `display: flex`. Ему же пишут раскладку: justify-content, align-items, flex-direction, flex-wrap, gap.\n\nЭлементы это его прямые дети. Им пишут flex и margin-left: auto. Внуки в раскладке не участвуют.',
        id: 'container', focus: [[1, 6], [7, 9], [2, 2]], type: 'theory', tag: 'тема 1 из 4', section: 'Основа', title: 'Контейнер и <em>элементы</em>',
        lead: 'Свойства для родителя и для детей.', minutes: 3, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.header {               /* контейнер */\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 20px;\n}\n.header__phone {        /* элемент */\n  margin-left: auto;\n}',
        items: [['Контейнер', 'Тот, кому `display: flex`. Ему же раскладка: justify, align, wrap, gap.', 'flex container — флекс-контейнер'], ['Элементы', 'Его прямые дети. Им пишут flex и margin-left: auto.', 'flex item — флекс-элемент'], ['Только дети', 'Внуки не участвуют. Нужно им: ребёнок тоже становится flex.', 'nested flex — вложенный flex']],
        notes: 'В F12 → Elements рядом с flex-контейнером значок flex: нажмите, и браузер подсветит раскладку.' },
      { self: 'Попробуйте сами: пункты меню должны встать в ряд. Кому написать display: flex?\n\nПотом откройте решение и сравните.', type: 'try',
        tag: 'пропуски', section: 'Основа', title: 'Меню <em>в ряд</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        lang: 'css', file: 'style.css', code: [['index.html', '<ul class="nav">\n  <li>Меню</li>\n  <li>Контакты</li>\n</ul>']],
        task: 'Какой селектор вписать вместо ___?', how: '___ {\n  display: flex;\n}', answer: '.nav {\n  display: flex;\n}',
        lines: [['.nav', 'контейнер: его дети li встанут в ряд.']],
        notes: 'Доп. вопрос: «а li { display: flex }?» Тогда flex станут пункты, а их дети это текст: меню останется столбиком.' },
      { self: 'Это ещё не объясняли. Подумайте над каждой карточкой и только потом откройте её: под ответом объяснение.\n\nДля каждой задачи назовите свойство flex, которое её решит.',
        type: 'guess', demo: 'main', tag: 'как думаете', section: 'Оси', title: 'Какое <em>свойство</em>?', lead: 'Задача раскладки. Сначала свой вариант.',
        minutes: 2, notes: 'Пусть отвечают наперегонки: кто быстрее назовёт свойство и значение. Ошибки здесь нормальны.' },
      { self: 'Пройдите оси по шагам. Главная ось это куда идут элементы, по умолчанию слева направо. Поперечная ось идёт поперёк неё.\n\nПеред шагом 4 подумайте: если повернуть ряд в столбик, что будет делать justify-content?',
        type: 'axes', id: 'axes', tag: 'тема 2 из 4', section: 'Оси', title: 'Две <em>оси</em>', lead: 'Главная ось вдоль ряда, поперечная поперёк.', minutes: 3,
        steps: 7, notes: 'Перед шагом 4 спросите: «если повернуть в столбик, что будет делать justify-content?» Это главный момент урока.' },
      { self: '`justify-content` раскладывает элементы вдоль главной оси: к началу, по центру, к концу, по краям (`space-between`). Работает, когда есть свободное место.\n\n`align-items` выравнивает поперёк: по умолчанию `stretch` тянет элементы на всю высоту, `center` ставит их на одну линию по центру.\n\nОба center вместе дают идеальный центр.',
        id: 'justify', focus: [[1, 2], [4, 5], [7, 8]], type: 'theory', tag: 'вдоль и поперёк', section: 'Оси', title: 'justify и <em>align</em>',
        lead: 'Вдоль главной оси и поперёк.', minutes: 3, lang: 'css', file: 'style.css',
        code: 'justify-content: center;        /* вдоль: центр */\njustify-content: space-between; /* по краям */\n\nalign-items: stretch;   /* поперёк: растянуть */\nalign-items: center;    /* поперёк: центр */\n\n.box { display: flex;\n  justify-content: center;\n  align-items: center; }   /* идеальный центр */',
        items: [['justify-content', 'Вдоль главной оси: start, center, end, space-between.', 'justify-content — выравнивание вдоль'], ['align-items', 'Поперёк: stretch по умолчанию, center на одну линию.', 'align-items — выравнивание поперёк'], ['Идеальный центр', 'justify и align center вместе: центр по обеим осям.', 'centering — центрирование']],
        notes: 'stretch по умолчанию: отсюда одинаковые по высоте карточки в ряду.' },
      { self: 'Проверьте себя: в квадрате 64×64 буквы «АК». Что дописать, чтобы они встали точно в центр?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Оси', title: 'Как <em>по центру</em>?', lead: 'Квадрат 64×64, внутри буквы «АК».', minutes: 2, lang: 'css', file: 'style.css',
        code: '.avatar {\n  width: 64px;\n  height: 64px;\n  display: flex;\n  /* ? */\n}', question: 'Что дописать?',
        choices: ['justify-content и align-items: center', 'text-align: center у .avatar', 'margin: auto у букв внутри', 'flex-direction: column и gap'], correct: 0,
        explain: 'justify раскладывает по главной оси, по горизонтали. align по поперечной, по вертикали. Вместе центр.', notes: 'Голосование.' },
      { self: 'Посмотрите по шагам: контейнер один, меняется только justify-content. Перед каждым шагом скажите сами, куда встанут элементы.', type: 'page',
        demo: 'justify', id: 'justifydemo', tag: 'justify по шагам', section: 'Оси', title: 'Пять значений <em>justify</em>',
        lead: 'Меняем только justify-content.', minutes: 2, notes: 'Пусть группа предскажет каждое значение до клика.' },
      { self: 'Проверьте себя до объяснения: 8 карточек в flex-контейнере сжались в узкие полоски в одну строку. Что дописать контейнеру?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Перенос', title: 'Карточки <em>сжались</em>', lead: '8 карточек в одну строку.', minutes: 2, lang: 'css',
        file: 'style.css', code: '.cards {\n  display: flex;\n}\n.card {\n  width: 250px;\n}\n/* 8 узких полосок в один ряд */',
        question: 'Что дописать .cards?', choices: ['flex-wrap: wrap', 'gap: 20px', 'flex-direction: column', 'align-items: center'], correct: 0,
        explain: 'По умолчанию flex сжимает всех в одну строку. `flex-wrap: wrap` переносит то, что не влезло, на новую строку.',
        notes: 'Голосование до объяснения.' },
      { self: '`flex-direction` задаёт направление: `row` в ряд (по умолчанию) или `column` в столбик. Column поворачивает обе оси.\n\n`flex-wrap: wrap` переносит лишнее вниз, иначе элементы сжимаются в одну строку.\n\n`gap` задаёт промежуток между элементами, без margin и без лишнего отступа у краёв.',
        id: 'wrap', focus: [[1, 4], [5, 7], [8, 8]], type: 'theory', tag: 'тема 3 из 4', section: 'Перенос', title: 'Направление, перенос, <em>gap</em>',
        lead: 'Столбик, перенос и промежутки.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.hero {\n  display: flex;\n  flex-direction: column;  /* столбиком */\n}\n.cards {\n  display: flex;\n  flex-wrap: wrap;          /* переносить */\n  gap: 20px;                /* промежутки */\n}',
        items: [['flex-direction', '`row` по умолчанию или `column`. Column поворачивает оси.', 'flex-direction — направление'], ['flex-wrap', '`wrap` переносит лишнее вниз, а не сжимает.', 'flex-wrap — перенос'], ['gap', 'Промежуток между элементами, без лишнего у краёв.', 'gap — промежуток']],
        notes: 'gap лучшая замена margin-right у пунктов меню: у последнего не остаётся лишнего отступа.' },
      { self: 'Попробуйте сами: карточки должны переноситься на новую строку, а между ними промежуток 20px.\n\nПотом откройте решение и сравните.', type: 'try',
        tag: 'пропуски', section: 'Перенос', title: 'Перенос <em>и промежутки</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        lang: 'css', file: 'style.css', code: [['задача', '/* карточки: лишние на новую строку,\n   между ними 20px */']],
        task: 'Что вписать вместо каждого ___?', how: '.cards {\n  display: flex;\n  flex-wrap: ___;\n  ___: 20px;\n}',
        answer: '.cards {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 20px;\n}',
        lines: [['wrap', 'лишние карточки переносятся вниз.'], ['gap', 'промежуток между карточками.']],
        notes: 'Доп. вопрос: «а промежуток у краёв будет?» Нет: gap только между элементами.' },
      { self: 'Проверьте себя до объяснения: кнопку «Войти» нужно прижать к правому краю шапки, а логотип и меню оставить слева. Что написать кнопке?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Место', title: 'Кнопку <em>вправо</em>', lead: 'Лого и меню слева, «Войти» справа.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.header { display: flex; }\n\n.header__login {\n  /* ? */\n}', question: 'Что написать кнопке?',
        choices: ['margin-left: auto', 'float: right', 'text-align: right', 'justify-content: end'], correct: 0,
        explain: '`margin-left: auto` у элемента забирает всё свободное место слева от него: кнопка уезжает вправо.', notes: 'Голосование до объяснения.' },
      { self: 'Элементы делят свободное место свойством `flex`. Запись `flex: 1` у каждого делит ширину строго поровну.\n\nПолная запись `flex: 1 1 200px`: растёт в свободное место, сжимается, если тесно, исходная ширина 200px.\n\n`margin-left: auto` у одного элемента забирает всё место слева от него и прижимает его вправо.',
        id: 'items', focus: [[7, 7], [1, 6], [8, 8]], type: 'theory', tag: 'тема 4 из 4', section: 'Место', title: 'Кто сколько <em>места</em>',
        lead: 'Как элементы делят ширину.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card {\n  flex: 1 1 200px;\n  /* растёт в свободное место,\n     сжимается, если тесно,\n     исходная ширина 200px */\n}\n.service { flex: 1; }   /* поровну */\n.login { margin-left: auto; } /* вправо */',
        items: [['flex: 1', 'У каждого: ширина делится строго поровну.', 'flex-grow — рост'], ['flex: 1 1 200px', 'Растёт, сжимается, исходная ширина 200px.', 'flex-basis — основа'], ['margin auto', 'Забирает свободное место: элемент уезжает к краю.', 'auto margin — автоотступ']],
        notes: 'Для начала хватит двух записей: flex: 1 (поровну) и flex: 1 1 200px (карточки, которые переносятся).' },
      { self: 'Попробуйте сами: три карточки услуг должны делить ширину строго поровну.\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски',
        section: 'Место', title: 'Три <em>поровну</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'css',
        file: 'style.css',
        code: [['index.html', '<div class="services">\n  <div class="service">Кофе</div>\n  <div class="service">Выпечка</div>\n  <div class="service">Доставка</div>\n</div>']],
        task: 'Что вписать вместо ___?', how: '.services { display: flex; gap: 20px; }\n.service { flex: ___; }',
        answer: '.services { display: flex; gap: 20px; }\n.service { flex: 1; }', lines: [['flex: 1', 'у каждой карточки одна доля: ширина поровну.']],
        notes: 'Доп. вопрос: «как сделать вторую карточку вдвое шире?» flex: 2 у неё.' },
      { self: 'Типичные ошибки с Flexbox. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs',
        tag: 'отладка', section: 'Ошибки', title: 'Почему flex <em>не слушается</em>?', lead: 'Сначала причина словами, потом исправление.', minutes: 3,
        notes: 'Первый вопрос всегда: «кто здесь контейнер и есть ли у него display: flex?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` в браузере. Задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Не совпало: перечитайте шаг и слайды урока.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>главная кофейни на flex</em>',
        lead: 'Шапка, меню, карточки с переносом и подвал.', minutes: 28,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «кто контейнер? какая ось?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока: так преподаватель увидит, что тема закрыта. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока. Домашка: шапка и блок услуг на flex.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: профиль на flex. Аватар по центру, имя и кнопки в ряд, карточки с переносом.\n\nПосле каждого шага проверяйте раскладку в F12: значок flex у контейнера.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>профиль на flex</em>',
        lead: 'Аватар, кнопки в ряд и карточки.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Не подсказывайте, спрашивайте: «кто контейнер?», «это вдоль или поперёк?» Не успели: по желанию дома.' },
    ],

    bugs: [
      {
        title: 'Шапка не разъехалась',
        problem: 'Хотели логотип слева и меню справа, а всё стоит друг под другом.',
        ask: 'Почему justify-content ничего не сделал?',
        task: 'Логотип слева, меню справа.',
        got: 'Всё стоит как стояло, друг под другом.',
        file: 'style.css',
        bad: '.header {\n  justify-content: space-between;\n}',
        good: '.header {\n  display: flex;\n  justify-content: space-between;\n}',
        why: 'justify-content работает только у flex-контейнера.',
      },
      {
        title: 'Меню столбиком',
        problem: 'Логотип и меню встали в ряд, а пункты меню: всё ещё столбиком.',
        ask: 'Почему flex не дошёл до пунктов меню?',
        task: 'Пункты меню в шапке: в ряд.',
        got: 'Логотип и меню в ряд, а пункты меню: столбиком.',
        file: 'style.css',
        bad: '.header {\n  display: flex;\n}\n/* li в .nav всё равно столбиком */',
        good: '.header { display: flex; }\n.nav { display: flex; }',
        why: 'flex распространяется только на прямых детей. Список внутри: отдельный контейнер.',
      },
      {
        title: 'Не по центру по горизонтали',
        problem: 'Хотели всё по центру, а по горизонтали содержимое прижато влево.',
        ask: 'Какое свойство отвечает за горизонталь в column?',
        task: 'Всё содержимое по центру: и по вертикали, и по горизонтали.',
        got: 'По вертикали по центру, по горизонтали: прижато влево.',
        file: 'style.css',
        bad: '.hero {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n}\n/* по горизонтали не по центру */',
        good: '.hero {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n}',
        why: 'В column главная ось вертикальная. По горизонтали теперь отвечает align-items.',
      },
      {
        title: 'Карточки-полоски',
        problem: 'Хотели: сколько карточек влезет: в ряд, остальные ниже. А все 8 сжались в узкие полоски.',
        ask: 'Чего не хватает контейнеру?',
        task: '8 карточек: сколько влезет в ряд, остальные: ниже.',
        got: 'Все 8 в одну строку, сжались в узкие полоски.',
        file: 'style.css',
        bad: '.cards {\n  display: flex;\n}\n/* 8 карточек сжались в узкие полоски */',
        good: '.cards {\n  display: flex;\n  flex-wrap: wrap;\n}',
        why: 'По умолчанию flex не переносит, а сжимает. wrap: лишнее уходит на новую строку.',
      },
      {
        title: 'Лишний отступ справа',
        problem: 'Хотели ровные промежутки между пунктами меню, а после последнего: лишний отступ.',
        ask: 'Как поставить отступ только между пунктами?',
        task: 'Ровные промежутки между пунктами меню.',
        got: 'После последнего пункта лишний отступ, меню сдвинуто.',
        file: 'style.css',
        bad: '.nav__link {\n  margin-right: 20px;\n}\n/* лишний отступ у последнего */',
        good: '.nav {\n  display: flex;\n  gap: 20px;\n}',
        why: 'gap ставит промежутки только МЕЖДУ элементами и задаётся один раз у контейнера.',
      },
      {
        title: 'Кнопки на разной высоте',
        problem: 'Хотели кнопки всех карточек внизу на одной линии, а они на разной высоте.',
        ask: 'Почему margin-top: auto не сработал?',
        task: 'Кнопки всех карточек: внизу, на одной линии.',
        got: 'Кнопки стоят сразу под текстом, на разной высоте.',
        file: 'style.css',
        bad: '.service__button {\n  margin-top: auto;\n}\n/* не работает */',
        good: '.service {\n  display: flex;\n  flex-direction: column;\n}\n.service__button { margin-top: auto; }',
        why: 'margin: auto «съедает» место только внутри flex-контейнера. Карточка должна сама быть flex-column.',
      },
    ],

    practice: {
      joint: {
        title: 'Главная на flex',
        files: 'index.html · style.css',
        flow: [
          'Распаковать ZIP, открыть папку в <b>VS Code</b>',
          'Все шаги в <b>style.css</b>; flex пишем родителю',
          'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»',
        ],
        tip: 'HTML готов. Все шаги: в <b>style.css</b>. Помним: flex: родителю.',
        tasks: [
          ['Шапка', 'space-between · center', 'НОВОЕ: две оси'],
          ['Меню', 'flex · gap', 'урок 8: маркеры'],
          ['Главный экран', 'flex-direction: column', 'НОВОЕ: поворот осей'],
          ['Карточки', 'flex-wrap: wrap', 'НОВОЕ: перенос'],
          ['Делим ширину', 'flex: 1 1 200px', 'НОВОЕ: grow · basis'],
          ['Подвал', 'justify: center', 'повторение'],
        ],
      },
      solo: {
        title: 'Профиль на flex',
        files: 'index.html · style.css',
        flow: [
          'Распаковать ZIP, открыть папку в <b>VS Code</b>',
          'Все шаги в <b>style.css</b>; flex пишем родителю',
          'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»',
        ],
        tip: 'HTML готов. Все шаги: в style.css.',
        tasks: [
          ['Аватар и текст', 'align-items: center', 'по вертикали'],
          ['Буквы по центру', 'justify + align', 'центр круга'],
          ['Кнопки', 'flex · gap', 'в ряд'],
        ],
      },
    },

    glossary: [
      ['Гибкий контейнер', 'flex container', '«флекс-контейнер»', 'display: flex'],
      ['Гибкий элемент', 'flex item', '«флекс-айтем»', 'ребёнок'],
      ['Главная ось', 'main axis', '«мейн аксис»', '→ в row'],
      ['Поперечная ось', 'cross axis', '«кросс аксис»', '↓ в row'],
      ['Выравнивание вдоль', 'justify-content', '«джастифай»', 'space-between'],
      ['Выравнивание поперёк', 'align-items', '«элайн айтемс»', 'center'],
      ['Направление', 'flex-direction', '«дирекшн»', 'column'],
      ['Перенос', 'flex-wrap', '«рап»', 'wrap'],
      ['Промежуток', 'gap', '«гэп»', 'gap: 20px'],
      ['Рост', 'flex-grow', '«гроу»', '1'],
      ['Сжатие', 'flex-shrink', '«шринк»', '0'],
      ['Основа', 'flex-basis', '«бэйсис»', '200px'],
      ['Автоотступ', 'margin: auto', '«марджин авто»', 'margin-left: auto'],
      ['Растянуть', 'stretch', '«стретч»', 'по умолчанию'],
    ],

    summary: [
      ['Контейнер', 'flex container', ['`display: flex`: у родителя.', 'Работает только на прямых детей.', 'В F12: значок flex.']],
      ['Две оси', 'axes', ['row: главная →, поперечная ↓.', 'column: главная ↓, поперечная →.', 'justify: вдоль главной, align: поперёк.']],
      ['justify-content', 'вдоль', ['flex-start, center, flex-end.', 'space-between: по краям.', 'space-around: поровну вокруг.']],
      ['align-items', 'поперёк', ['stretch: по умолчанию.', 'center: по центру.', 'Вместе с justify center: идеальный центр.']],
      ['Перенос и gap', 'wrap · gap', ['`flex-wrap: wrap`: на новую строку.', '`gap: 20px`: между элементами.', 'gap лучше margin у пунктов.']],
      ['Элементы', 'flex items', ['`flex: 1`: делят поровну.', '`flex: 1 1 200px`: растут от 200px.', '`margin-left: auto`: прижать вправо.']],
    ],
    exceptions: [
      'Без `display: flex` justify-content и align-items не работают.',
      'flex действует только на прямых детей, не на внуков.',
      'В column оси меняются: по горизонтали теперь align-items.',
      'justify-content не двигает элементы, если свободного места нет.',
      'По умолчанию flex не переносит, а сжимает: нужен wrap.',
      'align-items: stretch растягивает элементы по высоте: отсюда «одинаковые» карточки.',
      'gap задают контейнеру, а не элементам.',
      '`margin-left: auto` прижимает вправо только внутри flex.',
      'Кнопка внизу карточки: карточка: flex-column, кнопке margin-top: auto.',
      '`text-align: center` центрирует текст, а не flex-элементы.',
    ],
  };
})();
