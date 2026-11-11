/* HTML&CSS #10. Flexbox + Grid — grid-template-columns, fr, repeat, gap, span; когда flex, когда grid. */
(() => {
  // Свой вид «Сетка по линиям»: колонки подписаны размерами, над ними — номера линий
  const STEPS = [
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    200px 200px 200px;\n}', line: [3, 4], cols: '200px 200px 200px', tracks: ['200px', '200px', '200px'], say: 'Сетка из трёх колонок по 200px. Элементы сами раскладываются по ячейкам слева направо, строка за строкой.', term: 'grid track — колонка (дорожка) сетки' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    1fr 1fr 1fr;\n}', line: 4, cols: '1fr 1fr 1fr', tracks: ['1fr', '1fr', '1fr'], say: '`fr` — доля свободного места. Три по 1fr — три равные колонки на всю ширину.', term: 'fr — доля (fraction)' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    2fr 1fr;\n}', line: 4, cols: '2fr 1fr', tracks: ['2fr', '1fr'], say: '`2fr 1fr` — первая колонка вдвое шире второй. Так делают «контент и сайдбар».', term: 'proportion — пропорция' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    repeat(3, 1fr);\n  gap: 16px;\n}', line: [4, 5], cols: 'repeat(3, 1fr)', gap: 16, tracks: ['1fr', '1fr', '1fr'], say: '`repeat(3, 1fr)` — то же, что 1fr 1fr 1fr, короче. `gap` — промежутки между колонками и строками.', term: 'repeat — повтор' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    repeat(3, 1fr);\n  gap: 16px;\n}\n.wide { grid-column: span 2; }', line: 7, cols: 'repeat(3, 1fr)', gap: 16, tracks: ['1fr', '1fr', '1fr'], wide: 0, say: '`grid-column: span 2` — элемент занимает две колонки. Остальные обтекают.', term: 'span — растянуть на N колонок' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    repeat(3, 1fr);\n  gap: 16px;\n}\n.full { grid-column: 1 / -1; }', line: 7, cols: 'repeat(3, 1fr)', gap: 16, tracks: ['1fr', '1fr', '1fr'], full: 3, say: 'Линии сетки пронумерованы: 1, 2, 3, 4. `1 / -1` — от первой линии до последней: вся ширина.', term: 'grid line — линия сетки' },
    { compare: true, code: '.list {        /* flex */\n  display: flex;\n  flex-wrap: wrap;\n}\n.list > * { flex: 1 1 150px; }\n.grid {        /* grid */\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}', line: [], say: 'Пять карточек: во flex последняя растянулась на всю строку, grid держит ровные колонки. Ряд — flex, сетка — grid.', term: 'layout choice — выбор раскладки' },
  ];
  const NAMES = ['Ремонт', 'Экран', 'Батарея', 'Чистка', 'Диагностика', 'Стекло'];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги — в <b>style.css</b>; F12 → кнопка grid', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];
  const PAGE_HTML = '<div class="g"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b><b>6</b></div>';
  const PAGE_BASE = '.g{display:grid;gap:10px}.g b{padding:18px 10px;background:#8cb6c0;color:#12313a;border-radius:8px;text-align:center}';

  window.LESSON = {
    track: 'html', n: 10, title: 'Flexbox + Grid',
    materials: {
      joint: { title: 'Вместе: сетка услуг сервис-центра', files: ['style.css', 'index.html'] },
      solo: { title: 'Самостоятельно: галерея фотографа', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: сетка услуг', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Сетка услуг»

Страница клининговой компании: шапка на flex, карточки услуг в сетке из трёх колонок, акция на всю ширину и подвал из четырёх колонок с разной шириной. Тренируем grid-template-columns, fr, repeat, gap, span и линии сетки — и выбор между flex и grid.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере. HTML готов, все шаги — в style.css.
3. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». В F12 → Elements кнопка «grid» рисует линии сетки.

Что нужно сделать (5 шагов):
• шапка на flex;
• сетка услуг из трёх колонок;
• акция на всю ширину;
• подвал из четырёх колонок;
• пропорции колонок через fr.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Ряд — flex.<br><span>Сетка — grid</span>',
      sub: 'Grid раскладывает элементы по колонкам и строкам сразу. Колонки задаём одной строкой, растягиваем карточки на несколько ячеек и выбираем, где flex, а где grid.',
      pills: ['display: grid', 'grid-template-columns', 'fr', 'repeat', 'gap', 'span', '1 / -1'],
      caption: 'grid',
      html: '<div class="gr-cover"><span class="w">span 2</span><span>1fr</span><span>1fr</span><span>1fr</span><span>1fr</span><span class="f">1 / -1</span></div>',
    },
    end: {
      h1: 'Колонки — одной<br><em>строкой.</em>',
      p: 'display: grid и grid-template-columns задают сетку. fr делит свободное место, repeat сокращает запись, gap ставит промежутки. span растягивает элемент на несколько колонок, 1 / -1 — на всю ширину. Ряд — flex, сетка — grid.',
      tags: ['display: grid', 'repeat(3, 1fr)', 'gap: 20px', 'grid-column: span 2', '1 / -1'],
      next: 'Позиционирование: relative, absolute, fixed и sticky — плашки «Хит» на карточках и липкое меню.',
    },

    page: {
      columns: {
        zoom: 1.5, sayRight: true, heading: 'СЕТКА',
        steps: [
          { lang: 'css', file: 'style.css', html: PAGE_HTML, css: PAGE_BASE + '.g{grid-template-columns:100px 100px}', code: '.g {\n  display: grid;\n  grid-template-columns:\n    100px 100px;\n}', line: 4, label: 'Две колонки по 100px — остальное место пустует.', term: 'px tracks — фиксированные колонки' },
          { css: PAGE_BASE + '.g{grid-template-columns:1fr 1fr}', code: '.g {\n  display: grid;\n  grid-template-columns:\n    1fr 1fr;\n}', line: 4, label: '1fr 1fr — две равные колонки на всю ширину.', term: 'fr — доля' },
          { css: PAGE_BASE + '.g{grid-template-columns:200px 1fr}', code: '.g {\n  display: grid;\n  grid-template-columns:\n    200px 1fr;\n}', line: 4, label: 'Смешиваем: 200px фиксированы, 1fr — всё остальное. Так строят «меню + контент».', term: 'mixed tracks — смешанные колонки' },
          { css: PAGE_BASE + '.g{grid-template-columns:repeat(3,1fr)}', code: '.g {\n  display: grid;\n  grid-template-columns:\n    repeat(3, 1fr);\n}', line: 4, label: 'repeat(3, 1fr) — три равные колонки. Шесть элементов — две строки.', term: 'repeat — повтор' },
        ],
      },
    },

    views: {
      // Живая сетка: подписи колонок совпадают с треками, над ними номера линий
      grid(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        let right;
        if (t.compare) {
          const cards = (n) => NAMES.slice(0, 5).map((x) => '<span class="gr-item">' + x + '</span>').join('');
          right = '<div class="gr-compare"><span class="caps">flex + wrap</span><div class="gr-box" style="display:flex;flex-wrap:wrap;gap:12px">' + cards().replace(/class="gr-item"/g, 'class="gr-item" style="flex:1 1 150px"') + '</div>'
            + '<span class="caps">grid · repeat(3, 1fr)</span><div class="gr-box" style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px">' + cards() + '</div></div>';
        } else {
          const gap = (t.gap || 0) + 'px';
          const cols = t.cols.replace('repeat(3, 1fr)', 'repeat(3,1fr)');
          const lines = '<div class="gr-lines" style="grid-template-columns:' + cols + ';column-gap:' + gap + '">' + t.tracks.map((tr, k) => '<div class="gr-track"><i>' + (k + 1) + '</i><b>' + tr + '</b>' + (k === t.tracks.length - 1 ? '<i class="last">' + (k + 2) + '</i>' : '') + '</div>').join('') + '</div>';
          const items = NAMES.map((x, k) => '<span class="gr-item' + (k === t.wide ? ' wide' : '') + (k === t.full ? ' full' : '') + '" style="' + (k === t.wide ? 'grid-column:span 2' : k === t.full ? 'grid-column:1 / -1' : '') + '">' + x + (k === t.wide ? ' · span 2' : k === t.full ? ' · 1 / -1' : '') + '</span>').join('');
          right = '<div class="gr-stage">' + lines + '<div class="gr-box" style="display:grid;grid-template-columns:' + cols + ';gap:' + gap + '">' + items + '</div></div>';
        }
        return '<div class="pair gr-pair"><div class="pane left"><div class="pane-heading"><span>style.css</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.code, { lang: 'css', active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right">' + right + '</div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'сколько колонок?', cols: 4,
        items: [['1fr 1fr 1fr', '3 равные', 'number'], ['2fr 1fr', '2: широкая и узкая', 'number'], ['repeat(4, 1fr)', '4 равные', 'number'], ['200px 1fr', '2: меню и контент', 'number'],
          ['span 2', 'две колонки', 'string'], ['1 / -1', 'вся ширина', 'string'], ['лого ↔ меню', 'flex', 'element'], ['каталог 3×3', 'grid', 'element']],
      },
    },

    slides: [
      { self: "Сегодня — Grid, второй главный инструмент раскладки после Flexbox. Flex выстраивает элементы в один ряд или столбик, а Grid — сразу в колонки и строки, как таблицу.\n\nПлан: как включить сетку и задать колонки, единица `fr` и `repeat`, как растянуть элемент на несколько ячеек и когда брать flex, а когда grid. В конце — две практики и тест.", type: 'cover', section: 'Начало', minutes: 2, notes: 'Grid — второй главный инструмент раскладки. Урок строим на сравнении с flex: что удобнее для каждой задачи. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { self: "Разминка по прошлому уроку: три карточки во flex-контейнере, у каждой `flex: 1`. Они встают в ряд и делят ширину поровну.\n\nА если карточек семь и нужны ровные колонки по три в ряд? Flex с этим справляется плохо — для этого и нужна сетка.", type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 9</em>', lead: 'Три карточки услуг во flex-контейнере.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.services {\n  display: flex;\n  gap: 24px;\n}\n.service {\n  flex: 1;\n}', question: 'Что сделают карточки?', choices: ['Встанут в ряд и поделят ширину поровну', 'Встанут столбиком', 'Будут по 1px', 'Перенесутся на новые строки'], correct: 0,
        explain: 'flex: 1 — делят свободное место поровну. А если карточек 7 и нужны ровные колонки по 3 в ряд? Сегодня — grid.', notes: '' },
      { self: "Сетку включают у родителя: `display: grid`, как и flex. Работает она на прямых детей.\n\n`grid-template-columns` задаёт колонки: их размеры через пробел. `repeat(3, 1fr)` — три равные колонки. Строки появляются сами: 7 карточек встанут как 3 + 3 + 1.\n\n`gap` — промежутки между колонками и строками. Совет: в F12 → Elements у grid-контейнера есть кнопка «grid» — она рисует на странице линии сетки.", type: 'theory', tag: 'grid', section: 'Grid', title: 'Сетка: <em>display: grid</em>', lead: 'Колонки задаём у контейнера — элементы сами встают по ячейкам.', minutes: 4, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 24px;\n}\n/* 7 карточек → 3 + 3 + 1, колонки ровные */',
        items: [['Контейнер', '`display: grid` — у родителя, как и flex. Работает на прямых детей.', 'grid container — грид-контейнер'], ['Колонки', '`grid-template-columns` — размеры колонок через пробел. Строки появятся сами.', 'grid-template-columns — шаблон колонок'], ['gap', 'Промежутки между колонками и строками — как во flex.', 'gap — промежуток']],
        notes: 'В F12 → Elements у grid-контейнера кнопка «grid»: включите — на странице нарисуются линии и номера.' },
      { self: "Сверху — размеры колонок и номера линий между ними, ниже — настоящая сетка. Перед каждым шагом подумайте, что изменится.\n\nОбратите внимание на номера линий: 1, 2, 3… Они пригодятся, чтобы растягивать элементы на несколько колонок. Главный вывод в конце: flex — для ряда, grid — для сетки.", type: 'grid', tag: 'сетка по линиям', section: 'Grid', title: 'Сетка <em>по линиям</em>', lead: 'Сверху — размеры колонок и номера линий. Ниже — настоящая сетка.', minutes: 7, steps: 7, notes: 'Перед шагом 2 спросите: «а если вместо 200px написать 1fr?». Шаг 7 — главный вывод урока: flex для ряда, grid для сетки.' },
      { self: "`fr` — доля свободного места. `1fr 1fr 1fr` — три равные колонки, `2fr 1fr` — первая вдвое шире второй.\n\nВажно: `fr` делит место, которое осталось после промежутков `gap` и колонок фиксированной ширины. Поэтому `1fr` лучше, чем `33%`: проценты не учитывают `gap`, и сетка вылезает за край.\n\n`repeat(4, 1fr)` — короткая запись для четырёх одинаковых колонок. Можно смешивать: `240px 1fr` — меню фиксированной ширины и контент на всё остальное.", type: 'theory', tag: 'fr', section: 'Колонки', title: 'fr и <em>repeat</em>', lead: 'Как описать колонки коротко и гибко.', minutes: 3, lang: 'css', file: 'style.css',
        code: 'grid-template-columns: 1fr 1fr 1fr;     /* 3 равные */\ngrid-template-columns: repeat(3, 1fr);  /* то же */\ngrid-template-columns: 2fr 1fr;         /* 2 : 1 */\ngrid-template-columns: 240px 1fr;       /* меню + всё */',
        items: [['fr', 'Доля свободного места ПОСЛЕ gap и фиксированных колонок. Поэтому 1fr лучше, чем 33%.', 'fraction — доля'], ['repeat', '`repeat(4, 1fr)` — четыре одинаковые колонки, без повторов в записи.', 'repeat — повтор'], ['Смешивать можно', 'px для меню, fr для контента: `240px 1fr`.', 'track size — размер колонки']],
        notes: 'Почему не 33.33%? Проценты считаются от ширины без учёта gap — сетка вылезет. fr учитывает gap сам.' },
      { self: "Шесть элементов, меняется только `grid-template-columns`. Перед каждым вариантом угадайте, сколько получится колонок и сколько строк.", type: 'page', demo: 'columns', tag: 'колонки по шагам', section: 'Колонки', title: 'Колонки <em>в деле</em>', lead: 'Шесть элементов, меняем только grid-template-columns.', minutes: 3, notes: 'Пусть угадывают, сколько будет строк.' },
      { self: "Элемент может занять несколько ячеек. Это свойство самого элемента, а не контейнера.\n\n`grid-column: span 2` — растянуть на две колонки от того места, где элемент встал. `grid-row: span 2` — на две строки.\n\n`grid-column: 1 / -1` — от первой линии до последней, то есть на всю ширину сетки. `-1` означает последнюю линию. Так делают баннеры, акции и заголовки разделов.", type: 'theory', tag: 'span', section: 'Растянуть', title: 'span и <em>линии</em>', lead: 'Элемент может занять несколько ячеек.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.service--wide {\n  grid-column: span 2;   /* две колонки */\n}\n.photo--big {\n  grid-column: span 2;\n  grid-row: span 2;      /* и две строки */\n}\n.promo {\n  grid-column: 1 / -1;   /* вся ширина */\n}',
        items: [['span N', 'Растянуть на N колонок (или строк) от того места, где элемент встал.', 'span — охват'], ['Линии', 'Между колонками — линии с номерами 1, 2, 3… `-1` — последняя линия.', 'grid line — линия сетки'], ['1 / -1', 'От первой до последней линии: баннер, акция, заголовок раздела.', 'full width — вся ширина']],
        notes: 'grid-column — свойство ЭЛЕМЕНТА, а не контейнера.' },
      { self: "Flex и grid обычно работают вместе в одном проекте. Вопрос только в том, что для чего.\n\nFlex — одна ось, ряд или столбик: шапка, меню, кнопки, содержимое карточки. Grid — две оси, колонки и строки сразу: каталог, галерея, каркас страницы.\n\nНормально, когда каркас страницы на grid, а внутри ячеек — flex. Простое правило: ровные колонки — grid, остальное — flex.", type: 'theory', tag: 'flex или grid', section: 'Выбор', title: 'flex или <em>grid</em>?', lead: 'Оба — в каждом проекте. Вопрос — для чего.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.header { display: flex; }  /* ряд: лого ↔ меню */\n.nav    { display: flex; }  /* ряд ссылок */\n.cards  { display: grid; }  /* сетка 3×N */\n.layout { display: grid; }  /* меню + контент */\n.card   { display: flex;    /* внутри карточки */\n          flex-direction: column; }',
        items: [['flex — одна ось', 'Ряд или столбик: шапка, меню, кнопки, внутренности карточки.', 'one-dimensional — одномерный'], ['grid — две оси', 'Колонки и строки сразу: каталог, галерея, каркас страницы.', 'two-dimensional — двумерный'], ['Вместе', 'Сетка страницы на grid, внутри ячеек — flex. Это нормально.', 'nesting — вложенность']],
        notes: 'Простое правило для начала: «ровные колонки — grid, остальное — flex».' },
      { self: "Проверьте себя: 8 карточек в три колонки, но первая занимает две ячейки. Посчитайте, сколько всего ячеек займут карточки и сколько получится строк.", type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Сколько <em>строк</em>?', lead: '8 карточек в сетке.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.cards {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 20px;\n}\n.cards .card:first-child {\n  grid-column: span 2;\n}', question: 'Сколько строк получится?', choices: ['3', '2', '4', '8'], correct: 0,
        explain: 'Первая карточка занимает 2 ячейки: всего 9 ячеек → 3 строки по 3.', notes: '' },
      { self: "Проверьте себя: хотели три равные колонки с промежутками 24px, а сетка вылезает вправо. Подумайте, сколько получается в сумме: три колонки по 33% плюс два промежутка.", type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Хотели три равные колонки с промежутками 24px.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.services {\n  display: grid;\n  grid-template-columns: 33% 33% 33%;\n  gap: 24px;\n}\n/* сетка вылезает вправо */', question: 'Как исправить?', choices: ['repeat(3, 1fr) — fr учитывает gap', 'Убрать gap', 'Написать 30%', 'Добавить flex-wrap'], correct: 0,
        explain: '99% ширины + 48px промежутков больше 100%. fr делит место, которое осталось после gap.', notes: '' },
      { self: "Закрепление. Верхний ряд карточек — сколько колонок получится, нижний — что значит запись или что выбрать: flex или grid. Ответьте сами, потом откройте.", type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Колонки и <em>выбор</em>', lead: 'Верхний ряд — сколько колонок. Нижний — что это значит или что выбрать.', minutes: 3, notes: '' },
      { self: "Шесть типичных ошибок с сеткой. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление. Совет: в F12 включайте кнопку «grid» — по линиям сразу видно, что не так.", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему сетка <em>не та</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Включайте кнопку grid в F12 — по линиям сразу видно, что не так.' },
      { self: "В классе эту практику делают вместе с преподавателем. Сделайте её сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Все шаги — в `style.css`: задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 в браузере → сделайте то, что написано в строке «Проверьте:» этого шага. Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>сетка услуг</em>', lead: 'Каркас «меню + контент», сетка услуг, широкая карточка и галерея.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Все шаги — в style.css.' },
      { self: "Самостоятельная практика: галерея в три колонки, широкое фото и кнопка на всю ширину. Перед каждым шагом спросите себя: здесь нужен `span` или линии `1 / -1`?\n\nПосле каждого шага проверяйте результат по строке «Проверьте:».", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>галерея</em>', lead: 'Три колонки, широкое фото и кнопка на всю ширину.', minutes: 15, notes: 'Подсказка: «span или линии?».' },
      { self: "Словарь урока: как эти вещи называют по-английски — в документации, в инструментах разработчика и в работе.", type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { self: "Ловушки — на них чаще всего ломается сетка в домашке. Про каждую спросите себя: «почему так?». Если не можете объяснить — вернитесь к слайду с этой темой.", type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают сетку в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { self: "Урок пройден. Осталось два шага: пройдите тест урока — так преподаватель увидит, что тема закрыта, — и сделайте домашнее задание.", type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: сетка услуг клининга и подвал колонками. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Сетка шире экрана', problem: 'Хотели три равные колонки с промежутками, а сетка вылезла за край контейнера.', ask: 'Почему сетка шире контейнера?', task: 'Три равные колонки с промежутками.', got: 'Сетка вылезает за край контейнера.', file: 'style.css', bad: '.services {\n  display: grid;\n  grid-template-columns: 33% 33% 33%;\n  gap: 24px;\n}', good: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 24px;\n}', why: 'Проценты не учитывают gap — сетка шире контейнера. fr делит то, что осталось.' },
      { title: 'Колонок нет', problem: 'Хотели услуги в три колонки, а карточки стоят друг под другом.', ask: 'Почему колонки не появились?', task: 'Услуги в три колонки.', got: 'Карточки друг под другом.', file: 'style.css', bad: '.services {\n  grid-template-columns: repeat(3, 1fr);\n}', good: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}', why: 'Колонки работают только у grid-контейнера.' },
      { title: 'Не растянулась', problem: 'Хотели растянуть карточку «акция» на две колонки, а ничего не изменилось.', ask: 'Кому нужно писать grid-column?', task: 'Карточка «акция» на две колонки.', got: 'Ничего не изменилось.', file: 'style.css', bad: '.services {\n  display: grid;\n  grid-column: span 2;\n}', good: '.service--wide {\n  grid-column: span 2;\n}', why: 'grid-column — свойство элемента сетки. Контейнеру оно ничего не делает.' },
      { title: 'Сетка не применилась', problem: 'Хотели три равные колонки, а колонок нет совсем.', ask: 'Что не так в записи колонок?', task: 'Три равные колонки.', got: 'Колонок нет, всё в одну.', file: 'style.css', bad: '.grid {\n  grid-template-columns: 1fr, 1fr, 1fr;\n}', good: '.grid {\n  grid-template-columns: 1fr 1fr 1fr;\n}', why: 'Размеры колонок — через пробел. С запятыми значение неверное, правило пропускается.' },
      { title: 'Сетка сломалась', problem: 'Хотели промо-блок на всю ширину сетки из трёх колонок, а сетка перекосилась.', ask: 'Почему появилась лишняя колонка?', task: 'Промо-блок на всю ширину сетки из трёх колонок.', got: 'Появилась лишняя колонка, сетка перекосилась.', file: 'style.css', bad: '/* колонок 3 */\n.promo {\n  grid-column: span 4;\n}', good: '.promo {\n  grid-column: 1 / -1;\n}', why: 'span 4 в сетке из трёх колонок создаёт лишнюю неявную колонку — сетка ломается. На всю ширину — 1 / -1.' },
      { title: 'Кнопки растянуты', problem: 'Хотели три кнопки в ряд по размеру текста, а их растянуло на равные колонки.', ask: 'Что лучше взять для ряда кнопок?', task: 'Три кнопки в ряд, каждая по своему тексту.', got: 'Кнопки растянуты на равные колонки.', file: 'style.css', bad: '.actions {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}\n/* кнопки растянуты */', good: '.actions {\n  display: flex;\n  gap: 12px;\n}', why: 'Ряд элементов по их размеру — задача flex. grid растягивает их по колонкам.' },
    ],

    practice: {
      joint: {
        title: 'Сетка услуг сервис-центра', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Все шаги — в <b>style.css</b>. Включите в F12 кнопку grid.',
        tasks: [
          ['Каркас', '220px 1fr', 'НОВОЕ: grid'],
          ['Меню', 'flex · column', 'урок 9'],
          ['Услуги', 'repeat(3, 1fr)', 'НОВОЕ: repeat · fr'],
          ['Широкая', 'span 2', 'НОВОЕ: span'],
          ['Галерея', 'span 2 × span 2', 'НОВОЕ: строки'],
        ],
      },
      solo: {
        title: 'Галерея фотографа', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Все шаги — в style.css.',
        tasks: [
          ['Сетка', 'repeat(3, 1fr)', 'gap'],
          ['Широкое фото', 'span 2', 'две колонки'],
          ['На всю ширину', '1 / -1', 'линии'],
        ],
      },
    },

    glossary: [
      ['Сетка', 'grid', '«грид»', 'display: grid'],
      ['Грид-контейнер', 'grid container', '«контейнер»', '.services'],
      ['Шаблон колонок', 'grid-template-columns', '«темплейт коламнс»', '1fr 1fr'],
      ['Доля', 'fr (fraction)', '«фр»', '1fr'],
      ['Повтор', 'repeat()', '«рипит»', 'repeat(3, 1fr)'],
      ['Колонка сетки', 'grid track', '«трек»', '240px'],
      ['Линия сетки', 'grid line', '«линия»', '1 / -1'],
      ['Ячейка', 'grid cell', '«ячейка»', 'пересечение'],
      ['Охват', 'span', '«спан»', 'span 2'],
      ['Положение по колонкам', 'grid-column', '«грид-колумн»', 'span 2'],
      ['Положение по строкам', 'grid-row', '«грид-роу»', 'span 2'],
      ['Промежуток', 'gap', '«гэп»', '24px'],
      ['Одномерный', 'one-dimensional', '«одна ось»', 'flex'],
      ['Двумерный', 'two-dimensional', '«две оси»', 'grid'],
    ],

    summary: [
      ['Сетка', 'grid', ['`display: grid` — у родителя.', 'Колонки — `grid-template-columns`.', 'Строки появляются сами.']],
      ['fr', 'fraction', ['Доля свободного места.', 'Учитывает gap — лучше процентов.', 'Можно с px: `240px 1fr`.']],
      ['repeat', 'repeat()', ['`repeat(3, 1fr)` = `1fr 1fr 1fr`.', 'Размеры — через пробел.', '`gap` — между ячейками.']],
      ['span', 'охват', ['`grid-column: span 2` — две колонки.', '`grid-row: span 2` — две строки.', 'Свойства элемента, не контейнера.']],
      ['Линии', 'grid lines', ['Нумерация с 1.', '`-1` — последняя линия.', '`1 / -1` — на всю ширину.']],
      ['Выбор', 'flex или grid', ['Ряд или столбик — flex.', 'Ровные колонки и строки — grid.', 'Вместе: сетка grid, внутри flex.']],
    ],
    exceptions: [
      'Без `display: grid` колонки не работают.',
      'Колонки через пробел, без запятых.',
      '33% × 3 + gap > 100% — сетка вылезает. Используйте fr.',
      'grid-column и grid-row — у элемента, а не у контейнера.',
      'span больше числа колонок ломает сетку → `1 / -1`.',
      'Нумерация линий начинается с 1; колонок 3 — линий 4.',
      'Элементы раскладываются по порядку в HTML: слева направо, сверху вниз.',
      'Ряд кнопок по их размеру — flex, не grid.',
      'flex-wrap растягивает последнюю строку, grid — нет.',
      'grid тоже работает только на прямых детей.',
    ],
  };
})();
