/* HTML&CSS #2. Структура HTML-документа — doctype, html, head, body, атрибуты и имена файлов. */
(() => {
  // Свой вид «Документ по частям»: строка скелета → где она проявляется в браузере
  const DOC = '<!doctype html>\n<html lang="ru">\n<head>\n  <meta charset="UTF-8">\n  <meta name="viewport" content="…">\n  <title>Кофейня Утро · меню</title>\n</head>\n<body>\n  <h1>Кофейня Утро</h1>\n  <p>Латте — 220 сом</p>\n</body>\n</html>';
  const PAGE = '<b class="dc-h1">Кофейня Утро</b><span>Латте — 220 сом</span>';
  const STEPS = [
    { line: 1, on: 'win', chips: 0, tab: 'index.html', page: PAGE, badge: 'режим стандартов', say: '`<!doctype html>` — первая строка. Браузер понимает: документ современный, рисуем по стандартам.', term: 'doctype — тип документа' },
    { line: 2, on: 'win', chips: 0, tab: 'index.html', page: PAGE, badge: 'lang: ru', say: '`<html>` — корень, всё остальное внутри. `lang="ru"` — язык: переводчик не предлагает «перевести», орфография русская.', term: 'root element — корневой элемент' },
    { line: [3, 7], on: 'head', chips: 0, tab: 'index.html', page: PAGE, say: '`<head>` — служебная часть. Её содержимое на странице НЕ видно: это настройки для браузера и поисковиков.', term: 'head — голова документа' },
    { line: 4, on: 'head', chips: 1, tab: 'index.html', page: '<span class="dc-bad">✗ РљРѕС„РµР№РЅСЏ РЈС‚СЂРѕ</span><span class="dc-good">✓ Кофейня Утро</span>', say: '`<meta charset="UTF-8">` — кодировка. Без неё русский текст может стать «кракозябрами».', term: 'charset — кодировка' },
    { line: 5, on: 'head', chips: 2, tab: 'index.html', page: '<div class="dc-phones"><div class="dc-phone tiny"><b>Кофейня Утро</b><span>Латте — 220 сом</span><i>без viewport</i></div><div class="dc-phone"><b>Кофейня Утро</b><span>Латте — 220 сом</span><i>с viewport</i></div></div>', say: '`viewport` — для телефона: ширина страницы = ширина экрана. Без него сайт мелкий, как на компьютере.', term: 'viewport — область просмотра' },
    { line: 6, on: 'tab', chips: 3, tab: 'Кофейня Утро · меню', page: PAGE, say: '`<title>` — название во вкладке, в закладках и в поиске Google. На самой странице его нет.', term: 'title — заголовок документа' },
    { line: [8, 11], on: 'page', chips: 3, tab: 'Кофейня Утро · меню', page: PAGE, say: '`<body>` — всё, что видно на странице. Сюда пишем контент — как на уроке 1.', term: 'body — тело документа' },
  ];
  const CHIPS = ['meta charset', 'meta viewport', 'title'];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Открыть <b>index.html</b> в браузере двойным кликом', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];
  const MOJI = '<h1>РљРѕС„РµР№РЅСЏ РЈС‚СЂРѕ</h1><p>Р›Р°С‚С‚Рµ — 220 СЃРѕРј</p>';

  window.LESSON = {
    track: 'html', n: 2, title: 'Структура HTML-документа',
    materials: {
      joint: { title: 'Вместе: скелет страницы с нуля', files: ['index.html'] },
      solo: { title: 'Самостоятельно: почините документ', files: ['index.html'] },
      homework: { title: 'Домашнее задание: страница барбершопа', files: ['index.html'] },
    },
    platform: {
      homework: `«Страница барбершопа»

Пишем HTML-документ полностью сами, с пустого файла: doctype, html с языком, head со служебными тегами и body с контентом. Без Emmet «!» — руками, чтобы запомнить каждую строку. В контенте повторяем урок 1 и добавляем атрибут title — подсказку при наведении.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code (File → Open Folder), а index.html — в браузере.
3. Весь документ пишем под комментарием с ТЗ.
4. После каждого шага: Ctrl+S → F5 → сверьте вкладку, страницу и F12 → Elements по «Проверьте:».

Что нужно сделать (6 шагов):
• скелет: doctype, html lang="ru", head, body;
• в head: кодировка, viewport и title;
• заголовок и адрес на двух строках;
• цена с подсказкой — атрибут title;
• линия и абзац с акцентом;
• отступы и сверка дерева в F12.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Скелет<br><span>документа</span>',
      sub: 'Что стоит над контентом: doctype, html, head и body. Какие строки видны на странице, какие — только браузеру. И как устроены атрибуты.',
      pills: ['doctype', 'html', 'lang', 'head', 'meta charset', 'viewport', 'title', 'body', 'атрибуты'],
      caption: 'index.html',
      html: '<div class="sk-cover"><code><span class="token keyword">&lt;!doctype html&gt;</span></code><code><span class="token keyword">&lt;html</span> <span class="token method">lang</span><span class="token operator">=</span><span class="token string">"ru"</span><span class="token keyword">&gt;</span></code><code>&nbsp;&nbsp;<span class="token keyword">&lt;head&gt;</span> … <span class="token keyword">&lt;/head&gt;</span></code><code>&nbsp;&nbsp;<span class="token keyword">&lt;body&gt;</span> … <span class="token keyword">&lt;/body&gt;</span></code><code><span class="token keyword">&lt;/html&gt;</span></code></div>',
    },
    end: {
      h1: 'Head — браузеру.<br><em>Body — людям.</em>',
      p: 'Документ начинается с doctype, всё лежит внутри html. В head — кодировка, viewport и title, на странице их не видно. В body — весь контент. Атрибут — имя="значение" в открывающем теге.',
      tags: ['<!doctype html>', '<html lang="ru">', '<meta charset="UTF-8">', '<title>', 'имя="значение"'],
      next: 'Контент: заголовки h1–h6, ссылки, картинки и списки. Атрибуты href, src и alt.',
    },

    page: {
      parts: {
        zoom: 1.3,
        steps: [
          { code: '<head>\n  <meta charset="UTF-8">\n</head>\n<body>\n  <h1>Кофейня Утро</h1>\n</body>', html: '<h1>Кофейня Утро</h1>', tab: 'index.html', line: [1, 3], label: 'Нет `<title>` — во вкладке просто имя файла. Так сайт выглядит «недоделанным».', term: 'tab — вкладка' },
          { code: '<head>\n  <meta charset="UTF-8">\n  <title>Кофейня Утро</title>\n</head>\n<body>\n  <h1>Кофейня Утро</h1>\n</body>', tab: 'Кофейня Утро', line: 3, label: 'Добавили `<title>` — название появилось во вкладке. На странице ничего не изменилось.', term: 'title — заголовок документа' },
          { code: '<head>\n  <title>Кофейня Утро</title>\n</head>\n<body>\n  <h1>Кофейня Утро</h1>\n  <p>Латте — 220 сом</p>\n</body>', html: MOJI, tab: 'РљРѕС„РµР№РЅСЏ', line: [1, 3], label: 'Убрали `<meta charset>` — браузер может прочитать байты не в той кодировке. Получаются «кракозябры».', term: 'encoding — кодировка' },
          { code: '<head>\n  <meta charset="UTF-8">\n  <title>Кофейня Утро</title>\n</head>\n<body>\n  <h1>Кофейня Утро</h1>\n  <p>Латте — 220 сом</p>\n</body>', html: '<h1>Кофейня Утро</h1><p>Латте — 220 сом</p>', tab: 'Кофейня Утро', line: 2, label: 'Вернули `charset` — текст снова читается. Эта строка — всегда первая в head.', term: 'UTF-8 — кодировка для всех языков' },
        ],
      },
    },

    views: {
      // Строка скелета → где она проявляется: вкладка, окно, страница или невидимый head
      doc(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const chips = CHIPS.map((c, k) => '<span class="dc-chip' + (k < t.chips ? ' on' : '') + (k === t.chips - 1 && t.on !== 'page' ? ' now' : '') + '">' + h.esc(c) + '</span>').join('');
        return '<div class="pair dc-pair"><div class="pane left"><div class="pane-heading"><span>index.html</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(DOC, { lang: 'html', active: [].concat(t.line) }) + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="dc-win' + (t.on === 'win' ? ' hl' : '') + '"><div class="dc-bar"><span class="dc-tab' + (t.on === 'tab' ? ' hl' : '') + '">' + h.esc(t.tab) + '</span>' + (t.badge ? '<span class="dc-badge">' + h.esc(t.badge) + '</span>' : '') + '</div>'
          + '<div class="dc-page' + (t.on === 'page' ? ' hl' : '') + '">' + t.page + '</div></div>'
          + '<div class="dc-head' + (t.on === 'head' ? ' hl' : '') + '"><span class="caps">head — на странице не видно</span><div>' + chips + '</div></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'где это видно?', cols: 4,
        items: [['<title>', 'во вкладке браузера', 'element'], ['<meta charset>', 'нигде — настройка', 'object'], ['<!doctype html>', 'нигде — режим стандартов', 'object'], ['lang="ru"', 'нигде — язык для браузера', 'object'],
          ['title="…"', 'подсказка при наведении', 'string'], ['<h1> в <body>', 'на странице', 'element'], ['Мой сайт.html', 'плохое имя: пробел', 'error'], ['index.html', 'главная страница', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'На уроке 1 строки над body были «уже готовы». Сегодня разбираем каждую и пишем документ с нуля руками. План: 5 — разминка, 35 — теория с демо, 35 — практика вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 1</em>', lead: 'В коде адрес на двух строках.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<p>\n  Чуй, 120\n  второй этаж\n</p>', question: 'Что покажет браузер?', choices: ['Две строки', 'Одну строку: «Чуй, 120 второй этаж»', 'Ошибку', 'Ничего'], correct: 1,
        explain: 'Enter в коде браузер схлопывает в пробел. Перенос строки — только `<br>`. Сегодня разберём строки, которые стоят ВЫШЕ контента.', notes: 'Быстро спросите ещё: «что такое элемент?», «как закрывать вложенные теги?».' },
      { type: 'theory', tag: 'скелет', section: 'Скелет', title: 'Скелет <em>документа</em>', lead: 'Так начинается любая HTML-страница в интернете.', minutes: 4, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<!doctype html>\n<html lang="ru">\n  <head>\n    <!-- служебное: не видно -->\n    <meta charset="UTF-8">\n    <title>Кофейня Утро</title>\n  </head>\n  <body>\n    <!-- контент: видно -->\n    <h1>Кофейня Утро</h1>\n  </body>\n</html>',
        items: [['doctype', 'Первая строка: «это современный HTML». Без неё — режим совместимости со старыми сайтами.', 'doctype — тип документа'], ['html → head + body', 'Внутри корня html ровно два ребёнка: head (служебное) и body (видимое).', 'document structure — структура документа'], ['Порядок', 'doctype → html → head → body. Всё на своём месте, ничего снаружи html.', 'root — корень']],
        notes: 'Нарисуйте на доске дерево: html сверху, под ним head и body. Это то же дерево из урока 1 — теперь целиком.' },
      { type: 'doc', tag: 'документ по частям', section: 'Скелет', title: 'Каждая строка — <em>на своём месте</em>', lead: 'Слева строка документа, справа — где её видно в браузере.', minutes: 7, steps: 7, notes: 'Перед каждым шагом спрашивайте: «где мы это увидим — на странице, во вкладке или нигде?». На шаге 4 расскажите про кракозябры: старые сайты и письма в неправильной кодировке.' },
      { type: 'theory', tag: 'head', section: 'Head', title: 'Что лежит в <em>head</em>', lead: 'Три строки, которые нужны всегда. На странице их нет.', minutes: 4, lang: 'html', file: 'index.html',
        code: '<head>\n  <meta charset="UTF-8">\n  <meta name="viewport"\n        content="width=device-width,\n                 initial-scale=1.0">\n  <title>Кофейня Утро · меню</title>\n</head>',
        items: [['meta charset', 'Кодировка UTF-8 — все языки и эмодзи. Первая строка в head.', 'charset — кодировка'], ['meta viewport', 'Телефон показывает страницу в ширину экрана, а не мелким «компьютерным» видом.', 'viewport — область просмотра'], ['title', 'Название во вкладке, в закладках и в поиске. Короткое и понятное.', 'title — заголовок документа']],
        notes: 'meta — одиночный тег, как br из урока 1. viewport пишут одной строкой; на слайде разбит на три только для ширины.' },
      { type: 'page', demo: 'parts', tag: 'вкладка и кодировка', section: 'Head', title: 'Невидимое — <em>заметно</em>', lead: 'На странице head не видно. Но без него сразу заметно, что что-то не так.', minutes: 4, notes: 'Смотрите на строку адреса над страницей — там название вкладки. Покажите вживую: удалите title в практике, F5 — во вкладке имя файла.' },
      { type: 'theory', tag: 'атрибуты', section: 'Атрибуты', title: 'Атрибуты: <em>имя="значение"</em>', lead: 'Дополнительные настройки элемента. Пишутся в открывающем теге.', minutes: 4, lang: 'html', file: 'index.html',
        code: '<html lang="ru">\n<meta charset="UTF-8">\n<meta name="viewport" content="…">\n\n<strong title="цена за 300 мл">220 сом</strong>\n\n<!-- имя="значение", через пробел,\n     только в открывающем теге -->',
        items: [['Синтаксис', 'Имя, знак =, значение в двойных кавычках: `lang="ru"`.', 'attribute — атрибут'], ['Несколько', 'Через пробел, порядок не важен: `name="…" content="…"`.', 'attribute value — значение атрибута'], ['title у элемента', 'Подсказка при наведении мыши. Атрибуты href, src и alt — на уроке 3.', 'tooltip — всплывающая подсказка']],
        notes: 'Тот же title, но другая роль: элемент <title> в head — вкладка; атрибут title="…" — подсказка. Спросите группу, чем они отличаются.' },
      { type: 'quiz', tag: 'проверка', section: 'Атрибуты', title: 'Где <em>атрибут</em>?', lead: 'Нужна подсказка «цена за 300 мл» при наведении на цену.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<p>Латте — <strong>220 сом</strong></p>\n\n<!-- нужна подсказка «цена»\n     при наведении на 220 сом -->', question: 'Какая строка правильная?', choices: ['<strong>220 сом title="цена"</strong>', '<strong title="цена">220 сом</strong>', '<strong>220 сом</strong title="цена">', '<strong title=цена за 300>220</strong>'], correct: 1,
        explain: 'Атрибут пишут только в открывающем теге, значение — в кавычках. В последнем варианте без кавычек пробел обрывает значение.', notes: 'Первый вариант — атрибут стал обычным текстом. Третий — у закрывающего тега атрибутов не бывает.' },
      { type: 'theory', tag: 'файлы', section: 'Файлы', title: 'Имена файлов и <em>Emmet</em>', lead: 'Главная страница — index.html. Имена — латиницей, без пробелов.', minutes: 3, lang: 'html', file: 'папка проекта',
        code: 'coffee/\n  index.html     ✓ главная страница\n  menu.html      ✓\n  about-us.html  ✓ дефис вместо пробела\n  Меню сайта.html  ✗ кириллица и пробел\n\nVS Code: ! + Tab → готовый скелет\n(когда уже знаете каждую строку)',
        items: [['index.html', 'Сервер по умолчанию открывает именно его: адрес сайта без имени файла → index.html.', 'index page — главная страница'], ['Имена', 'Строчная латиница, цифры, дефис. Без пробелов и кириллицы — иначе ломаются ссылки.', 'file naming — имена файлов'], ['Emmet', '`!` + Tab — весь скелет за секунду. Но сначала пишем руками и понимаем.', 'Emmet — сокращения в редакторе']],
        notes: 'Сегодня Emmet ! не используем. С урока 3 — можно, но в каркасах практики он ломает комментарии с ТЗ: скелет там уже готов.' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Во вкладке пусто, а заголовок — на месте.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<!doctype html>\n<html lang="ru">\n<head>\n  <meta charset="UTF-8">\n</head>\n<body>\n  <title>Кофейня Утро</title>\n  <h1>Кофейня Утро</h1>\n</body>\n</html>', question: 'Почему вкладка без названия?', choices: ['title стоит в body, а должен в head', 'Нет атрибута lang', 'h1 и title совпадают', 'Нужен второй meta'], correct: 0,
        explain: '`<title>` работает только в head. В body браузер его не покажет ни во вкладке, ни на странице.', notes: 'Попросите перенести строку вслух: «title — между meta и закрывающим head».' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Где это <em>видно</em>?', lead: 'Страница, вкладка или нигде? Сначала ответ вслух.', minutes: 4, notes: 'Главное: всё из head на странице не видно, но работает. Атрибут title у элемента — подсказка при наведении.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему документ <em>сломан</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Требуйте называть место: «в head», «в открывающем теге», «первой строкой».' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>скелет с нуля</em>', lead: 'Пустой файл — пишем документ строку за строкой и проверяем каждую.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Без Emmet «!». После каждого шага: Ctrl+S → F5 → вкладка, страница, F12 → Elements.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>почините документ</em>', lead: 'Стажёр всё перепутал: doctype, язык, кодировка, title и контент не на своих местах.', minutes: 15, notes: 'Не подсказывайте — спрашивайте: «где должен быть title?», «что первой строкой?». Проверка — дерево в F12.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают документ в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: страница барбершопа с пустого файла, без Emmet. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Вкладка без названия', problem: 'Хотели, чтобы во вкладке было написано «Кофейня», а вкладка показывает адрес файла.', ask: 'Почему название не попало во вкладку?', task: 'Во вкладке браузера — «Кофейня».', got: 'Вкладка показывает адрес файла, а не название.', lang: 'html', bad: '<head>\n  <meta charset="UTF-8">\n</head>\n<body>\n  <title>Кофейня</title>\n</body>', good: '<head>\n  <meta charset="UTF-8">\n  <title>Кофейня</title>\n</head>\n<body>\n</body>', why: '`<title>` работает только в head. В body он не попадёт ни во вкладку, ни на страницу.' },
      { title: 'Заголовок не там', problem: 'Заголовок «Кофейня Утро» на странице виден, но в F12 он стоит не там, где в коде.', ask: 'Где ему место и почему?', task: 'Заголовок «Кофейня Утро» на странице.', got: 'Заголовок виден, но в F12 он стоит не там, где в коде.', lang: 'html', bad: '<head>\n  <title>Кофейня</title>\n  <h1>Кофейня Утро</h1>\n</head>', good: '<head>\n  <title>Кофейня</title>\n</head>\n<body>\n  <h1>Кофейня Утро</h1>\n</body>', why: 'Всё видимое — в body. Браузер сам перенесёт h1, но дерево в F12 станет не таким, как в коде.' },
      { title: 'Кракозябры', problem: 'Вместо «Кофейня» во вкладке видны непонятные символы: «РљРѕС„РµР№РЅСЏ».', ask: 'Чего не хватает в head?', task: 'Во вкладке — «Кофейня».', got: 'Вместо букв — «РљРѕС„РµР№РЅСЏ».', lang: 'html', bad: '<head>\n  <title>Кофейня</title>\n</head>\n<!-- РљРѕС„РµР№РЅСЏ -->', good: '<head>\n  <meta charset="UTF-8">\n  <title>Кофейня</title>\n</head>', why: 'Без `<meta charset="UTF-8">` браузер может угадать кодировку неверно — русский текст превратится в кракозябры.' },
      { title: 'Подсказка не работает', problem: 'Хотели подсказку «цена» при наведении на цену, а подсказки нет.', ask: 'Почему атрибут не работает?', task: 'При наведении на цену — подсказка «цена».', got: 'Подсказки нет.', lang: 'html', bad: '<strong>220 сом</strong title="цена">', good: '<strong title="цена">220 сом</strong>', why: 'Атрибуты пишут только в открывающем теге. У закрывающего их не бывает.' },
      { title: 'Подсказка обрезана', problem: 'Хотели подсказку «цена за 300 мл», а при наведении видно только «цена».', ask: 'Почему подсказка обрезалась?', task: 'При наведении — «цена за 300 мл».', got: 'Подсказка показывает только «цена».', lang: 'html', bad: '<strong title=цена за 300 мл>220</strong>\n<!-- подсказка: «цена» -->', good: '<strong title="цена за 300 мл">220</strong>', why: 'Без кавычек значение обрывается на первом пробеле. Значение — всегда в двойных кавычках.' },
      { title: 'Странный режим', problem: 'Страница открылась в старом «режиме совместимости» — отступы и размеры могут поплыть.', ask: 'Какая строка стоит не на своём месте?', task: 'Страница по современным правилам.', got: 'Браузер включил старый режим совместимости — отступы и размеры могут поплыть.', lang: 'html', bad: '<html lang="ru">\n<!doctype html>\n<head>…</head>', good: '<!doctype html>\n<html lang="ru">\n<head>…</head>', why: '`<!doctype html>` — самая первая строка, до html. Иначе браузер включит режим совместимости.' },
    ],

    practice: {
      joint: {
        title: 'Скелет страницы с нуля', files: 'index.html', flow: FLOW, tip: 'Файл пустой — только <b>ТЗ в комментарии</b>. Документ пишем руками под ним, без Emmet «!».',
        tasks: [
          ['Doctype', '<!doctype html>', 'НОВОЕ: тип документа'],
          ['Корень и язык', '<html lang="ru">', 'НОВОЕ: атрибут'],
          ['Кодировка', '<meta charset>', 'НОВОЕ: head'],
          ['Вкладка', '<title>', 'НОВОЕ: title'],
          ['Viewport', '<meta name content>', 'НОВОЕ: два атрибута'],
          ['Контент', '<h1> · <strong title>', 'урок 1 + подсказка'],
          ['Дерево', 'F12 → Elements', 'урок 1: вложенность'],
        ],
      },
      solo: {
        title: 'Почините документ', files: 'index.html', flow: FLOW, tip: 'Документ уже написан, но всё перепутано. Текст не меняем — переносим строки и добавляем недостающее.',
        tasks: [
          ['Doctype', 'первая строка', 'режим стандартов'],
          ['Язык', 'lang="ru"', 'значение атрибута'],
          ['Кодировка', '<meta charset>', 'первой в head'],
          ['Вкладка', '<title> → head', 'не в body'],
          ['Контент', '<h1>, <p> → body', 'не в head'],
          ['Дерево', 'F12 → Elements', 'сверка'],
        ],
      },
    },

    glossary: [
      ['Тип документа', 'doctype', '«доктайп»', '<!doctype html>'],
      ['Корневой элемент', 'root element', '«корень»', '<html>'],
      ['Голова документа', 'head', '«хед»', '<head>'],
      ['Тело документа', 'body', '«бади»', '<body>'],
      ['Метаданные', 'meta', '«мета»', '<meta charset>'],
      ['Кодировка', 'charset / encoding', '«кодировка»', 'UTF-8'],
      ['Область просмотра', 'viewport', '«вьюпорт»', 'width=device-width'],
      ['Заголовок документа', 'title', '«тайтл»', '<title>'],
      ['Атрибут', 'attribute', '«атрибут»', 'lang="ru"'],
      ['Значение атрибута', 'attribute value', '«значение»', '"ru"'],
      ['Язык страницы', 'lang', '«ланг»', 'lang="ru"'],
      ['Всплывающая подсказка', 'tooltip', '«тултип»', 'title="…"'],
      ['Главная страница', 'index page', '«индекс»', 'index.html'],
      ['Сокращения редактора', 'Emmet', '«эммет»', '! + Tab'],
    ],

    summary: [
      ['Скелет', 'document structure', ['`<!doctype html>` — первая строка.', 'Внутри `<html>` — head и body.', 'Ничего снаружи html.']],
      ['Head', 'head', ['Служебное: на странице не видно.', 'charset, viewport, title.', 'Для браузера и поисковиков.']],
      ['Body', 'body', ['Всё видимое на странице.', 'Контент урока 1: h1, p, strong, br…', 'Один body на документ.']],
      ['Три строки head', 'meta · title', ['`<meta charset="UTF-8">` — первой.', 'viewport — для телефонов.', '`<title>` — название вкладки.']],
      ['Атрибуты', 'attributes', ['`имя="значение"` в открывающем теге.', 'Несколько — через пробел.', '`title="…"` — подсказка при наведении.']],
      ['Файлы', 'file naming', ['Главная — `index.html`.', 'Латиница, строчные, дефис вместо пробела.', '`!` + Tab — скелет в VS Code.']],
    ],
    exceptions: [
      '`<!doctype html>` — до `<html>`, самой первой строкой.',
      '`<title>` в body не работает: вкладка без названия.',
      'Видимый контент в head — ошибка, даже если браузер «починил» сам.',
      'Нет `<meta charset="UTF-8">` — русский текст может стать кракозябрами.',
      'Без viewport телефон показывает сайт мелко, как компьютер.',
      'Атрибуты — только в открывающем теге; у `</strong>` их не бывает.',
      'Значение без кавычек обрывается на пробеле: всегда `"…"`.',
      'Элемент `<title>` (вкладка) и атрибут `title="…"` (подсказка) — разные вещи.',
      '`lang="ru"` на странице не видно, но влияет на перевод и орфографию.',
      'Пробел или кириллица в имени файла ломают ссылки: `about-us.html`.',
    ],
  };
})();
