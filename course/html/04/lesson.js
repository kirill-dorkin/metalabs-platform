/* HTML&CSS #4. Семантика и пути — header, nav, main, section, footer и ссылки между своими файлами. */
(() => {
  // Свой вид «Маршрут по папкам»: откуда ссылаемся, куда ведёт путь
  const FILES = [['site', 0, 'dir'], ['index.html', 1], ['menu.html', 1], ['img', 1, 'dir'], ['latte.svg', 2], ['pages', 1, 'dir'], ['about.html', 2], ['team.html', 2]];
  const PATHS = '<!-- из index.html -->\n<a href="menu.html">\n<img src="img/latte.svg">\n<a href="pages/about.html">\n<!-- из pages/about.html -->\n<a href="../index.html">\n<img src="../img/latte.svg">\n<a href="team.html">\n<img src="img/latte.svg">';
  const STEPS = [
    { line: 2, here: 1, go: [0, 2], route: ['site/', 'menu.html'], say: 'Файл рядом, в той же папке — путь это просто имя: `menu.html`.', term: 'relative path — относительный путь' },
    { line: 3, here: 1, go: [0, 3, 4], route: ['site/', 'img/', 'latte.svg'], say: 'Файл в папке — имя папки, слеш, имя файла: `img/latte.svg`. Спускаемся вниз.', term: 'folder — папка' },
    { line: 4, here: 1, go: [0, 5, 6], route: ['site/', 'pages/', 'about.html'], say: 'Так же к странице в папке pages: `pages/about.html`.', term: 'subfolder — вложенная папка' },
    { line: 6, here: 6, go: [5, 0, 1], route: ['pages/', '../ → site/', 'index.html'], say: 'Мы в `pages/about.html`. Главная — уровнем выше: `../` — «выйти из папки».', term: '../ — родительская папка' },
    { line: 7, here: 6, go: [5, 0, 3, 4], route: ['pages/', '../ → site/', 'img/', 'latte.svg'], say: 'Вверх и снова вниз: `../img/latte.svg`. Путь всегда считается от файла, где стоит ссылка.', term: 'path — путь к файлу' },
    { line: 8, here: 6, go: [5, 7], route: ['pages/', 'team.html'], say: '`team.html` лежит рядом с about.html, в той же папке pages — снова просто имя.', term: 'same folder — та же папка' },
    { line: 9, here: 6, go: [5], miss: 'pages/img/latte.svg', route: ['pages/', 'img/ ?'], say: 'Ошибка: из pages путь `img/latte.svg` ищет папку img ВНУТРИ pages. Её нет — картинка не загрузится.', term: '404 — файл не найден' },
  ];
  const REGIONS = 'body{font:600 15px/1.3 Inter,sans-serif}header,nav,main,section,footer,div{display:block;position:relative;border:2px dashed #9aa0ad;border-radius:8px;padding:20px 10px 8px;margin:6px 0}'
    + 'header::before,nav::before,main::before,section::before,footer::before,div::before{position:absolute;top:2px;left:8px;font:700 11px monospace;color:#6b6f7b}'
    + 'header::before{content:"header"}nav::before{content:"nav"}main::before{content:"main"}section::before{content:"section"}footer::before{content:"footer"}div::before{content:"div";color:#c8364a}h1{margin:0;font-size:22px}';
  const SOUP = '<div>\n  <h1>Кофейня Утро</h1>\n  <div>Главная · Меню</div>\n</div>\n<div>\n  <div>О нас</div>\n  <div>Хит недели</div>\n</div>\n<div>© 2026</div>';
  const SEM = '<header>\n  <h1>Кофейня Утро</h1>\n  <nav>Главная · Меню</nav>\n</header>\n<main>\n  <section>О нас</section>\n  <section>Хит недели</section>\n</main>\n<footer>© 2026</footer>';
  const FLOW = ['Распаковать ZIP, открыть ВСЮ папку в <b>VS Code</b>', 'Открыть <b>index.html</b> в браузере двойным кликом', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 4, title: 'Семантика и пути',
    materials: {
      joint: { title: 'Вместе: сайт кофейни из двух страниц', files: ['index.html', 'menu.html'] },
      solo: { title: 'Самостоятельно: из div — в семантику', files: ['index.html'] },
      homework: { title: 'Домашнее задание: сайт-портфолио', files: ['index.html', 'pages/contacts.html'] },
    },
    platform: {
      homework: `«Сайт-портфолио»

Делаем сайт из двух страниц: главная в корне папки и страница контактов в папке pages, фото — в папке img. Размечаем страницы смысловыми тегами (header, nav, main, section, footer) и связываем их ссылками с правильными относительными путями — в том числе с ../ из вложенной папки.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте в VS Code всю папку homework.
2. index.html откройте в браузере. ТЗ — в комментариях index.html.
3. После каждого шага: Ctrl+S → F5 → сверьте страницу по «Проверьте:». Прокликайте меню на обеих страницах.

Что нужно сделать (6 шагов):
• шапка с меню из двух ссылок;
• main с двумя разделами: фото и навыки;
• подвал;
• страница контактов в папке pages с путями через ../;
• ни одной битой ссылки и картинки;
• структура страницы в F12 → Elements.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Смысл<br><span>и пути</span>',
      sub: 'Теги, которые объясняют браузеру и поисковику, где шапка, меню и главное. И пути: как связать страницы и картинки из разных папок.',
      pills: ['div', 'header', 'nav', 'main', 'section', 'footer', 'img/…', '../'],
      caption: 'site/',
      html: '<div class="sk-cover"><code><span class="token keyword">&lt;header&gt;</span> шапка</code><code><span class="token keyword">&lt;nav&gt;</span> меню</code><code><span class="token keyword">&lt;main&gt;</span> главное</code><code><span class="token keyword">&lt;footer&gt;</span> подвал</code><code><span class="token method">src</span><span class="token operator">=</span><span class="token string">"../img/latte.svg"</span></code></div>',
    },
    end: {
      h1: 'Смысл — тегами.<br><em>Путь — от файла.</em>',
      p: 'header, nav, main, section, footer выглядят как div, но говорят, что это за часть страницы. Путь считается от файла, где стоит ссылка: имя — рядом, папка/имя — вниз, ../ — вверх.',
      tags: ['<header> · <nav>', '<main> · <section>', '<footer>', 'img/latte.svg', '../index.html'],
      next: 'Знакомство с CSS: подключаем style.css, первые правила, цвета и шрифты. Страницы наконец станут красивыми.',
    },

    page: {
      regions: {
        zoom: 1.05, sayRight: true, heading: 'КАК ВИДИТ БРАУЗЕР',
        steps: [
          { code: SOUP, css: REGIONS, label: 'Всё на div — для браузера одинаковые коробки. Где шапка, где меню? Не понять.', term: 'div — блок без смысла' },
          { code: SEM, line: [1, 9], label: 'Те же коробки, но теги говорят смысл. Выглядит так же — CSS не изменился.', term: 'semantic HTML — смысловая разметка' },
          { code: SEM, line: 3, sel: 'nav', label: '`<nav>` — главное меню сайта. Экранный чтец позволит сразу к нему перейти.', term: 'navigation — навигация' },
          { code: SEM, line: [5, 8], sel: 'main', label: '`<main>` — главное содержимое. Один на страницу. Внутри — разделы `<section>`.', term: 'main content — основное содержимое' },
        ],
      },
    },

    views: {
      // Дерево папок: «вы здесь» → маршрут → найденный файл или «нет такого»
      route(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const target = t.miss ? -1 : t.go[t.go.length - 1];
        const nodes = FILES.map(([name, d, dir], k) => '<div class="fp-node' + (dir ? ' dir' : '') + (k === t.here ? ' here' : '') + (k === target ? ' hit' : '') + (t.go.includes(k) && k !== target && k !== t.here ? ' pass' : '') + '" style="--d:' + d + '"><span>' + (dir ? '📁 ' + name + '/' : name) + '</span>' + (k === t.here ? '<i>вы здесь</i>' : k === target ? '<i>нашли ✓</i>' : '') + '</div>'
          + (t.miss && name === 'pages' ? '<div class="fp-node miss" style="--d:2"><span>📁 img/ ?</span><i>нет такой папки ✗</i></div>' : '')).join('');
        const route = t.route.map((r) => '<span>' + h.esc(r) + '</span>').join('<b>→</b>');
        return '<div class="pair fp-pair"><div class="pane left"><div class="pane-heading"><span>пути в ссылках</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(PATHS, { lang: 'html', caption: 'пути', active: [t.line] }) + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div><div class="fp-route' + (t.miss ? ' bad' : '') + '"><span class="caps">маршрут</span>' + route + '</div><div class="fp-tree">' + nodes + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'путь или тег?', cols: 4,
        items: [['к pages/b.html', 'b.html', 'string'], ['к index.html', '../index.html', 'string'], ['к img/x.svg', '../img/x.svg', 'string'], ['src="img/x.svg"', 'ищет pages/img — 404', 'error'],
          ['<div> × 20', 'нет смысла', 'error'], ['меню сайта', '<nav>', 'element'], ['© и контакты', '<footer>', 'element'], ['main × 2', 'main один', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'Урок связывает страницы в сайт. Сначала смысловые теги, потом пути — главная боль новичков (битые картинки). План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 3</em>', lead: 'Ссылка на карту.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<a href="2gis.kg">Мы на карте</a>', question: 'Почему клик даёт ошибку «файл не найден»?', choices: ['Нет https:// — браузер ищет файл рядом', 'Нет target', 'Нет alt', 'a нельзя писать в p'], correct: 0,
        explain: 'Адрес без протокола — это ПУТЬ к файлу нашего сайта. Сегодня разберёмся, как работают такие пути.', notes: 'Подводка к теме путей: «2gis.kg» браузер понял как имя файла рядом с index.html.' },
      { type: 'theory', tag: 'семантика', section: 'Семантика', title: 'div и <em>смысловые теги</em>', lead: 'div — коробка без смысла. Смысловые теги — коробки с подписью.', minutes: 4, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<header>        <!-- шапка: логотип, меню -->\n  <nav>…</nav>   <!-- главное меню -->\n</header>\n<main>          <!-- главное, один -->\n  <section>…</section>  <!-- раздел с h2 -->\n  <section>…</section>\n</main>\n<footer>…</footer>  <!-- подвал -->',
        items: [['div', 'Блок-контейнер без смысла. Нужен для оформления, когда подходящего тега нет.', 'division — блок'], ['Смысловые теги', 'header, nav, main, section, footer — выглядят как div, но объясняют роль части.', 'semantic tags — семантические теги'], ['Зачем', 'Google лучше понимает сайт, экранный чтец прыгает к меню и главному, коду проще читаться.', 'accessibility — доступность']],
        notes: 'Аналогия: div — коробки без надписей при переезде. Семантика — подписанные коробки «кухня», «книги». Внутри то же, но разбирать в разы проще.' },
      { type: 'page', demo: 'regions', tag: 'div или смысл', section: 'Семантика', title: 'Выглядит так же — <em>значит другое</em>', lead: 'Пунктирные рамки показывают коробки, как их видит браузер.', minutes: 4, notes: 'Рамки и подписи — только для демо, на настоящей странице их нет. Покажите вживую: в F12 → Elements теги видны как есть.' },
      { type: 'cards', tag: 'пять тегов', section: 'Семантика', title: 'Пять <em>смысловых тегов</em>', lead: 'Почти любая страница собирается из них.', minutes: 3,
        cards: [['<header>', 'шапка', 'h1 · nav', 'Логотип, название, меню. Обычно сверху.', 'вверху', '#c2531d'], ['<nav>', 'навигация', 'a · a · a', 'Главные ссылки по сайту.', 'меню', '#1d7fb8'], ['<main>', 'главное', 'section × 2', 'Уникальный контент страницы. Один.', 'один', '#3f8a12'], ['<section>', 'раздел', 'h2 · p · img', 'Тематическая часть с заголовком.', 'с h2', '#7b45d6'], ['<footer>', 'подвал', '© · tel:', 'Контакты, копирайт, ссылки.', 'внизу', '#c8364a']],
        notes: 'Есть и другие: article (самостоятельная статья, карточка), aside (боковая колонка). Пока хватит пяти.' },
      { type: 'theory', tag: 'пути', section: 'Пути', title: 'Путь — <em>от файла</em>', lead: 'Относительный путь отсчитывается от файла, в котором стоит ссылка.', minutes: 4, lang: 'html', file: 'index.html',
        code: '<a href="menu.html">           <!-- рядом -->\n<img src="img/latte.svg">      <!-- вниз -->\n<a href="../index.html">       <!-- вверх -->\n\n<a href="https://2gis.kg">    <!-- чужой сайт -->',
        items: [['Рядом', 'Просто имя файла: `menu.html`.', 'same folder — та же папка'], ['Вниз и вверх', '`папка/файл` — зайти в папку. `../` — выйти на уровень выше.', 'relative path — относительный путь'], ['Абсолютный', 'Полный адрес с `https://` — для чужих сайтов.', 'absolute URL — абсолютный адрес']],
        notes: 'Слеш в путях — всегда прямой /, даже на Windows. Пути, начинающиеся с / (от корня сайта), на компьютере без сервера не работают — пока не используем.' },
      { type: 'route', tag: 'маршрут по папкам', section: 'Пути', title: 'Куда ведёт <em>путь</em>?', lead: 'Слева пути из ссылок, справа — папки сайта и маршрут.', minutes: 7, steps: 7, notes: 'Перед каждым шагом спрашивайте: «где мы сейчас и куда идём?». Шаг 7 — самая частая ошибка домашки: скопировали код с главной во вложенную папку и не поправили пути.' },
      { type: 'quiz', tag: 'проверка', section: 'Пути', title: 'Путь из <em>папки</em>', lead: 'Страница pages/team.html. Нужна картинка img/latte.svg из корня сайта.', minutes: 2, lang: 'html', file: 'pages/team.html',
        code: 'site/\n  img/latte.svg\n  pages/team.html   ← мы здесь', question: 'Какой src?', choices: ['../img/latte.svg', 'img/latte.svg', 'latte.svg', 'pages/img/latte.svg'], correct: 0,
        explain: 'Из pages сначала выходим наверх `../`, потом заходим в img.', notes: '' },
      { type: 'theory', tag: 'имена и регистр', section: 'Пути', title: 'Почему <em>не грузится</em>?', lead: 'Три причины битых картинок и ссылок.', minutes: 3, lang: 'html', file: 'index.html',
        code: '<!-- ✗ регистр -->\n<img src="img/Latte.svg">\n<!-- ✗ обратный слеш -->\n<img src="img\\latte.svg">\n<!-- ✗ нет такой папки -->\n<img src="images/latte.svg">\n<!-- ✓ -->\n<img src="img/latte.svg">',
        items: [['Регистр', '`Latte.svg` и `latte.svg` — разные файлы на сервере. Имена — строчными.', 'case sensitive — чувствителен к регистру'], ['Слеш', 'Только прямой `/`. Обратный `\\` — привычка Windows, в вебе не работает.', 'slash — слеш'], ['Проверка', 'F12 → Console: красная строка 404 с путём. Сравните путь с папками.', '404 Not Found — не найдено']],
        notes: 'На Windows локально Latte.svg может открыться, а после публикации (урок 15) — сломается. Поэтому сразу привыкаем к точным именам.' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Страница кофейни.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<header>\n  <h1>Кофейня Утро</h1>\n</header>\n<main>Меню</main>\n<main>Контакты</main>\n<div>© 2026</div>', question: 'Что поправить?', choices: ['Один main с двумя section; подвал — footer', 'Header нельзя без nav', 'h1 должен быть в main', 'Всё верно'], correct: 0,
        explain: '`<main>` — один на страницу, части — `<section>`. Подвал с копирайтом — `<footer>`, а не безликий div.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Путь или <em>тег</em>?', lead: 'Верхний ряд: мы в pages/a.html. Нижний: какой тег нужен.', minutes: 4, notes: 'Сначала пусть ответят вслух. На ошибочных карточках — объяснить, почему.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему сайт <em>развалился</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Каждый раз спрашивайте: «от какого файла считаем путь?».' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>сайт кофейни</em>', lead: 'Две страницы, папка с картинкой, меню на обеих страницах.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Откройте в VS Code всю папку joint — видно index.html, menu.html и img.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>из div в смысл</em>', lead: 'Страница на одних div — замените их на смысловые теги и почините картинку.', minutes: 15, notes: 'Подсказка для застрявших: «что это за часть страницы — шапка, меню, главное, подвал?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают сайт в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: портфолио из двух страниц с папками pages и img. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Картинка не нашлась', problem: 'Страница about.html лежит в папке pages. На ней хотели картинку латте, а картинка битая.', ask: 'Почему путь не находит файл?', task: 'На странице pages/about.html — картинка латте.', got: 'Битая картинка.', lang: 'html', bad: '<!-- pages/about.html -->\n<img src="img/latte.svg">', good: '<!-- pages/about.html -->\n<img src="../img/latte.svg">', why: 'Путь считается от файла со ссылкой. Из pages нужно сначала выйти наверх: `../`.' },
      { title: 'Работает не у всех', problem: 'На вашем компьютере картинка видна, а на сервере — битая.', ask: 'Сравните имя в коде и имя файла. В чём разница?', task: 'Картинка видна у всех.', got: 'У вас видно, а на сервере — битая картинка.', lang: 'html', bad: '<img src="img/Latte.svg">\n<!-- файл: img/latte.svg -->', good: '<img src="img/latte.svg">', why: 'На сервере `Latte.svg` и `latte.svg` — разные файлы. Имена пишем строчными и копируем точно.' },
      { title: 'Ссылка не открывается', problem: 'Хотели открыть страницу «О нас», а браузер пишет «файл не найден».', ask: 'Что не так в адресе ссылки?', task: 'Ссылка «О нас» открывает страницу.', got: '«Файл не найден».', lang: 'html', bad: '<a href="pages\\about.html">О нас</a>', good: '<a href="pages/about.html">О нас</a>', why: 'В адресах — только прямой слеш `/`. Обратный — путь Windows, браузер его не поймёт.' },
      { title: 'Картинка только у меня', problem: 'У вас картинка видна, а у всех, кто открыл сайт, — битая.', ask: 'Почему путь работает только у вас?', task: 'Картинка видна у всех, кто откроет сайт.', got: 'На вашем компьютере видно, у остальных — битая.', lang: 'html', bad: '<img src="C:/Users/Aibek/site/img/a.svg">', good: '<img src="img/a.svg">', why: 'Путь с диска работает только на вашем компьютере. У всех остальных — битая картинка. Пути — относительные.' },
      { title: 'Два главных блока', problem: 'Страница выглядит нормально, но разметка неверная.', ask: 'Сколько main может быть на странице и что взять вместо второго?', task: 'Страница с одним главным содержимым и разделами.', got: 'Выглядит нормально, но разметка неверная: главное у страницы одно.', lang: 'html', bad: '<main>Меню</main>\n<main>Контакты</main>', good: '<main>\n  <section>Меню</section>\n  <section>Контакты</section>\n</main>', why: 'main — один на страницу. Части главного — section.' },
      { title: 'Меню без смысла', problem: 'Ссылки на месте, но браузер и программы для незрячих не понимают, что это меню сайта.', ask: 'Какой тег нужен вместо div?', task: 'Главное меню сайта.', got: 'Ссылки на месте, но браузер и чтец не понимают, что это меню.', lang: 'html', bad: '<div>\n  <a href="index.html">Главная</a>\n  <a href="menu.html">Меню</a>\n</div>', good: '<nav>\n  <a href="index.html">Главная</a>\n  <a href="menu.html">Меню</a>\n</nav>', why: 'Главные ссылки сайта — в `<nav>`. Выглядит так же, но браузер и чтец понимают: это меню.' },
    ],

    practice: {
      joint: {
        title: 'Сайт кофейни', files: 'index.html · menu.html · img/', flow: FLOW, tip: 'Каркасы обеих страниц готовы. ТЗ — в комментариях <b>index.html</b>, шаг 4 — для menu.html.',
        tasks: [
          ['Шапка и меню', '<header> · <nav>', 'урок 3: ссылки'],
          ['Главное', '<main> · <section>', 'НОВОЕ: семантика'],
          ['Картинка из папки', 'img/latte.svg', 'НОВОЕ: путь вниз'],
          ['Подвал', '<footer>', 'НОВОЕ: footer'],
          ['Вторая страница', 'menu.html', 'НОВОЕ: связь страниц'],
          ['Ссылки живые', 'прокликать', 'битых: 0'],
        ],
      },
      solo: {
        title: 'Из div — в семантику', files: 'index.html · prices.html · img/', flow: FLOW, tip: 'Страница уже свёрстана на div. Меняем теги и путь к картинке, текст не трогаем.',
        tasks: [
          ['Шапка', 'div → header', 'что это за часть?'],
          ['Меню', 'div → nav', 'ссылки по сайту'],
          ['Главное', 'div → main, section', 'разделы с h2'],
          ['Картинка', 'src → img/…', 'файл в папке'],
          ['Подвал', 'div → footer', 'div: 0'],
        ],
      },
    },

    glossary: [
      ['Блок без смысла', 'div', '«див»', '<div>'],
      ['Смысловая разметка', 'semantic HTML', '«семантика»', '<main>'],
      ['Шапка', 'header', '«хедер»', '<header>'],
      ['Навигация', 'nav', '«нав»', '<nav>'],
      ['Основное содержимое', 'main', '«мейн»', '<main>'],
      ['Раздел', 'section', '«секция»', '<section>'],
      ['Подвал', 'footer', '«футер»', '<footer>'],
      ['Доступность', 'accessibility (a11y)', '«а-одиннадцать-уай»', 'экранный чтец'],
      ['Относительный путь', 'relative path', '«относительный»', 'img/latte.svg'],
      ['Абсолютный адрес', 'absolute URL', '«абсолютный»', 'https://2gis.kg'],
      ['Родительская папка', 'parent directory', '«точка-точка»', '../'],
      ['Корень сайта', 'root', '«корень»', 'site/'],
      ['Не найдено', '404 Not Found', '«четыреста четыре»', 'битая картинка'],
      ['Чувствителен к регистру', 'case sensitive', '«регистр»', 'Latte ≠ latte'],
    ],

    summary: [
      ['div', 'division', ['Блок без смысла.', 'Для оформления, когда нет тега по смыслу.', 'Не заменяет header, nav, main…']],
      ['Смысловые теги', 'semantic tags', ['`header` — шапка, `nav` — меню.', '`main` — главное (один), `section` — раздел.', '`footer` — подвал.']],
      ['Зачем семантика', 'accessibility · SEO', ['Поисковик понимает структуру.', 'Экранный чтец прыгает к меню и главному.', 'Код легче читать команде.']],
      ['Пути', 'relative paths', ['Рядом — `menu.html`.', 'Вниз — `img/latte.svg`.', 'Вверх — `../index.html`.']],
      ['От какого файла', 'base', ['Путь считают от файла со ссылкой.', 'Скопировали код в pages — проверьте ../.', 'Чужой сайт — с `https://`.']],
      ['Имена файлов', 'file naming', ['Строчные, латиница, дефис.', 'Только прямой слеш `/`.', '404 в F12 → Console — путь неверный.']],
    ],
    exceptions: [
      'header, nav, main выглядят как div — разница в смысле, не в виде.',
      '`<main>` один на страницу; части — `<section>`.',
      'Путь считается от файла, где стоит ссылка, а не от главной.',
      'Из папки pages путь `img/a.svg` ищет pages/img — нужен `../img/a.svg`.',
      '`Latte.svg` ≠ `latte.svg`: на сервере регистр важен.',
      'Только прямой слеш: `img/a.svg`, не `img\\a.svg`.',
      'Путь с диска `C:/Users/...` работает только у вас.',
      'Без `https://` адрес считается файлом нашего сайта.',
      'Скопировали шапку на другую страницу — проверьте пути в меню.',
      'Открывайте в VS Code всю папку проекта, а не один файл.',
    ],
  };
})();
