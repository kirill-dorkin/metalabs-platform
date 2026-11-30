/* HTML&CSS #10. Flexbox и Grid: сетка, fr, repeat, span и выбор между flex и grid.
   Переделан 27.11 по образцу TypeScript #1 (docs/STANDARD.md §2.6.0): цели и главное для итога, две разминки голосованием по уроку 9,
   «без кода» шаблоном движка (подставка для стаканов кофе), у каждой темы вопрос до объяснения и действие после.
   Свои виды «сетка по линиям» и «колонки по шагам» оставлены внутри тем. Задания практики и домашнее задание прежние. */
(() => {
  // Свой вид «Сетка по линиям»: колонки подписаны размерами, над ними — номера линий
  const STEPS = [
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    200px 200px 200px;\n}', line: [3, 4], cols: '200px 200px 200px', tracks: ['200px', '200px', '200px'], say: 'Сетка из трёх колонок по 200px. Элементы сами раскладываются по ячейкам слева направо, строка за строкой.', term: 'grid track — колонка (дорожка) сетки' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    1fr 1fr 1fr;\n}', line: 4, cols: '1fr 1fr 1fr', tracks: ['1fr', '1fr', '1fr'], say: '`fr`: доля свободного места. Три по 1fr: три равные колонки на всю ширину.', term: 'fr — доля (fraction)' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    2fr 1fr;\n}', line: 4, cols: '2fr 1fr', tracks: ['2fr', '1fr'], say: '`2fr 1fr`: первая колонка вдвое шире второй. Так делают «контент и сайдбар».', term: 'proportion — пропорция' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    repeat(3, 1fr);\n  gap: 16px;\n}', line: [4, 5], cols: 'repeat(3, 1fr)', gap: 16, tracks: ['1fr', '1fr', '1fr'], say: '`repeat(3, 1fr)`: то же, что 1fr 1fr 1fr, короче. `gap`: промежутки между колонками и строками.', term: 'repeat — повтор' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    repeat(3, 1fr);\n  gap: 16px;\n}\n.wide { grid-column: span 2; }', line: 7, cols: 'repeat(3, 1fr)', gap: 16, tracks: ['1fr', '1fr', '1fr'], wide: 0, say: '`grid-column: span 2`: элемент занимает две колонки. Остальные обтекают.', term: 'span — растянуть на N колонок' },
    { code: '.grid {\n  display: grid;\n  grid-template-columns:\n    repeat(3, 1fr);\n  gap: 16px;\n}\n.full { grid-column: 1 / -1; }', line: 7, cols: 'repeat(3, 1fr)', gap: 16, tracks: ['1fr', '1fr', '1fr'], full: 3, say: 'Линии сетки пронумерованы: 1, 2, 3, 4. `1 / -1`: от первой линии до последней: вся ширина.', term: 'grid line — линия сетки' },
    { compare: true, code: '.list {        /* flex */\n  display: flex;\n  flex-wrap: wrap;\n}\n.list > * { flex: 1 1 150px; }\n.grid {        /* grid */\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}', line: [], say: 'Пять карточек: во flex последняя растянулась на всю строку, grid держит ровные колонки. Ряд: flex, сетка: grid.', term: 'layout choice — выбор раскладки' },
  ];
  const NAMES = ['Ремонт', 'Экран', 'Батарея', 'Чистка', 'Диагностика', 'Стекло'];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги в <b>style.css</b>; F12 → кнопка grid', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];
  const PAGE_HTML = '<div class="g"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b><b>6</b></div>';
  const PAGE_BASE = '.g{display:grid;gap:10px}.g b{padding:18px 10px;background:#8cb6c0;color:#12313a;border-radius:8px;text-align:center}';

  window.LESSON = {
    track: 'html', n: 10, title: 'Flexbox + Grid', standard: 2,
    materials: {
      joint: { title: 'Практика: сетка услуг сервис-центра', files: ['style.css', 'index.html'] },
      solo: { title: 'Дополнительно: галерея фотографа', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: сетка услуг', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Сетка услуг»

Страница клининговой компании: шапка на flex, карточки услуг в сетке из трёх колонок, акция на всю ширину и подвал из четырёх колонок с разной шириной. Тренируем grid-template-columns, fr, repeat, gap, span и линии сетки: и выбор между flex и grid.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html: в браузере. HTML готов, все шаги: в style.css.
3. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». В F12 → Elements кнопка «grid» рисует линии сетки.

Что нужно сделать (5 шагов):
• шапка на flex;
• сетка услуг из трёх колонок;
• акция на всю ширину;
• подвал из четырёх колонок;
• пропорции колонок через fr.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Ряд это flex.<br><span>Сетка это grid</span>',
      sub: 'Сетка из колонок и строк: каталог, галерея, каркас страницы. И как выбрать между flex и grid.',
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Собрать сетку из колонок', 'grid', '`grid-template-columns` задаёт колонки, а строки появятся сами'],
        ['Задать колонкам доли ширины', 'fr', '`1fr` это доля свободного места, `repeat(3, 1fr)` три равные колонки'],
        ['Растянуть элемент на несколько колонок', 'place', '`grid-column: span 2` на две колонки, `1 / -1` на всю ширину'],
        ['Выбрать flex или grid для задачи', 'choice', 'Ряд или столбик это flex, ровные колонки и строки это grid'],
      ],
    },
    end: {
      next: 'Позиционирование: relative, absolute, fixed и sticky. Плашки «Хит» на карточках и липкое меню.',
    },

    page: {
      columns: {
        zoom: 1.5,
        sayRight: true,
        heading: 'СЕТКА',
        steps: [
          {
            lang: 'css',
            file: 'style.css',
            html: '<div class="g"><b>1</b><b>2</b><b>3</b><b>4</b><b>5</b><b>6</b></div>',
            css: '.g{display:grid;gap:10px}.g b{padding:18px 10px;background:#8cb6c0;color:#12313a;border-radius:8px;text-align:center}.g{grid-template-columns:100px 100px}',
            code: '.g {\n  display: grid;\n  grid-template-columns:\n    100px 100px;\n}',
            line: 4,
            label: 'Две колонки по 100px: остальное место пустует.',
            term: 'px tracks — фиксированные колонки',
          },
          {
            css: '.g{display:grid;gap:10px}.g b{padding:18px 10px;background:#8cb6c0;color:#12313a;border-radius:8px;text-align:center}.g{grid-template-columns:1fr 1fr}',
            code: '.g {\n  display: grid;\n  grid-template-columns:\n    1fr 1fr;\n}',
            line: 4,
            label: '1fr 1fr: две равные колонки на всю ширину.',
            term: 'fr — доля',
          },
          {
            css: '.g{display:grid;gap:10px}.g b{padding:18px 10px;background:#8cb6c0;color:#12313a;border-radius:8px;text-align:center}.g{grid-template-columns:200px 1fr}',
            code: '.g {\n  display: grid;\n  grid-template-columns:\n    200px 1fr;\n}',
            line: 4,
            label: 'Смешиваем: 200px фиксированы, 1fr: всё остальное. Так строят «меню + контент».',
            term: 'mixed tracks — смешанные колонки',
          },
          {
            css: '.g{display:grid;gap:10px}.g b{padding:18px 10px;background:#8cb6c0;color:#12313a;border-radius:8px;text-align:center}.g{grid-template-columns:repeat(3,1fr)}',
            code: '.g {\n  display: grid;\n  grid-template-columns:\n    repeat(3, 1fr);\n}',
            line: 4,
            label: 'repeat(3, 1fr): три равные колонки. Шесть элементов: две строки.',
            term: 'repeat — повтор',
          },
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

    // «Без кода» (шаблон движка scene): шаги с рисунками из библиотеки движка
    scene: {
      main: {
        steps: [
          {
            art: 'stamps',
            label: 'Гнёзда по порядку',
            title: 'ПОДСТАВКА 3 × 2',
            n: 2,
            say: 'В подставке для кофе шесть гнёзд: три в ряду, два ряда. Стаканы ставят по порядку.',
          },
          {
            art: 'stamps',
            label: 'Ряд за рядом',
            title: 'ПОДСТАВКА 3 × 2',
            n: 5,
            say: 'Первый ряд заполнился, и следующий стакан встаёт во второй ряд. Колонки ровные сами.',
          },
          {
            art: 'editor',
            label: 'CSS',
            ok: true,
            lines: ['.cards {', '  display: grid;', '  grid-template-columns:', '    repeat(3, 1fr); }'],
            bad: [4, 4, 18],
            tip: 'три колонки',
            say: 'Grid так же: задали колонки у контейнера, и элементы встают по ячейкам ряд за рядом.',
          },
        ],
        sum: 'Grid это ячейки: задали колонки, элементы встают по ним ряд за рядом.',
        term: 'grid — сетка',
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      cols: {
        prompt: 'сколько колонок?',
        cols: 2,
        lang: 'css',
        items: [
          ['grid-template-columns:\n  1fr 1fr 1fr;', '3 равные', 'number', 'Сколько колонок?', 'Три доли по 1fr: три равные колонки.'],
          ['grid-template-columns:\n  2fr 1fr;', '2: широкая и узкая', 'number', 'Сколько колонок?', 'Две колонки, первая вдвое шире второй.'],
          ['grid-template-columns:\n  repeat(4, 1fr);', '4 равные', 'number', 'Сколько колонок?', 'repeat повторяет 1fr четыре раза.'],
          [
            'grid-template-columns:\n  240px 1fr;',
            '2: меню и контент',
            'number',
            'Сколько колонок?',
            'Первая всегда 240px, вторая забирает всё остальное.',
          ],
        ],
      },
      pick: {
        prompt: 'flex или grid?',
        cols: 3,
        items: [
          ['шапка: лого ↔ меню', 'flex', 'element', 'Flex или grid?', 'Один ряд с раскладкой по краям: flex.'],
          ['каталог 3 × 3', 'grid', 'string', 'Flex или grid?', 'Ровные колонки и строки: grid.'],
          ['кнопки в ряд', 'flex', 'element', 'Flex или grid?', 'Одна ось: flex.'],
          ['галерея фотографий', 'grid', 'string', 'Flex или grid?', 'Ячейки одного размера по двум осям: grid.'],
          ['меню слева и контент', 'grid', 'string', 'Flex или grid?', 'Каркас страницы: колонки 240px и 1fr.'],
          ['содержимое карточки', 'flex', 'element', 'Flex или grid?', 'Картинка, текст и кнопка столбиком: flex.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: Grid. Сетки из колонок и строк: каталог, галерея, каркас страницы. И как выбрать между flex и grid.\n\nНа обложке то, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух 4 пункта «вы сможете». После урока каталог из 9 карточек собирается тремя строками CSS.' },
      { self: 'Разминка по уроку 9: у каждой карточки flex: 1, и они делят ширину поровну.\n\nА если карточек семь и нужны ровные колонки по три в ряд? Flex с этим справляется плохо, для этого и нужна сетка.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>flex: 1</em>', lead: 'Урок 9: три карточки услуг.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.services {\n  display: flex;\n  gap: 24px;\n}\n.service {\n  flex: 1;\n}', question: 'Что сделают карточки?',
        choices: ['Встанут в ряд и поделят ширину', 'Встанут столбиком', 'Сожмутся до 1px', 'Перенесутся на новые строки'], correct: 0,
        explain: 'flex: 1 делит свободное место поровну. А если карточек семь и нужны ровные колонки? Сегодня сетка.', notes: 'Голосование.' },
      { self: 'Разминка по уроку 9: justify-content раскладывает по главной оси, align-items поперёк. Вместе center даёт центр.\n\nСегодня раскладка сразу по двум осям: сетка.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>центр</em>', lead: 'Урок 9: две оси.', minutes: 2, lang: 'css',
        file: 'style.css', code: '.box {\n  display: flex;\n  justify-content: center;\n  align-items: center;\n}', question: 'Где окажется содержимое .box?',
        choices: ['Точно в центре', 'Вверху по центру', 'Слева по центру высоты', 'Внизу справа'], correct: 0,
        explain: 'justify по главной оси, align поперёк: вместе центр. Сегодня управляем двумя осями сразу.', notes: 'Голосование.' },
      { self: 'Grid похож на подставку для стаканов кофе: шесть гнёзд, три в ряду, два ряда. Стаканы ставят по порядку: ряд заполнился, начинается следующий. Колонки ровные сами.\n\nВ CSS так же: задали колонки у контейнера, элементы встают по ячейкам.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Grid: <em>подставка для кофе</em>',
        lead: 'Гнёзда заданы, стаканы встают по порядку.', minutes: 2,
        notes: 'Без кода. Спросите: «куда встанет седьмой стакан?» Во вторую подставку, первый ряд. Так и седьмая карточка встанет в новую строку.' },
      { self: 'Проверьте себя до объяснения: в сетке три колонки, а карточек семь. Как они встанут?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Grid', title: 'Как <em>встанут</em>?', lead: '7 карточек, сетка в 3 колонки.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}\n/* внутри 7 карточек */', question: 'Как встанут карточки?',
        choices: ['3 + 3 + 1', '7 в один ряд', '7 столбиком', '4 + 3'], correct: 0,
        explain: 'Ряд заполняется слева направо, лишние переходят на следующую строку: 3 + 3 + 1. Строки появляются сами.', notes: 'Голосование до объяснения.' },
      { self: 'Сетку включают у родителя: `display: grid`, как и flex. Работает она на прямых детей.\n\n`grid-template-columns` задаёт колонки: их размеры через пробел. Строки появляются сами.\n\n`gap` задаёт промежутки между колонками и строками. В F12 → Elements у grid-контейнера есть кнопка grid: она рисует линии сетки прямо на странице.',
        id: 'grid', focus: [[2, 2], [3, 3], [4, 4]], type: 'theory', tag: 'тема 1 из 4', section: 'Grid', title: 'Сетка: <em>display: grid</em>',
        lead: 'Колонки у контейнера, элементы встают по ячейкам.', minutes: 3, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 24px;\n}\n/* 7 карточек: 3 + 3 + 1, колонки ровные */',
        items: [['display: grid', 'Включает сетку у контейнера. Работает на прямых детей.', 'grid container — грид-контейнер'], ['Колонки', '`grid-template-columns`: размеры колонок через пробел.', 'grid-template-columns — шаблон колонок'], ['Строки сами', 'Элементы встают по ячейкам ряд за рядом. `gap` промежутки.', 'implicit rows — строки по ходу']],
        notes: 'Покажите в F12 кнопку grid у контейнера: на странице появятся линии и номера.' },
      { self: 'Пройдите сетку по шагам: сверху размеры колонок и номера линий между ними, ниже настоящая сетка. Перед каждым шагом подумайте, что изменится.\n\nНомера линий 1, 2, 3 пригодятся, чтобы растягивать элементы.',
        type: 'grid', id: 'lines', tag: 'сетка по линиям', section: 'Grid', title: 'Сетка <em>по линиям</em>', lead: 'Сверху размеры колонок и номера линий.',
        minutes: 4, steps: 7, notes: 'Перед шагом 2 спросите: «а если вместо 200px написать 1fr?» Шаг 7 главный вывод: flex для ряда, grid для сетки.' },
      { self: 'Попробуйте сами: сетка услуг в три равные колонки с промежутком 24px.\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски',
        section: 'Grid', title: 'Сетка <em>услуг</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'css',
        file: 'style.css', code: [['задача', '/* сетка услуг:\n   три равные колонки,\n   промежуток 24px */']], task: 'Что вписать вместо каждого ___?',
        how: '.services {\n  display: ___;\n  grid-template-columns: repeat(3, 1fr);\n  ___: 24px;\n}',
        answer: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 24px;\n}',
        lines: [['grid', 'включает сетку у контейнера.'], ['gap', 'промежутки между колонками и строками.']],
        notes: 'Доп. вопрос: «колонки через запятую сработают?» Нет: размеры колонок пишут через пробел.' },
      { self: 'Это ещё не объясняли. Подумайте над каждой карточкой и только потом откройте её: под ответом объяснение.\n\nДля каждой записи скажите, сколько получится колонок и какой они ширины.',
        type: 'guess', demo: 'cols', tag: 'как думаете', section: 'Колонки', title: 'Сколько <em>колонок</em>?',
        lead: 'Четыре записи колонок. Сначала свой ответ.', minutes: 2, notes: 'fr ещё не объясняли: пусть догадаются по записи.' },
      { self: '`fr` это доля свободного места. `1fr 1fr 1fr` три равные колонки, `2fr 1fr` первая вдвое шире второй.\n\n`fr` делит место, которое осталось после `gap`, поэтому `1fr` лучше, чем `33%`: проценты промежутки не учитывают, и сетка вылезает за край.\n\n`repeat(4, 1fr)` короткая запись четырёх одинаковых колонок.',
        id: 'fr', focus: [[1, 2], [3, 3], [4, 4]], type: 'theory', tag: 'тема 2 из 4', section: 'Колонки', title: 'fr и <em>repeat</em>',
        lead: 'Колонки коротко и гибко.', minutes: 2, lang: 'css', file: 'style.css',
        code: 'grid-template-columns: 1fr 1fr 1fr;     /* 3 равные */\ngrid-template-columns: repeat(3, 1fr);  /* то же */\ngrid-template-columns: 2fr 1fr;         /* 2 : 1 */\ngrid-template-columns: 240px 1fr;       /* меню + контент */',
        items: [['fr', 'Доля свободного места после gap и колонок в px.', 'fraction — доля'], ['repeat', '`repeat(4, 1fr)`: четыре одинаковые колонки.', 'repeat — повтор'], ['Можно смешивать', '`240px 1fr`: меню фиксированной ширины, контент на остальное.', 'mixed sizes — смешанные размеры']],
        notes: 'Посчитайте на доске 2fr 1fr при 600px свободного места: 400 и 200.' },
      { self: 'Посмотрите по шагам: шесть элементов, меняется только grid-template-columns. Перед каждым вариантом угадайте, сколько получится колонок и строк.',
        type: 'page', demo: 'columns', id: 'columns', tag: 'колонки по шагам', section: 'Колонки', title: 'Колонки <em>в деле</em>',
        lead: 'Меняем только grid-template-columns.', minutes: 2, notes: 'Пусть угадывают, сколько будет строк.' },
      { self: 'Проверьте себя: хотели три равные колонки с промежутками 24px, а сетка вылезает вправо. Сколько получается в сумме: три колонки по 33% и два промежутка?',
        type: 'quiz', vote: true, tag: 'проверка', section: 'Колонки', title: 'Что <em>не так</em>?', lead: 'Три колонки по 33% и gap 24px.', minutes: 2,
        lang: 'css', file: 'style.css',
        code: '.services {\n  display: grid;\n  grid-template-columns: 33% 33% 33%;\n  gap: 24px;\n}\n/* сетка вылезает вправо */', question: 'Как исправить?',
        choices: ['repeat(3, 1fr): fr учитывает gap', 'Убрать промежутки gap', 'Написать по 30%', 'Добавить flex-wrap'], correct: 0,
        explain: '99% ширины и ещё 48px промежутков больше 100%. fr делит место, которое осталось после gap.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: 8 карточек в три колонки, но первая занимает две ячейки. Сколько получится строк?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Растянуть', title: 'Сколько <em>строк</em>?', lead: '8 карточек, первая шире.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.cards {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}\n.card:first-child {\n  grid-column: span 2;\n}',
        question: 'Сколько строк получится?', choices: ['3', '2', '4', '8'], correct: 0,
        explain: 'Первая карточка занимает 2 ячейки: всего 9 ячеек, это 3 строки по 3.', notes: 'Голосование до объяснения.' },
      { self: 'Элемент может занять несколько ячеек. Это свойство самого элемента, а не контейнера.\n\n`grid-column: span 2` растягивает на две колонки от того места, где элемент встал. `grid-row: span 2` на две строки.\n\n`grid-column: 1 / -1` от первой линии до последней, то есть на всю ширину. Так делают баннеры и заголовки разделов.',
        id: 'place', focus: [[1, 3], [4, 7], [8, 10]], type: 'theory', tag: 'тема 3 из 4', section: 'Растянуть', title: 'span и <em>линии</em>',
        lead: 'Элемент на несколько ячеек.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.service--wide {\n  grid-column: span 2;   /* две колонки */\n}\n.photo--big {\n  grid-column: span 2;\n  grid-row: span 2;      /* и две строки */\n}\n.promo {\n  grid-column: 1 / -1;   /* вся ширина */\n}',
        items: [['span 2', 'На две колонки от места, где элемент встал.', 'span — охват'], ['grid-row', 'То же по строкам: `grid-row: span 2`.', 'grid-row — положение по строкам'], ['1 / -1', 'От первой линии до последней: вся ширина.', 'grid lines — линии сетки']],
        notes: '-1 значит последняя линия: так не нужно считать, сколько в сетке колонок.' },
      { self: 'Попробуйте сами: баннер акции должен занять всю ширину сетки, сколько бы в ней ни было колонок.\n\nПотом откройте решение и сравните.',
        type: 'try', tag: 'пропуски', section: 'Растянуть', title: 'Баннер <em>на всю ширину</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'css', file: 'style.css',
        code: [['задача', '/* баннер .promo внутри сетки:\n   от первой линии до последней */']], task: 'Что вписать вместо ___?',
        how: '.promo {\n  grid-column: ___;\n}', answer: '.promo {\n  grid-column: 1 / -1;\n}', lines: [['1 / -1', 'от первой линии до последней: вся ширина.']],
        notes: 'Доп. вопрос: «а span 3?» Сработает, пока колонок три. 1 / -1 работает при любом числе.' },
      { self: 'Это ещё не объясняли. Подумайте над каждой карточкой и только потом откройте её: под ответом объяснение.\n\nДля каждой части страницы решите: удобнее flex или grid.',
        type: 'guess', demo: 'pick', tag: 'как думаете', section: 'Выбор', title: 'Flex или <em>grid</em>?', lead: 'Шесть частей страницы. Сначала свой ответ.',
        minutes: 2, notes: 'Правильных ответов бывает два: главное, чтобы объяснили «одна ось или две».' },
      { self: 'Flex и grid обычно работают вместе в одном проекте.\n\nFlex это одна ось, ряд или столбик: шапка, меню, кнопки, содержимое карточки. Grid это две оси, колонки и строки сразу: каталог, галерея, каркас страницы.\n\nНормально, когда каркас страницы на grid, а внутри ячеек flex.',
        id: 'choice', focus: [[1, 2], [3, 4], [4, 4]], type: 'theory', tag: 'тема 4 из 4', section: 'Выбор', title: 'flex или <em>grid</em>?',
        lead: 'Оба в каждом проекте. Вопрос, для чего.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.header { display: flex; }  /* ряд: лого ↔ меню */\n.nav    { display: flex; }  /* ряд ссылок */\n.cards  { display: grid; }  /* сетка 3×N */\n.layout { display: grid; }  /* меню + контент */',
        items: [['flex', 'Одна ось: ряд или столбик. Шапки, меню, кнопки.', 'one-dimensional — одномерный'], ['grid', 'Две оси: колонки и строки. Каталоги, галереи, каркас.', 'two-dimensional — двумерный'], ['Вместе', 'Каркас на grid, внутри ячеек flex.', 'layout — раскладка']],
        notes: 'Простое правило: ровные колонки это grid, остальное flex.' },
      { self: 'Проверьте себя: на странице шапка с логотипом и меню, а ниже каталог товаров 3 × 3. Что выбрать для каждой части?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Выбор', title: 'Шапка и <em>каталог</em>', lead: 'Лого с меню и каталог 3 × 3.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<header class="header">лого · меню</header>\n<main class="catalog">\n  <!-- 9 карточек товаров -->\n</main>', question: 'Что выбрать?',
        choices: ['Шапке flex, каталогу grid', 'Всему странице flex', 'Всей странице grid', 'Шапке grid, каталогу flex'], correct: 0,
        explain: 'Шапка это один ряд: flex. Каталог это ровные колонки и строки: grid.', notes: 'Голосование.' },
      { self: 'Типичные ошибки с сеткой. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs',
        tag: 'отладка', section: 'Ошибки', title: 'Почему сетка <em>не та</em>?', lead: 'Сначала причина словами, потом исправление.', minutes: 3,
        notes: 'Включайте в F12 кнопку grid: линии сетки сразу показывают, где ошибка.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` в браузере. Задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Не совпало: перечитайте шаг и слайды урока.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>сетка услуг сервис-центра</em>',
        lead: 'Сетка карточек, баннер на всю ширину, шапка на flex.', minutes: 28,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «это ряд или сетка?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока: так преподаватель увидит, что тема закрыта. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока. Домашка: сетка услуг.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: галерея фотографа. Сетка фотографий, большое фото на две колонки и две строки, подпись на всю ширину.\n\nПосле каждого шага включайте в F12 кнопку grid и сверяйте линии.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>галерея фотографа</em>',
        lead: 'Сетка фото и большое фото.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Не подсказывайте, спрашивайте: «сколько колонок?», «с какой линии по какую?» Не успели: по желанию дома.' },
    ],

    bugs: [
      {
        title: 'Сетка шире экрана',
        problem: 'Хотели три равные колонки с промежутками, а сетка вылезла за край контейнера.',
        ask: 'Почему сетка шире контейнера?',
        task: 'Три равные колонки с промежутками.',
        got: 'Сетка вылезает за край контейнера.',
        file: 'style.css',
        bad: '.services {\n  display: grid;\n  grid-template-columns: 33% 33% 33%;\n  gap: 24px;\n}',
        good: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 24px;\n}',
        why: 'Проценты не учитывают gap: сетка шире контейнера. fr делит то, что осталось.',
      },
      {
        title: 'Колонок нет',
        problem: 'Хотели услуги в три колонки, а карточки стоят друг под другом.',
        ask: 'Почему колонки не появились?',
        task: 'Услуги в три колонки.',
        got: 'Карточки друг под другом.',
        file: 'style.css',
        bad: '.services {\n  grid-template-columns: repeat(3, 1fr);\n}',
        good: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}',
        why: 'Колонки работают только у grid-контейнера.',
      },
      {
        title: 'Не растянулась',
        problem: 'Хотели растянуть карточку «акция» на две колонки, а ничего не изменилось.',
        ask: 'Кому нужно писать grid-column?',
        task: 'Карточка «акция» на две колонки.',
        got: 'Ничего не изменилось.',
        file: 'style.css',
        bad: '.services {\n  display: grid;\n  grid-column: span 2;\n}',
        good: '.service--wide {\n  grid-column: span 2;\n}',
        why: 'grid-column: свойство элемента сетки. Контейнеру оно ничего не делает.',
      },
      {
        title: 'Сетка не применилась',
        problem: 'Хотели три равные колонки, а колонок нет совсем.',
        ask: 'Что не так в записи колонок?',
        task: 'Три равные колонки.',
        got: 'Колонок нет, всё в одну.',
        file: 'style.css',
        bad: '.grid {\n  grid-template-columns: 1fr, 1fr, 1fr;\n}',
        good: '.grid {\n  grid-template-columns: 1fr 1fr 1fr;\n}',
        why: 'Размеры колонок: через пробел. С запятыми значение неверное, правило пропускается.',
      },
      {
        title: 'Сетка сломалась',
        problem: 'Хотели промо-блок на всю ширину сетки из трёх колонок, а сетка перекосилась.',
        ask: 'Почему появилась лишняя колонка?',
        task: 'Промо-блок на всю ширину сетки из трёх колонок.',
        got: 'Появилась лишняя колонка, сетка перекосилась.',
        file: 'style.css',
        bad: '/* колонок 3 */\n.promo {\n  grid-column: span 4;\n}',
        good: '.promo {\n  grid-column: 1 / -1;\n}',
        why: 'span 4 в сетке из трёх колонок создаёт лишнюю неявную колонку: сетка ломается. На всю ширину: 1 / -1.',
      },
      {
        title: 'Кнопки растянуты',
        problem: 'Хотели три кнопки в ряд по размеру текста, а их растянуло на равные колонки.',
        ask: 'Что лучше взять для ряда кнопок?',
        task: 'Три кнопки в ряд, каждая по своему тексту.',
        got: 'Кнопки растянуты на равные колонки.',
        file: 'style.css',
        bad: '.actions {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}\n/* кнопки растянуты */',
        good: '.actions {\n  display: flex;\n  gap: 12px;\n}',
        why: 'Ряд элементов по их размеру: задача flex. grid растягивает их по колонкам.',
      },
    ],

    practice: {
      joint: {
        title: 'Сетка услуг сервис-центра',
        files: 'index.html · style.css',
        flow: [
          'Распаковать ZIP, открыть папку в <b>VS Code</b>',
          'Все шаги в <b>style.css</b>; F12 → кнопка grid',
          'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»',
        ],
        tip: 'HTML готов. Все шаги: в <b>style.css</b>. Включите в F12 кнопку grid.',
        tasks: [
          ['Каркас', '220px 1fr', 'НОВОЕ: grid'],
          ['Меню', 'flex · column', 'урок 9'],
          ['Услуги', 'repeat(3, 1fr)', 'НОВОЕ: repeat · fr'],
          ['Широкая', 'span 2', 'НОВОЕ: span'],
          ['Галерея', 'span 2 × span 2', 'НОВОЕ: строки'],
        ],
      },
      solo: {
        title: 'Галерея фотографа',
        files: 'index.html · style.css',
        flow: [
          'Распаковать ZIP, открыть папку в <b>VS Code</b>',
          'Все шаги в <b>style.css</b>; F12 → кнопка grid',
          'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»',
        ],
        tip: 'HTML готов. Все шаги: в style.css.',
        tasks: [['Сетка', 'repeat(3, 1fr)', 'gap'], ['Широкое фото', 'span 2', 'две колонки'], ['На всю ширину', '1 / -1', 'линии']],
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
      ['Сетка', 'grid', ['`display: grid`: у родителя.', 'Колонки: `grid-template-columns`.', 'Строки появляются сами.']],
      ['fr', 'fraction', ['Доля свободного места.', 'Учитывает gap: лучше процентов.', 'Можно с px: `240px 1fr`.']],
      ['repeat', 'repeat()', ['`repeat(3, 1fr)` = `1fr 1fr 1fr`.', 'Размеры: через пробел.', '`gap`: между ячейками.']],
      ['span', 'охват', ['`grid-column: span 2`: две колонки.', '`grid-row: span 2`: две строки.', 'Свойства элемента, не контейнера.']],
      ['Линии', 'grid lines', ['Нумерация с 1.', '`-1`: последняя линия.', '`1 / -1`: на всю ширину.']],
      ['Выбор', 'flex или grid', ['Ряд или столбик: flex.', 'Ровные колонки и строки: grid.', 'Вместе: сетка grid, внутри flex.']],
    ],
    exceptions: [
      'Без `display: grid` колонки не работают.',
      'Колонки через пробел, без запятых.',
      '33% × 3 + gap > 100%: сетка вылезает. Используйте fr.',
      'grid-column и grid-row: у элемента, а не у контейнера.',
      'span больше числа колонок ломает сетку → `1 / -1`.',
      'Нумерация линий начинается с 1; колонок 3: линий 4.',
      'Элементы раскладываются по порядку в HTML: слева направо, сверху вниз.',
      'Ряд кнопок по их размеру: flex, не grid.',
      'flex-wrap растягивает последнюю строку, grid: нет.',
      'grid тоже работает только на прямых детей.',
    ],
  };
})();
