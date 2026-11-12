/* HTML&CSS #3. Контент: заголовки h1–h6, ссылки, картинки и списки. */
(() => {
  // Картинка для живых демо — встроена в страницу, чтобы iframe её показал
  const LATTE = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="320" height="220" viewBox="0 0 320 220"><rect width="320" height="220" rx="18" fill="#f3e9dc"/><ellipse cx="160" cy="112" rx="92" ry="62" fill="#fff"/><ellipse cx="160" cy="108" rx="76" ry="48" fill="#b27a4b"/><path d="M160 136c-28-20-40-34-28-46 9-9 22-4 28 6 6-10 19-15 28-6 12 12 0 26-28 46z" fill="#fbf3e6"/></svg>');
  const img = (code) => code.replace('src="latte.svg"', 'src="' + LATTE + '"');

  // Свой вид «План страницы»: заголовки → оглавление документа
  const SITE = [[1, 'Рецепты'], [2, 'Завтраки'], [3, 'Сырники'], [3, 'Овсянка'], [2, 'Напитки'], [3, 'Латте']];
  const STEPS = [
    { rows: SITE, upto: 1, line: 1, say: '`<h1>` — тема всей страницы. Как название книги на обложке: одно.', term: 'heading level — уровень заголовка' },
    { rows: SITE, upto: 2, line: 2, say: '`<h2>` — раздел внутри темы. «Завтраки» — глава книги.', term: 'section heading — заголовок раздела' },
    { rows: SITE, upto: 4, line: [3, 4], say: 'Два `<h3>` — подразделы «Завтраков». Уровень на один глубже — значит, внутри.', term: 'subheading — подзаголовок' },
    { rows: SITE, upto: 5, line: 5, say: 'Снова `<h2>`: раздел «Завтраки» кончился, начался «Напитки». Закрывающих тегов для разделов не нужно — их задают уровни.', term: 'document outline — план документа' },
    { rows: SITE, upto: 6, line: 6, say: 'План готов: по заголовкам понятно, что где. Так страницу читают Google и экранные чтецы для незрячих.', term: 'screen reader — экранный чтец' },
    { rows: [[1, 'Рецепты'], [2, 'Завтраки'], [3, 'Сырники'], [3, 'Овсянка'], [1, 'Напитки'], [3, 'Латте']], upto: 6, line: 5, bad: 4, say: 'Ошибка: второй `<h1>`. У страницы стало две главные темы — план рассыпался.', term: 'one h1 per page — один h1 на страницу' },
    { rows: [[1, 'Рецепты'], [2, 'Завтраки'], [3, 'Сырники'], [3, 'Овсянка'], [2, 'Напитки'], [4, 'Латте']], upto: 6, line: 6, bad: 5, say: 'Ошибка: после `<h2>` сразу `<h4>` — «потому что мельче». Уровень пропущен. Размер меняют в CSS (урок 5), а не тегом.', term: 'skipped level — пропуск уровня' },
  ];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Открыть <b>index.html</b> в браузере двойным кликом', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 3, title: 'Контент: заголовки, ссылки, картинки',
    materials: {
      joint: { title: 'Вместе: меню кофейни', files: ['index.html'] },
      solo: { title: 'Самостоятельно: страница книги', files: ['index.html'] },
      homework: { title: 'Домашнее задание: страница рецепта', files: ['index.html'] },
    },
    platform: {
      homework: `«Страница рецепта»

Верстаем рецепт сырников: заголовки по уровням, фото с осмысленным alt, список ингредиентов с вложенным списком, нумерованные шаги приготовления, подраздел «Совет» и ссылки на видео и на почту автора.

Как делать:
1. Скачайте homework.zip и распакуйте. Фото syrniki.svg уже в папке.
2. Откройте папку в VS Code, а index.html — в браузере.
3. Каркас документа готов (урок 2). Код пишем внутри body, под каждым шагом ТЗ.
4. После каждого шага: Ctrl+S → F5 → сверьте страницу по «Проверьте:».

Что нужно сделать (6 шагов):
• заголовок h1 и картинка с alt;
• ингредиенты: ul с вложенным списком;
• приготовление: ol из четырёх шагов;
• подраздел h3 «Совет»;
• ссылки: видео в новой вкладке и mailto;
• план страницы — заголовки без пропуска уровней.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Контент<br><span>страницы</span>',
      sub: 'Заголовки по уровням, ссылки на другие сайты, телефон и почту, картинки с описанием и списки — из этого состоит почти любая страница.',
      pills: ['h1–h6', 'a href', 'target', 'tel: · mailto:', 'img src', 'alt', 'ul · ol · li'],
      caption: 'index.html → браузер',
      html: '<div class="sk-cover"><code><span class="token keyword">&lt;h2&gt;</span>Напитки<span class="token keyword">&lt;/h2&gt;</span></code><code><span class="token keyword">&lt;ul&gt;&lt;li&gt;</span>Латте<span class="token keyword">&lt;/li&gt;&lt;/ul&gt;</span></code><code><span class="token keyword">&lt;a</span> <span class="token method">href</span><span class="token operator">=</span><span class="token string">"tel:…"</span><span class="token keyword">&gt;</span>Позвонить<span class="token keyword">&lt;/a&gt;</span></code>'
        + '<div class="sk-cover-arrow">↓ браузер рисует</div><div class="sk-cover-page"><b style="font-size:28px">Напитки</b><span>• Латте</span><span style="color:#1a56c9;text-decoration:underline">Позвонить</span></div></div>',
    },
    end: {
      h1: 'План — заголовками.<br><em>Смысл — тегами.</em>',
      p: 'Один h1, уровни без пропусков. Ссылка — a с href, в новой вкладке — target="_blank" и rel="noopener". Картинка — img с src и alt. Списки: ul — без порядка, ol — по шагам, внутри только li.',
      tags: ['<h1>…<h6>', '<a href="…">', 'target="_blank"', '<img src alt>', '<ul> · <ol> · <li>'],
      next: 'Семантика и пути: header, nav, main, section, footer — и ссылки между своими страницами и папками.',
    },

    page: {
      img: {
        zoom: 1.6,
        steps: [
          { code: '<h2>Хит недели</h2>\n<img src="latte.svg" alt="Латте с сердечком">', html: img('<h2>Хит недели</h2><img src="latte.svg" alt="Латте с сердечком">'), line: 2, sel: 'img', label: '`<img>` — картинка из файла `src`. Одиночный тег: закрывать нечего.', term: 'image — изображение' },
          { code: '<h2>Хит недели</h2>\n<img src="latte.svg" alt="Латте с сердечком"\n     width="160">', html: img('<h2>Хит недели</h2><img src="latte.svg" alt="Латте с сердечком" width="160">'), line: 3, sel: 'img', label: '`width="160"` — ширина в пикселях. Высота подстроится сама, пропорции сохранятся.', term: 'width — ширина' },
          { code: '<h2>Хит недели</h2>\n<img src="late.svg" alt="Латте с сердечком"\n     width="160">', html: '<h2>Хит недели</h2><img src="late.svg" alt="Латте с сердечком" width="160">', line: 2, label: 'Опечатка в `src` — файла нет. Браузер показал значок и текст из `alt`. Так alt спасает страницу.', term: 'alt text — альтернативный текст' },
          { code: '<h2>Хит недели</h2>\n<a href="https://2gis.kg">\n  <img src="latte.svg" alt="Латте на карте"\n       width="160">\n</a>', html: img('<h2>Хит недели</h2><a href="https://2gis.kg"><img src="latte.svg" alt="Латте на карте" width="160"></a>'), line: [2, 5], sel: 'a', label: 'Картинку можно положить в ссылку — тогда кликается картинка. Вложенность, как на уроке 1.', term: 'image link — картинка-ссылка' },
        ],
      },
      lists: {
        zoom: 2, sayRight: true,
        steps: [
          { code: '<ul>\n  <li>Американо</li>\n  <li>Латте</li>\n  <li>Какао</li>\n</ul>', line: [1, 5], sel: 'ul', label: '`<ul>` — список без порядка: точки-маркеры. Каждый пункт — `<li>`.', term: 'unordered list — маркированный список' },
          { code: '<ol>\n  <li>Выберите напиток</li>\n  <li>Скажите имя</li>\n  <li>Заберите заказ</li>\n</ol>', line: [1, 5], sel: 'ol', label: '`<ol>` — нумерованный: порядок важен. Номера браузер ставит сам.', term: 'ordered list — нумерованный список' },
          { code: '<ul>\n  <li>Кофе</li>\n  <li>Чай:\n    <ul>\n      <li>зелёный</li>\n      <li>чёрный</li>\n    </ul>\n  </li>\n</ul>', line: [4, 7], sel: 'ul ul', label: 'Вложенный список — ВНУТРИ `<li>`, перед `</li>`. Маркеры сменились, отступ больше.', term: 'nested list — вложенный список' },
          { code: '<ul>\n  <li>Кофе</li>\n  <li>Чай</li>\n</ul>\n<p>Всё — с собой!</p>', line: 5, sel: 'p', label: 'Обычный текст — после списка, в `<p>`. Внутри ul и ol — только li.', term: 'list item — пункт списка' },
        ],
      },
    },

    views: {
      // Заголовки слева → справа «как выглядит» и «план страницы» с ошибками уровней
      outline(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const rows = t.rows.slice(0, t.upto);
        const code = t.rows.map(([lv, txt]) => '<h' + lv + '>' + txt + '</h' + lv + '>').join('\n');
        const look = rows.map(([lv, txt], k) => '<div class="hx-look l' + lv + (k === t.bad ? ' bad' : '') + '">' + h.esc(txt) + '</div>').join('');
        const plan = rows.map(([lv, txt], k) => '<div class="hx-row' + (k === t.bad ? ' bad' : '') + (k === rows.length - 1 && t.bad === undefined ? ' now' : '') + '" style="--l:' + (lv - 1) + '"><b>h' + lv + '</b><span>' + h.esc(txt) + '</span>' + (k === t.bad ? '<i>' + (lv === 1 ? 'второй h1' : 'пропуск уровня') + '</i>' : '') + '</div>').join('');
        return '<div class="pair hx-pair"><div class="pane left"><div class="pane-heading"><span>index.html</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(code, { lang: 'html', active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right hx-right"><div class="hx-col"><span class="caps">как выглядит</span><div class="hx-page">' + look + '</div></div>'
          + '<div class="hx-col"><span class="caps">план страницы</span><div class="hx-plan">' + plan + '</div></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что не так?', cols: 4,
        items: [['<img src="a.png">', "", ""], ['<a>Меню</a>', "", ""], ['<ul><p>Чай</p>', "", ""], ['<h2> → <h4>', "", ""],
          ['<h1> × 2', "", ""], ['<img></img>', "", ""], ['href="tel:…"', "", ""], ['<ol><li>…', "", ""]],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: "" },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 2</em>', lead: 'Документ кофейни.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<!doctype html>\n<html lang="ru">\n<head>\n  <meta charset="UTF-8">\n  <title>Утро · меню</title>\n</head>\n<body>\n  <h1>Кофейня Утро</h1>\n</body>\n</html>', question: 'Что будет во вкладке браузера?', choices: ['Утро · меню', 'Кофейня Утро', 'index.html', 'ru'], correct: -1,
        explain: "", notes: "" },
      { type: 'theory', tag: 'заголовки', section: 'Заголовки', title: 'Заголовки <em>h1–h6</em>', lead: 'Уровни заголовков — это план страницы, а не размер шрифта.', minutes: 4, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<h1>Рецепты</h1>          <!-- тема страницы -->\n<h2>Завтраки</h2>         <!-- раздел -->\n<h3>Сырники</h3>          <!-- подраздел -->\n<p>Творог, яйцо, мука.</p>\n<h3>Овсянка</h3>\n<h2>Напитки</h2>          <!-- новый раздел -->',
        items: [['Шесть уровней', 'h1 — самый важный, h6 — самый мелкий. Обычно хватает h1–h3.', 'heading — заголовок'], ['Один h1', 'Главная тема страницы. По нему Google понимает, о чём сайт.', 'h1 — главный заголовок'], ['Без пропусков', 'После h2 — h3, а не h4. Размер поменяем в CSS, уровень — это смысл.', 'heading hierarchy — иерархия заголовков']],
        notes: "" },
      { type: 'outline', tag: 'план страницы', section: 'Заголовки', title: 'Заголовки — <em>оглавление</em>', lead: 'Слева код, справа — как выглядит и какой план видит браузер.', minutes: 6, steps: 7, notes: "" },
      { type: 'theory', tag: 'ссылки', section: 'Ссылки', title: 'Ссылка: <em>a href</em>', lead: 'Тег a — «якорь». Без href это просто текст.', minutes: 4, lang: 'html', file: 'index.html',
        code: '<a href="https://2gis.kg">Мы на карте</a>\n\n<a href="https://2gis.kg"\n   target="_blank" rel="noopener">\n  Карта в новой вкладке\n</a>\n\n<a href="tel:+996700112233">Позвонить</a>\n<a href="mailto:hi@utro.kg">Написать</a>',
        items: [['href', 'Куда ведёт ссылка: адрес сайта целиком, с `https://`.', 'hyperlink — гиперссылка'], ['Новая вкладка', '`target="_blank"` открывает новую вкладку. Добавляем `rel="noopener"` — так безопаснее.', 'target — где открыть'], ['tel: и mailto:', 'Звонок с телефона и письмо в почтовой программе. Пишем без пробелов.', 'URL scheme — схема адреса']],
        notes: "" },
      { type: 'quiz', tag: 'проверка', section: 'Ссылки', title: 'Куда <em>откроется</em>?', lead: 'Хотим, чтобы карта открылась, а наш сайт остался.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<a href="https://2gis.kg">Мы на карте</a>', question: 'Что добавить в открывающий тег?', choices: ['target="_blank" rel="noopener"', 'href="_blank"', 'new="tab"', 'Ничего, так и откроется'], correct: -1,
        explain: "", notes: "" },
      { type: 'theory', tag: 'картинки', section: 'Картинки', title: 'Картинка: <em>img src alt</em>', lead: 'Одиночный тег. Всё о картинке — в атрибутах.', minutes: 4, lang: 'html', file: 'index.html',
        code: '<img src="latte.svg"\n     alt="Латте с сердечком на пенке"\n     width="320">\n\n<!-- src — файл картинки\n     alt — что на ней (словами)\n     width — ширина в пикселях -->',
        items: [['src', 'Путь к файлу. Если картинка рядом с index.html — просто имя: `latte.svg`.', 'source — источник'], ['alt', 'Описание словами. Его читают незрячие, его видно, если картинка не загрузилась, по нему ищет Google.', 'alt text — альтернативный текст'], ['width', 'Ширина в пикселях, без «px». Высота подстроится сама.', 'width — ширина']],
        notes: "" },
      { type: 'page', demo: 'img', tag: 'картинка по шагам', section: 'Картинки', title: 'Картинка <em>в деле</em>', lead: 'Меняем атрибуты — смотрим результат.', minutes: 4, notes: "" },
      { type: 'theory', tag: 'списки', section: 'Списки', title: 'Списки: <em>ul, ol, li</em>', lead: 'Меню, шаги рецепта, навигация — всё это списки.', minutes: 3, lang: 'html', file: 'index.html',
        code: '<ul>                    <!-- без порядка -->\n  <li>Американо</li>\n  <li>Латте</li>\n</ul>\n\n<ol>                    <!-- по порядку -->\n  <li>Выберите напиток</li>\n  <li>Заберите заказ</li>\n</ol>',
        items: [['ul', 'Маркированный: порядок не важен. Меню, ингредиенты, ссылки.', 'unordered list — маркированный список'], ['ol', 'Нумерованный: порядок важен. Шаги, рейтинг, инструкция.', 'ordered list — нумерованный список'], ['li', 'Пункт списка. Прямо внутри ul и ol — только li.', 'list item — пункт списка']],
        notes: "" },
      { type: 'page', demo: 'lists', tag: 'списки по шагам', section: 'Списки', title: 'Списки <em>в деле</em>', lead: 'ul, ol и список в списке.', minutes: 4, notes: "" },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Хотели меню из трёх пунктов.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<ul>\n  <li>Американо</li>\n  <p>Латте</p>\n  <li>Какао\n</ul>', question: 'Сколько ошибок?', choices: ['Две: p внутри ul и незакрытый li', 'Одна: незакрытый li', 'Ни одной', 'Одна: нужен ol'], correct: -1,
        explain: "", notes: "" },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Найди <em>ошибку</em>', lead: 'Что не так с каждым кусочком? Два — без ошибок.', minutes: 4, notes: "" },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему контент <em>сломан</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: "" },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню кофейни</em>', lead: 'Заголовки, картинка, два списка и ссылки — настоящая страница меню.', minutes: 35, notes: "" },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>страница книги</em>', lead: 'Обложка, описание и список магазинов со ссылками.', minutes: 15, notes: "" },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: "" },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: "" },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают страницу в домашке.', minutes: 2, notes: "" },
      { type: 'end', section: 'Итог', minutes: 1, notes: "" },
    ],

    bugs: [
      { title: 'Картинка без описания', problem: 'Картинка не загрузилась — и на её месте пусто, а программа для незрячих молчит.', ask: 'Чего не хватает у картинки?', task: 'Если картинка не загрузилась, видно, что на ней.', got: 'Пустое место, чтец экрана молчит.', lang: 'html', bad: '<img src="latte.svg">', good: "", why: "" },
      { title: 'Картинка не видна', problem: 'Хотели картинку латте, а на странице значок и текст «Латте».', ask: 'Почему браузер не нашёл картинку?', task: 'Картинка латте.', got: 'Вместо картинки — значок и текст «Латте».', lang: 'html', bad: '<img src="late.svg" alt="Латте">\n<!-- на странице: значок и «Латте» -->', good: "", why: "" },
      { title: 'Ссылка ведёт не туда', problem: 'Хотели ссылку на сайт 2ГИС, а открывается «страница не найдена» на нашем же сайте.', ask: 'Почему ссылка ведёт к нам, а не на 2ГИС?', task: 'Ссылка открывает сайт 2ГИС.', got: 'Открывается «страница не найдена» на нашем же сайте.', lang: 'html', bad: '<a href="2gis.kg">Карта</a>\n<!-- ведёт на 2gis.kg внутри нашего сайта -->', good: "", why: "" },
      { title: 'Заголовки не по порядку', problem: 'Раздел «Напитки» и подраздел «Латте» выглядят нормально, но для поисковиков структура сломана.', ask: 'Что не так с уровнями заголовков?', task: 'Раздел «Напитки» и подраздел «Латте».', got: 'Выглядит нормально, но порядок заголовков сломан для поисковиков и чтецов.', lang: 'html', bad: '<h2>Напитки</h2>\n<h4>Латте</h4>', good: "", why: "" },
      { title: 'Пункт без маркера', problem: 'Хотели два пункта с маркерами, а «Американо» без маркера и прилип к списку.', ask: 'Почему у первого пункта нет маркера?', task: 'Два пункта списка с маркерами.', got: '«Американо» без маркера, прилип к списку.', lang: 'html', bad: '<ul>\n  Американо\n  <li>Латте</li>\n</ul>', good: "", why: "" },
      { title: 'Подсписок отдельно', problem: 'Хотели «зелёный» как подпункт «Чай», а подсписок висит отдельно.', ask: 'Где должен стоять вложенный список?', task: '«зелёный» — подпункт под «Чай».', got: 'Подсписок висит отдельно от пункта «Чай».', lang: 'html', bad: '<ul>\n  <li>Чай</li>\n  <ul><li>зелёный</li></ul>\n</ul>', good: "", why: "" },
    ],

    practice: {
      joint: {
        title: 'Меню кофейни', files: 'index.html · latte.svg', flow: FLOW, tip: 'Каркас документа готов (урок 2). В <b>index.html</b> внутри body — только ТЗ в комментариях. Картинка — рядом.',
        tasks: [
          ['Главный заголовок', '<h1>', 'урок 1: один h1'],
          ['Фото', '<img src alt width>', 'НОВОЕ: картинка'],
          ['Напитки', '<h2> + <ul><li>', 'НОВОЕ: маркированный'],
          ['Как заказать', '<ol><li>', 'НОВОЕ: нумерованный'],
          ['Контакты', 'tel: · target="_blank"', 'НОВОЕ: ссылки'],
          ['План', 'h1 → h2', 'НОВОЕ: уровни'],
        ],
      },
      solo: {
        title: 'Страница книги', files: 'index.html · cover.svg', flow: FLOW, tip: 'Обложка cover.svg уже в папке. Всё по ТЗ в комментариях.',
        tasks: [
          ['Название и обложка', '<h1> · <img>', 'alt — что на картинке'],
          ['О книге', '<h2> · <p> · <em>', 'урок 1'],
          ['Где купить', '<ul><li><a>', 'ссылка в пункте'],
          ['План', 'h1 → h2', 'без пропусков'],
        ],
      },
    },

    glossary: [
      ['Заголовок', 'heading', '«хединг», «аш-один»', '<h1>…<h6>'],
      ['Иерархия заголовков', 'heading hierarchy', '«уровни»', 'h1 → h2 → h3'],
      ['Ссылка', 'link / anchor', '«ссылка», «линк»', '<a href="…">'],
      ['Адрес ссылки', 'href', '«хреф»', 'href="https://…"'],
      ['Новая вкладка', 'target="_blank"', '«бланк»', 'target="_blank"'],
      ['Без доступа к нам', 'rel="noopener"', '«ноуопенер»', 'rel="noopener"'],
      ['Изображение', 'image', '«картинка», «имг»', '<img>'],
      ['Источник', 'src (source)', '«сорс»', 'src="latte.svg"'],
      ['Альтернативный текст', 'alt text', '«альт»', 'alt="Латте…"'],
      ['Маркированный список', 'unordered list', '«ю-эль»', '<ul>'],
      ['Нумерованный список', 'ordered list', '«о-эль»', '<ol>'],
      ['Пункт списка', 'list item', '«ли»', '<li>'],
      ['Вложенный список', 'nested list', '«вложенный»', '<li>…<ul>'],
      ['Экранный чтец', 'screen reader', '«скринридер»', 'читает alt'],
    ],

    summary: [
      ['Заголовки', 'h1–h6', ['Один `<h1>` — тема страницы.', 'Уровни без пропусков: h2 → h3.', 'Уровень — смысл, размер — CSS.']],
      ['Ссылка', 'a href', ['`<a href="https://…">текст</a>`.', 'Без href — не ссылка.', 'Чужой сайт — с `https://`.']],
      ['Новая вкладка', 'target · rel', ['`target="_blank"` — новая вкладка.', 'Вместе с `rel="noopener"`.', '`tel:` — звонок, `mailto:` — письмо.']],
      ['Картинка', 'img', ['`<img src="…" alt="…">` — одиночный.', '`alt` — что на картинке, словами.', '`width="320"` — без «px».']],
      ['Списки', 'ul · ol · li', ['`ul` — без порядка, `ol` — по шагам.', 'Внутри — только `li`.', 'Номера и точки ставит браузер.']],
      ['Вложенный список', 'nested list', ['Внутри `<li>`, перед `</li>`.', 'Маркеры и отступ меняются сами.', 'Закрываем всё по правилу урока 1.']],
    ],
    exceptions: [
      'Два `<h1>` на странице — плана нет. h1 один.',
      '`<h2>` → `<h4>` — пропуск уровня. Размер меняют в CSS.',
      '`<a>` без href — просто текст, не ссылка.',
      '`href="2gis.kg"` без `https://` ведёт на файл внутри нашего сайта.',
      '`target="_blank"` — вместе с `rel="noopener"`.',
      '`<img>` без alt — плохо для незрячих и при ошибке загрузки.',
      'alt — не «картинка», а что на ней: «Латте с сердечком».',
      '`<img></img>` — лишнее: img одиночный, как br.',
      'Внутри ul/ol — только li; текст и p — в li или после списка.',
      'Вложенный ul — внутри li, а не рядом с ним.',
    ],
  };
})();
