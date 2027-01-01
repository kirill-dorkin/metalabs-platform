/* HTML&CSS #9. Flexbox: контейнер и элементы, главная ось (justify-content), поперечная (align-items), столбик и перенос,
   деление места (flex: 1, margin-left: auto).
   Переделан 23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка… особенно на этапе объяснения с картинкой»):
   пять тем вместо четырёх, у каждой вопрос до объяснения и «Заполните пропуски» с живой страницей «сейчас → с решением»;
   «без кода» на рисунке полки (вещи у края и свободное место → место раздали между вещами). Свои виды «оси по шагам»
   и «justify по шагам» оставлены как необязательный показ.
   01.01.2027: вместо набора кода на скорость проект урока, домашнее по ступени 3 (docs/PRACTICE.md). */
(() => {
  // Свой вид «Оси flex»: контейнер, элементы и стрелки осей; justify — по главной, align — по поперечной
  const STEPS = [
    { code: '.box {\n  display: flex;\n}', line: 2, box: 'display:flex', n: 3, say: '`display: flex` у родителя: дети встают в ряд вдоль главной оси, слева направо.', term: 'main axis — главная ось' },
    { code: '.box {\n  display: flex;\n  justify-content: space-between;\n}', line: 3, box: 'display:flex;justify-content:space-between', n: 3, say: '`justify-content` раскладывает элементы по главной оси. `space-between`: крайние к краям, остальное место поровну между ними.', term: 'justify-content — выравнивание по главной оси' },
    { code: '.box {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}', line: 4, box: 'display:flex;justify-content:space-between;align-items:center', n: 3, say: '`align-items` выравнивает по поперечной оси, сверху вниз. `center` ставит элементы посередине по высоте.', term: 'cross axis — поперечная ось' },
    { code: '.box {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n}', line: 3, box: 'display:flex;flex-direction:column;justify-content:center;align-items:center', n: 3, col: true, say: '`flex-direction: column`: главная ось повернулась вниз. Теперь justify двигает по вертикали, align по горизонтали.', term: 'flex-direction — направление' },
    { code: '.box {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n.item { width: 150px; }', line: [3, 4], box: 'display:flex;flex-wrap:wrap;gap:12px;align-content:flex-start', item: 'width:150px', n: 7, say: 'Не помещаются в строку: `flex-wrap: wrap` переносит лишние вниз. `gap` ставит промежутки между ними.', term: 'flex-wrap — перенос' },
    { code: '.box {\n  display: flex;\n  gap: 12px;\n}\n.menu {\n  flex: 1;\n}', line: 6, box: 'display:flex;gap:12px', grow: 1, n: 3, say: '`flex: 1` у одного элемента: он забирает всё свободное место. Если `flex: 1` у всех, место делится поровну.', term: 'flex-grow — доля свободного места' },
    { code: '.box {\n  display: flex;\n  gap: 12px;\n}\n.login {\n  margin-left: auto;\n}', line: 6, box: 'display:flex;gap:12px', push: true, n: 3, say: '`margin-left: auto` забирает свободное место слева, и элемент уезжает вправо. Так в шапке прижимают кнопку или телефон.', term: 'auto margin — автоотступ' },
  ];
  const ITEMS = ['Лого', 'Меню', 'Вход', 'Кофе', 'Чай', 'Какао', 'Раф'];
  const J_BASE = '.box{display:flex;padding:10px;background:#f6f3ee;border:2px dashed #9aa0ad;border-radius:10px}.box span{padding:8px 14px;background:#8cb6c0;border-radius:8px;color:#12313a;font-weight:700}';

  // Живые страницы в «Заполните пропуски»: слева страница сейчас, после «Показать решение» — с решением.
  // Контейнер — пунктирная рамка на бежевом, элементы — голубые плашки, логотип — жёлтый: видно, кто кого раскладывает
  const PAGE = 'body{margin:0;padding:12px;font:700 16px/1.3 system-ui,sans-serif;color:#12313a;background:#fff}'
    + '.header,.cards,.tabs{padding:10px;background:#f6f3ee;border:2px dashed #9aa0ad;border-radius:10px}'
    + '.nav{list-style:none;margin:0;padding:0}.nav a{color:inherit;text-decoration:none}'
    + '.nav li,.card,.tab{padding:8px 12px;background:#8cb6c0;border-radius:8px}.nav li{margin:3px 0}'
    + '.header__logo{padding:8px 12px;background:#f2b84b;border-radius:8px;color:#3a2a10;text-decoration:none}';
  const HEADER = '<header class="header"><a class="header__logo" href="#">Утро</a><ul class="nav"><li><a href="#">Меню</a></li><li><a href="#">О нас</a></li><li><a href="#">Контакты</a></li></ul></header>';
  const HEADER_HTML = '<header class="header">\n  <a class="header__logo" href="#">Утро</a>\n  <ul class="nav">\n    <li><a href="#">Меню</a></li>\n    <li><a href="#">О нас</a></li>\n    <li><a href="#">Контакты</a></li>\n  </ul>\n</header>';

  window.LESSON = {
    track: 'html', n: 9, title: 'Flexbox', standard: 2,
    materials: {
      joint: { title: 'Практика: главная кофейни на flex', files: ['style.css', 'index.html'] },
      solo: { title: 'Дополнительно: профиль на flex', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: шапка и услуги', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Шапка и услуги»

Страница автосервиса: шапка с логотипом, меню и телефоном справа, под ней три карточки услуг в ряд. Текст в карточках разной длины, а кнопки «Записаться» стоят на одной линии внизу.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html: в браузере. HTML готов, все шаги: в style.css.
3. В шагах сказано, что должно получиться, а свойства вы выбираете сами. Забыли какое: посмотрите слайды или SUMMARY.md.
4. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». Во F12 → Elements у flex-контейнера есть значок flex: нажмите, увидите его детей и промежутки.

Что нужно сделать (7 шагов):
• страница: шрифт, фон и цвет текста;
• шапка: логотип, меню и телефон в ряд;
• пункты меню в ряд;
• телефон у правого края;
• три услуги одной ширины;
• кнопки внизу карточек на одной линии;
• вид кнопки «Записаться».

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Две оси<br><span>и всё ровно</span>',
      sub: 'Flexbox раскладывает элементы в ряд или в столбик, выравнивает их и делит между ними место.',
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Найти контейнер и его элементы', 'container', 'Раскладку пишут контейнеру, в ней участвуют только его дети'],
        ['Разложить элементы вдоль главной оси', 'justify', '`justify-content` двигает элементы вдоль главной оси'],
        ['Выровнять элементы по высоте ряда', 'align', '`align-items` выравнивает поперёк, два `center` дают точный центр'],
        ['Поставить элементы столбиком или в несколько строк', 'wrap', '`column` ставит столбиком, `flex-wrap: wrap` переносит лишнее'],
        ['Разделить ширину ряда между элементами', 'items', '`flex: 1` делит место поровну, `margin-left: auto` прижимает вправо'],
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
            css: J_BASE,
            code: '.box {\n  display: flex;\n}',
            line: 2,
            label: 'По умолчанию `flex-start`: всё прижато к началу главной оси, к левому краю.',
            term: 'flex-start — к началу',
          },
          {
            css: J_BASE + '.box{justify-content:center}',
            code: '.box {\n  display: flex;\n  justify-content: center;\n}',
            line: 3,
            label: '`center`: вся группа в середине, свободное место поровну слева и справа.',
            term: 'center — по центру',
          },
          {
            css: J_BASE + '.box{justify-content:flex-end}',
            code: '.box {\n  display: flex;\n  justify-content: flex-end;\n}',
            line: 3,
            label: '`flex-end`: группа у конца оси, у правого края.',
            term: 'flex-end — к концу',
          },
          {
            css: J_BASE + '.box{justify-content:space-between}',
            code: '.box {\n  display: flex;\n  justify-content: space-between;\n}',
            line: 3,
            label: '`space-between`: крайние к краям, свободное место поровну между элементами. Так устроено большинство шапок сайтов.',
            term: 'space-between — место между',
          },
          {
            css: J_BASE + '.box{justify-content:space-around}',
            code: '.box {\n  display: flex;\n  justify-content: space-around;\n}',
            line: 3,
            label: '`space-around`: у каждого элемента одинаковое место слева и справа, поэтому у краёв промежуток вдвое меньше.',
            term: 'space-around — место вокруг',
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

    // «Без кода» (шаблон движка scene): полка — контейнер, вещи — элементы, пунктир — свободное место полки
    scene: {
      main: {
        steps: [
          {
            art: 'shelf',
            label: 'В ряд',
            items: ['Лого', 'Меню', 'Вход'],
            say: 'Полка это контейнер, вещи на ней это элементы. Вещи встали в ряд у левого края, справа пустое место.',
          },
          {
            art: 'shelf',
            label: 'Место между',
            items: ['Лого', 'Меню', 'Вход'],
            spread: true,
            say: 'Пустое место раздали между вещами: первая у левой стенки, последняя у правой. Так решила полка, вещам ничего не меняли.',
          },
          {
            art: 'shelf',
            label: 'По высоте',
            items: ['Лого', 'Меню', 'Вход'],
            tall: [0],
            align: 'center',
            spread: true,
            say: 'Логотип выше остальных. Полка ставит меню и вход по середине его высоты: середины всех вещей на одной линии.',
          },
          {
            art: 'editor',
            label: 'Так в CSS',
            ok: true,
            lines: ['.header {', '  display: flex;', '  justify-content:', '    space-between; }'],
            bad: [4, 4, 17],
            tip: 'пишем контейнеру',
            say: 'В CSS так же: как раскладывать, пишут контейнеру `.header`. Логотип, меню и вход встают по его правилам.',
          },
        ],
        sum: 'Контейнер ставит детей в ряд и раздаёт им свободное место.',
        term: 'flex container — флекс-контейнер',
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      justify: {
        prompt: 'где встанут пункты?',
        cols: 3,
        lang: 'css',
        items: [
          ['.menu {\n  justify-content:\n    flex-end;\n}', 'у правого края', 'string', 'Меню уже flex. Где встанут пункты?', 'end значит «конец». Главная ось в ряду идёт слева направо, её конец справа.'],
          ['.menu {\n  justify-content:\n    center;\n}', 'в середине ряда', 'string', 'Меню уже flex. Где встанут пункты?', 'Вся группа в середине, свободное место поровну слева и справа.'],
          ['.menu {\n  justify-content:\n    space-between;\n}', 'крайние к краям', 'string', 'Меню уже flex. Где встанут пункты?', 'between значит «между»: свободное место ушло в промежутки между пунктами.'],
        ],
      },
      flow: {
        prompt: 'как встанут?',
        cols: 3,
        lang: 'css',
        items: [
          ['.hero {\n  flex-direction:\n    column;\n}', 'столбиком', 'string', 'Блок уже flex. Как встанут заголовок и кнопка?', 'column значит «столбец»: элементы идут сверху вниз, как без flex.'],
          ['.hero {\n  flex-direction: column;\n  justify-content: center;\n}', 'в середину по высоте', 'string', 'Блок flex, высота 400px. Куда их сдвинет justify?', 'В столбике главная ось идёт сверху вниз, и justify-content двигает по ней.'],
          ['.cards { display: flex; }\n.card { width: 250px; }\n/* 8 карточек, ряд 1200px */', 'сожмутся в одну строку', 'string', 'Что будет с карточками?', '8 × 250px это 2000px. Без переноса flex сжимает карточки, чтобы все влезли в одну строку.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: Flexbox. Как раскладывать элементы в ряд и в столбик, выравнивать их и делить между ними ширину. Шапка сайта на flex занимает пять строк CSS.\n\nНа обложке то, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух 5 пунктов «вы сможете». Покажите любую шапку сайта: логотип слева, меню справа, всё на одной линии по высоте. К концу урока класс соберёт такую сам.' },
      { self: 'Разминка по уроку 8: `display: flex` пишут родителю. Тогда в ряд встают его дети.\n\nСегодня разберём, как именно они встают и как их раскладывать.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>первый flex</em>', lead: 'Урок 8: хотели текст и ссылку в ряд.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.promo__text,\n.promo__link {\n  display: flex;\n}', question: 'Почему они всё ещё столбиком?',
        choices: ['flex задают родителю .promo', 'Нужен inline-block', 'Нужен flex-direction', 'Ссылки не умеют в flex'], correct: 0,
        explain: '`display: flex` пишут контейнеру, тогда его дети встают в ряд. Сегодня весь урок о том, как именно они встают.', notes: 'Голосование. Если много неверных: нарисуйте на доске .promo и две его плашки внутри и спросите, кто здесь родитель.' },
      { self: 'Разминка по уроку 8: ссылка-кнопка шириной 200px в строке с текстом это `inline-block`.\n\nСегодня кнопки и меню будем раскладывать flex: он ставит в ряд и блоки, и ссылки.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>inline-block</em>', lead: 'Урок 8: кнопка из ссылки.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.button {\n  display: ___;\n  width: 200px;\n}\n/* кнопка в строке с текстом */',
        question: 'Какое значение display нужно?', choices: ['inline-block', 'block', 'inline', 'none'], correct: 0,
        explain: '`inline-block` стоит в строке, а ширина у него работает. `block` ушёл бы на новую строку, у `inline` ширина не работает.', notes: 'Голосование. Мостик: inline-block ставит в строку по одному элементу, flex сегодня расставит сразу всех детей.' },
      { self: 'Flexbox похож на полку. Полка это контейнер, вещи на ней это элементы. Без правил вещи стоят в ряд у левого края, справа остаётся пустое место.\n\nКак распорядиться этим местом, решает полка: например, раздать его между вещами. В CSS так же: правила раскладки пишут контейнеру.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Flexbox: <em>контейнер расставляет детей</em>',
        lead: 'Полка с вещами: кто решает, где стоит каждая?', minutes: 2,
        notes: 'Без кода. На шаге 1 покажите пунктир: это свободное место. Спросите: «кто решает, куда деть пустое место: сами вещи или полка?» Полка. Во flex раскладку задаёт контейнер, а слово «свободное место» понадобится весь урок.' },

      // ── тема 1: контейнер и элементы
      { self: 'Проверьте себя до объяснения. У шапки `display: flex`. Внутри логотип и список меню. Как встанут пункты меню?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Контейнер', title: 'Пункты <em>в ряд</em>?', lead: 'У шапки display: flex. А что с пунктами меню?', minutes: 2,
        lang: 'css', file: 'style.css', code: [['index.html', '<header class="header">\n  <a class="header__logo">Утро</a>\n  <ul class="nav">\n    <li>Меню</li>\n    <li>О нас</li>\n  </ul>\n</header>'], ['style.css', '.header {\n  display: flex;\n}']],
        question: 'Как встанут «Меню» и «О нас»?', choices: ['Столбиком, друг под другом', 'В ряд, как логотип и список', 'В ряд, но без промежутков', 'Исчезнут'], correct: 0,
        explain: 'flex шапки ставит в ряд только её детей: логотип и список. Пункты `li` это дети списка, для них ничего не изменилось.', notes: 'Голосование до объяснения. Многие выберут «в ряд»: это и есть главная ошибка новичков, разберём на следующем слайде.' },
      { self: 'Контейнер это элемент, которому написали `display: flex`. Его прямые дети становятся элементами flex и встают в ряд.\n\nВнуки, то есть дети детей, в раскладке не участвуют. Чтобы пункты меню тоже встали в ряд, список `.nav` сам становится контейнером.\n\n`gap` пишут контейнеру: он ставит промежуток между соседями. Без него пришлось бы давать `margin-right` (урок 7) каждому пункту, и у последнего остался бы лишний отступ справа.',
        id: 'container', focus: [[1, 8], [9, 12], [13, 16]], type: 'theory', tag: 'тема 1 из 5', section: 'Контейнер', title: 'Контейнер и <em>элементы</em>',
        lead: 'Кто раскладывает и кого.', minutes: 3, lang: 'css', file: 'style.css',
        code: [['index.html', HEADER_HTML], ['style.css', '.header {\n  display: flex;\n  gap: 40px;\n}\n.nav {\n  display: flex;\n  gap: 20px;\n}']],
        items: [['Дети и внуки', 'Дети шапки: логотип и список. Пункты `li` её внуки.', 'flex item — флекс-элемент'], ['Контейнер', 'Тот, кому `display: flex`. Ему же пишут `gap`.', 'flex container — флекс-контейнер'], ['Вложенный flex', 'Внуков flex шапки не двигает. Список сам стал контейнером.', 'nested flex — вложенный flex']],
        notes: 'Покажите в F12 → Elements: у flex-контейнера значок flex, нажмите его, и браузер подсветит детей. Спросите: «сколько здесь контейнеров?» Два: шапка и список.' },
      { self: 'Попробуйте сами. Под кодом страница сейчас: логотип и список в ряд, а пункты меню всё ещё столбиком.\n\nВпишите своё вместо ___, потом откройте решение: пункты встанут в ряд с промежутком 20px.', type: 'try',
        tag: 'пропуски', section: 'Контейнер', title: 'Меню <em>в ряд</em>', lead: 'Кому написать display: flex, чтобы пункты встали в ряд?', minutes: 2, zoom: 1.2,
        lang: 'css', file: 'style.css', code: [['index.html', HEADER_HTML]],
        task: 'Пункты меню в ряд, между ними 20px.', how: '.header {\n  display: flex;\n  gap: 40px;\n}\n.___ {\n  display: flex;\n  ___: 20px;\n}', answer: '.header {\n  display: flex;\n  gap: 40px;\n}\n.nav {\n  display: flex;\n  gap: 20px;\n}',
        page: HEADER, base: PAGE + '.header{display:flex;gap:40px}', say: ['Шапка уже flex: логотип и список в ряд. А пункты внутри списка стоят столбиком.', '`.nav` стал контейнером: его дети `li` встали в ряд, между ними 20px.'],
        answerNotes: '.header {\n  display: flex;\n  gap: 40px;\n}\n.nav {           /* родитель li */\n  display: flex;\n  gap: 20px;     /* между пунктами */\n}',
        notes: 'Доп. вопрос: «а если написать display: flex у li?» Тогда контейнером станет каждый пункт, а его единственный ребёнок это ссылка: меню останется столбиком.' },

      // ── тема 2: главная ось и justify-content
      { self: 'Новое свойство: `justify-content`. Его ещё не объясняли. Прочитайте значение по-английски, догадайтесь, где встанут пункты, и только потом откройте карточку.',
        type: 'guess', demo: 'justify', tag: 'как думаете', section: 'Вдоль', title: 'Где встанут <em>пункты</em>?', lead: 'Новое: justify-content. Подсказка в самом слове значения.',
        minutes: 1, notes: 'Быстро, по карточке на 20 секунд. Переведите слова вместе с классом: end «конец», center «центр», between «между».' },
      { self: 'Главная ось это линия, вдоль которой flex ставит элементы. В ряду она идёт слева направо.\n\n`justify-content` пишут контейнеру, и он двигает элементы вдоль главной оси. Двигать есть куда, только когда в ряду осталось свободное место.\n\nПо умолчанию стоит `flex-start`: все у начала оси, слева. `space-between` разносит крайних к краям, так делают шапку. `center` собирает группу в середину, так ставят ссылки в подвале.',
        id: 'justify', focus: [[1, 4], [5, 5], [7, 11]], type: 'theory', tag: 'тема 2 из 5', section: 'Вдоль', title: 'Главная ось: <em>justify-content</em>',
        lead: 'Двигает элементы вдоль ряда.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.header {\n  display: flex;\n  /* без justify: flex-start,\n     все у левого края */\n  justify-content: space-between;\n}\n.footer {\n  display: flex;\n  justify-content: center;\n  gap: 24px;\n}',
        items: [['Главная ось', 'В ряду идёт слева направо. Без правил все у её начала.', 'main axis — главная ось'], ['space-between', 'Крайние к краям, свободное место между ними.', 'justify-content — раскладка вдоль оси'], ['center', 'Группа в середине, место поровну по бокам.', 'center — по центру']],
        notes: 'Свяжите с полкой из «без кода»: space-between это «раздать пустое место между вещами». Спросите: «если ссылки заняли всю ширину, что сделает center?» Ничего: свободного места нет.' },
      { optional: true, self: 'Посмотрите по шагам: контейнер один, меняется только `justify-content`. Перед каждым шагом скажите сами, куда встанут элементы.', type: 'page',
        demo: 'justify', id: 'justifydemo', tag: 'justify по шагам', section: 'Вдоль', title: 'Пять значений <em>justify</em>',
        lead: 'Меняем только justify-content.', minutes: 2, notes: 'Пусть группа предскажет каждое значение до клика. space-around встречается реже остальных: достаточно показать.' },
      { self: 'Попробуйте сами. Под кодом страница сейчас: логотип и меню слиплись у левого края.\n\nВпишите значение вместо ___, потом откройте решение: логотип останется слева, меню уедет к правому краю.', type: 'try',
        tag: 'пропуски', section: 'Вдоль', title: 'Шапка <em>по краям</em>', lead: 'Какое значение раздаст свободное место между логотипом и меню?', minutes: 2, zoom: 1.2,
        lang: 'css', file: 'style.css', code: [['index.html', HEADER_HTML]],
        task: 'Логотип у левого края шапки, меню у правого.', how: '.header {\n  display: flex;\n  justify-content: ___;\n}\n.nav {\n  display: flex;\n  gap: 20px;\n}', answer: '.header {\n  display: flex;\n  justify-content: space-between;\n}\n.nav {\n  display: flex;\n  gap: 20px;\n}',
        page: HEADER, base: PAGE + '.header{display:flex}.nav{display:flex;gap:20px}', say: ['Без `justify-content` всё у начала главной оси, справа пустое место.', 'Свободное место ушло между логотипом и меню: они у разных краёв.'],
        answerNotes: '.header {\n  display: flex;\n  justify-content: space-between;  /* по краям */\n}\n.nav {\n  display: flex;\n  gap: 20px;\n}',
        notes: 'Доп. вопрос: «а если в шапке три элемента: логотип, меню, кнопка?» Средний встанет посередине между крайними.' },

      // ── тема 3: поперечная ось и align-items
      { self: 'Проверьте себя до объяснения. Квадрат 64×64, внутри буквы «АК». Контейнеру написали `justify-content: center`. Где встанут буквы?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Поперёк', title: 'Где <em>буквы «АК»</em>?', lead: 'Аватар 64×64, внутри буквы.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.avatar {\n  width: 64px;\n  height: 64px;\n  display: flex;\n  justify-content: center;\n}', question: 'Где встанут буквы?',
        choices: ['По центру, но у верхнего края', 'Точно в центре квадрата', 'У левого края, по центру высоты', 'Внизу, по центру'], correct: 0,
        explain: '`justify-content` двигает только вдоль главной оси, по горизонтали. По высоте буквы остались наверху: для этого нужно второе свойство.', notes: 'Голосование до объяснения. После ответа спросите: «а что тогда двигает по высоте?» Пусть предположат, потом следующий слайд.' },
      { self: 'Поперечная ось идёт поперёк главной. В ряду это высота: сверху вниз.\n\n`align-items` пишут контейнеру, и он выравнивает элементы по поперечной оси. `center` ставит середины элементов на одну линию: высокий логотип и низкие ссылки меню встают ровно.\n\nБез `align-items` стоит `stretch`: элементы растянуты на всю высоту ряда. Поэтому карточки в одном ряду одной высоты.\n\nДва `center` вместе, `justify-content` и `align-items`, ставят содержимое точно в центр.',
        id: 'align', focus: [[1, 5], [6, 7], [8, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Поперёк', title: 'Поперечная ось: <em>align-items</em>',
        lead: 'Выравнивает по высоте ряда.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n/* без align-items: stretch,\n   все на всю высоту ряда */\n.avatar {\n  width: 64px;\n  height: 64px;\n  display: flex;\n  justify-content: center;\n  align-items: center;\n}',
        items: [['align-items', 'Поперёк главной оси, в ряду по высоте. `center`: середины на одной линии.', 'cross axis — поперечная ось'], ['stretch', 'По умолчанию: все на всю высоту ряда.', 'stretch — растянуть'], ['Точный центр', 'Два `center` вместе: центр по обеим осям.', 'centering — центрирование']],
        notes: 'Нарисуйте на доске две стрелки: → justify, ↓ align. Не давайте запоминать «justify по горизонтали»: в следующей теме оси повернутся. Правильно: justify вдоль главной оси, align поперёк.' },
      { self: 'Попробуйте сами. Меню уже в ряд: в `.nav` остались `display: flex` и `gap` из темы 1. Под кодом страница сейчас: логотип высокий, а пункты меню растянуты на всю высоту шапки, текст в них прижат к верху.\n\nВпишите свойство вместо ___, потом откройте решение: логотип и пункты встанут на одну линию по центру высоты.', type: 'try',
        tag: 'пропуски', section: 'Поперёк', title: 'Логотип и меню <em>на одной линии</em>', lead: 'Какое свойство выравнивает по высоте ряда?', minutes: 2, zoom: 1.2,
        lang: 'css', file: 'style.css', code: [['index.html', HEADER_HTML]],
        task: 'Логотип и пункты меню по центру высоты шапки.', how: '.header {\n  display: flex;\n  justify-content: space-between;\n  ___: center;\n}\n.header__logo {\n  font-size: 48px;\n}', answer: '.header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}\n.header__logo {\n  font-size: 48px;\n}',
        page: HEADER, base: PAGE + '.header{display:flex;justify-content:space-between}.nav{display:flex;gap:20px}.header__logo{font-size:48px}', say: ['Без `align-items` стоит `stretch`: меню растянуто на высоту логотипа, текст пунктов прижат к верху.', '`center` поставил середины на одну линию: меню посередине высоты шапки.'],
        answerNotes: '.header {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;  /* по высоте */\n}\n.header__logo {\n  font-size: 48px;\n}',
        notes: 'Спросите: «почему до решения плашки меню были такими высокими?» Это stretch, значение по умолчанию.' },

      // ── тема 4: столбик и перенос
      { self: 'Новые свойства: `flex-direction` и `flex-wrap`. Их ещё не объясняли. Подумайте над каждой карточкой и только потом откройте её: под ответом объяснение.',
        type: 'guess', demo: 'flow', tag: 'как думаете', section: 'Перенос', title: 'Как <em>встанут</em>?', lead: 'Новое: flex-direction и flex-wrap. Сначала свой вариант.',
        minutes: 2, notes: 'Вторая карточка главная: справятся с ней, значит поняли, что ось поворачивается. Третья карточка про то, что видел каждый: карточки сжались в полоски.' },
      { self: '`flex-direction: column` ставит элементы столбиком. Главная ось поворачивается и идёт сверху вниз, поперечная слева направо. Поэтому в столбике `align-items: center` ставит элементы по центру ширины.\n\nВосемь карточек по 250px это 2000px. Если ряд уже, flex по умолчанию сжимает их в одну строку, и `width` не соблюдается.\n\n`flex-wrap: wrap` разрешает перенос: карточка, которая не влезла, уходит на новую строку. `gap` ставит промежуток и между строками.',
        id: 'wrap', focus: [[1, 5], [6, 8], [9, 13]], type: 'theory', tag: 'тема 4 из 5', section: 'Перенос', title: 'Столбик и <em>перенос</em>',
        lead: 'Друг под другом или в несколько строк.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.hero {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n}\n.card {\n  width: 250px;\n}\n.cards {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 20px;\n}',
        items: [['column', 'Главная ось идёт вниз. По ширине выравнивает `align-items`.', 'flex-direction — направление'], ['Сжатие', 'Не влезли в ряд: flex сжимает их, `width` не соблюдается.', 'flex-shrink — сжатие'], ['wrap', 'Не влезла: уходит на новую строку.', 'flex-wrap — перенос']],
        notes: 'Главный момент урока: в column justify и align меняются ролями. Спросите: «главный экран: заголовок и кнопка столбиком, по центру ширины. Что писать?» column и align-items: center.' },
      { self: 'Попробуйте сами. Под кодом страница сейчас: шесть карточек сжались в одну строку.\n\nВпишите своё вместо каждого ___, потом откройте решение: лишние карточки уйдут на новую строку, между ними 20px.', type: 'try',
        tag: 'пропуски', section: 'Перенос', title: 'Карточки <em>с переносом</em>', lead: 'Что вписать, чтобы карточки переносились и стояли с промежутком?', minutes: 2, zoom: 1.2,
        lang: 'css', file: 'style.css', code: [['index.html', '<section class="cards">\n  <article class="card">Эспрессо</article>\n  <article class="card">Капучино</article>\n  <article class="card">Раф</article>\n  <article class="card">Латте</article>\n  <article class="card">Матча</article>\n  <article class="card">Какао</article>\n</section>']],
        task: 'Карточки по 150px: лишние на новую строку, между ними 20px.', how: '.cards {\n  display: flex;\n  flex-wrap: ___;\n  ___: 20px;\n}\n.card {\n  width: 150px;\n}', answer: '.cards {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 20px;\n}\n.card {\n  width: 150px;\n}',
        page: '<section class="cards"><article class="card">Эспрессо</article><article class="card">Капучино</article><article class="card">Раф</article><article class="card">Латте</article><article class="card">Матча</article><article class="card">Какао</article></section>',
        base: PAGE + '.cards{display:flex}.card{box-sizing:border-box;width:150px}', say: ['Шесть карточек по 150px не влезают в ряд. Без переноса flex сжал их в одну строку.', 'Лишние ушли на новую строку, каждая шириной 150px. `gap` ставит 20px и между строками.'],
        answerNotes: '.cards {\n  display: flex;\n  flex-wrap: wrap;  /* переносить */\n  gap: 20px;        /* промежутки */\n}\n.card {\n  width: 150px;\n}',
        notes: 'Доп. вопрос: «а промежуток у краёв будет?» Нет: gap только между карточками.' },

      // ── тема 5: деление места
      { self: 'Проверьте себя до объяснения: кнопку «Войти» нужно прижать к правому краю шапки, а логотип и меню оставить слева. Вспомните урок 7: что делал `margin: 0 auto`?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Место', title: 'Кнопку <em>вправо</em>', lead: 'Лого и меню слева, «Войти» справа.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.header {\n  display: flex;\n}\n.header__login {\n  /* ? */\n}', question: 'Что написать кнопке?',
        choices: ['margin-left: auto', 'float: right', 'text-align: right', 'justify-content: end'], correct: 0,
        explain: 'На уроке 7 `auto` забирал свободное место слева и справа. `margin-left: auto` забирает всё место слева от кнопки, и она уезжает вправо.', notes: 'Голосование до объяснения. Подсказка, если тишина: «auto в margin забирает свободное место. Какую сторону нам нужно заполнить?»' },
      { self: 'Элементы делят свободное место свойством `flex`. Запись `flex: 1` даёт элементу одну долю. Если у трёх вкладок по доле, ширина делится поровну, даже если текст у них разной длины.\n\nПолная запись `flex: 1 1 200px`: растёт в свободное место, сжимается, если тесно, начинает с ширины 200px. Вместе с `flex-wrap: wrap` карточки не становятся уже 200px и растягиваются на всю строку.\n\n`margin-left: auto` забирает всё свободное место слева, и элемент уезжает вправо. В столбике так же работает `margin-top: auto`: кнопка уходит вниз карточки, это пригодится в домашнем задании.',
        id: 'items', focus: [[1, 3], [4, 6], [7, 9]], type: 'theory', tag: 'тема 5 из 5', section: 'Место', title: 'Кто сколько <em>места</em>',
        lead: 'Как делят ширину ряда.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.tab {\n  flex: 1;           /* поровну */\n}\n.card {\n  flex: 1 1 200px;   /* от 200px */\n}\n.header__login {\n  margin-left: auto; /* вправо */\n}',
        items: [['flex: 1', 'Одна доля свободного места. У всех по доле: поровну.', 'flex-grow — доля роста'], ['flex: 1 1 200px', 'Растёт, сжимается, начинает с 200px.', 'flex-basis — начальная ширина'], ['margin-left: auto', 'Забирает место слева: элемент уезжает вправо.', 'auto margin — автоотступ']],
        notes: 'Для начала хватит двух записей: flex: 1 (поровну) и flex: 1 1 200px (карточки с переносом, это шаг практики). Спросите: «как сделать вторую вкладку вдвое шире?» flex: 2 у неё.' },
      { self: 'Попробуйте сами. Под кодом страница сейчас: три вкладки разной ширины, потому что у них текст разной длины.\n\nВпишите значение вместо ___, потом откройте решение: все три станут одной ширины.', type: 'try', tag: 'пропуски',
        section: 'Место', title: 'Три вкладки <em>поровну</em>', lead: 'Что написать каждой вкладке, чтобы ширина делилась поровну?', minutes: 2, zoom: 1.2, lang: 'css',
        file: 'style.css',
        code: [['index.html', '<div class="tabs">\n  <div class="tab">Кофе</div>\n  <div class="tab">Выпечка и десерты</div>\n  <div class="tab">Чай</div>\n</div>']],
        task: 'Три вкладки делят ширину ряда поровну.', how: '.tabs {\n  display: flex;\n  gap: 20px;\n}\n.tab {\n  flex: ___;\n}',
        answer: '.tabs {\n  display: flex;\n  gap: 20px;\n}\n.tab {\n  flex: 1;\n}',
        page: '<div class="tabs"><div class="tab">Кофе</div><div class="tab">Выпечка и десерты</div><div class="tab">Чай</div></div>',
        base: PAGE + '.tabs{display:flex;gap:20px}', say: ['Каждая вкладка шириной по своему тексту, справа пустое место.', 'У каждой одна доля свободного места: три одинаковые колонки на всю ширину.'],
        answerNotes: '.tabs {\n  display: flex;\n  gap: 20px;\n}\n.tab {\n  flex: 1;   /* одна доля */\n}',
        notes: 'Доп. вопрос: «как сделать вторую вкладку вдвое шире?» flex: 2 у неё.' },
      { optional: true, self: 'Весь урок по шагам на одном контейнере: стрелки показывают главную и поперечную ось. Перед каждым шагом скажите сами, что изменится. На шаге 4 оси поворачиваются.', type: 'axes', id: 'steps', tag: 'оси по шагам', section: 'Место', title: 'Все свойства <em>по шагам</em>',
        lead: 'Главная ось вдоль ряда, поперечная поперёк.', minutes: 2, steps: 7, notes: 'Если осталось время. Перед шагом 4 спросите: «если повернуть в столбик, что будет делать justify-content?»' },
      { self: 'Типичные ошибки с Flexbox. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs',
        tag: 'отладка', section: 'Ошибки', title: 'Почему flex <em>не слушается</em>?', lead: 'Сначала причина словами, потом исправление.', minutes: 3,
        notes: 'Первый вопрос всегда: «кто здесь контейнер и есть ли у него display: flex?» Второй: «это вдоль главной оси или поперёк?»' },
      { type: 'type', project: 'Первый экран музыкального сервиса', tag: 'проект урока', section: 'Практика', title: 'Экран <em>музыкального сервиса</em>', lead: 'Печатаете код и сразу видите, как каждый блок встаёт на своё место.', minutes: 11,
        self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать, вписать свой плейлист и показать друзьям.',
        notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. На втором шаге спросите: «куда теперь смотрит главная ось меню?» Вниз. На третьем: «кто здесь контейнер?» Пластинка, а кнопка её элемент.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` в браузере. Задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Не совпало: перечитайте шаг и слайды урока.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>главная кофейни на flex</em>',
        lead: 'Шапка, меню, карточки с переносом и подвал.', minutes: 22,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «кто контейнер? какая ось?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пять строк по одной и спросите, кто может показать пример из своей практики. Домашка: шапка и услуги автосервиса, свойства выбирают сами.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: профиль на flex. Аватар и имя в ряд, буквы в центре круга, две кнопки одной ширины.\n\nПосле каждого шага проверяйте раскладку в F12: значок flex у контейнера.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>профиль на flex</em>',
        lead: 'Аватар с именем, буквы по центру круга и две кнопки одной ширины.', minutes: 15,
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
        why: 'justify-content работает только у flex-контейнера. Сначала display: flex.',
      },
      {
        title: 'Меню столбиком',
        problem: 'Логотип и меню встали в ряд, а пункты меню всё ещё столбиком.',
        ask: 'Почему flex не дошёл до пунктов меню?',
        task: 'Пункты меню в шапке в ряд.',
        got: 'Логотип и меню в ряд, а пункты меню столбиком.',
        file: 'style.css',
        bad: '.header {\n  display: flex;\n}\n/* li в .nav всё равно столбиком */',
        good: '.header { display: flex; }\n.nav { display: flex; }',
        why: 'flex действует только на прямых детей. Список внутри шапки становится отдельным контейнером.',
      },
      {
        title: 'Не по центру по горизонтали',
        problem: 'Хотели всё по центру, а по горизонтали содержимое прижато влево.',
        ask: 'Какое свойство отвечает за горизонталь в column?',
        task: 'Всё содержимое по центру: и по вертикали, и по горизонтали.',
        got: 'По вертикали по центру, по горизонтали прижато влево.',
        file: 'style.css',
        bad: '.hero {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n}\n/* по горизонтали не по центру */',
        good: '.hero {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n}',
        why: 'В column главная ось вертикальная. По горизонтали теперь выравнивает align-items.',
      },
      {
        title: 'Карточки-полоски',
        problem: 'Хотели: сколько карточек влезет, столько в ряд, остальные ниже. А все 8 сжались в узкие полоски.',
        ask: 'Чего не хватает контейнеру?',
        task: '8 карточек: сколько влезет в ряд, остальные ниже.',
        got: 'Все 8 в одну строку, сжались в узкие полоски.',
        file: 'style.css',
        bad: '.cards {\n  display: flex;\n}\n/* 8 карточек сжались в узкие полоски */',
        good: '.cards {\n  display: flex;\n  flex-wrap: wrap;\n}',
        why: 'По умолчанию flex не переносит, а сжимает. С wrap лишнее уходит на новую строку.',
      },
      {
        title: 'Лишний отступ справа',
        problem: 'Хотели ровные промежутки между пунктами меню, а после последнего лишний отступ.',
        ask: 'Как поставить отступ только между пунктами?',
        task: 'Ровные промежутки между пунктами меню.',
        got: 'После последнего пункта лишний отступ, меню сдвинуто.',
        file: 'style.css',
        bad: '.nav__link {\n  margin-right: 20px;\n}\n/* лишний отступ у последнего */',
        good: '.nav {\n  display: flex;\n  gap: 20px;\n}',
        why: 'gap ставит промежутки только между элементами и задаётся один раз у контейнера.',
      },
      {
        title: 'Кнопки на разной высоте',
        problem: 'Хотели кнопки всех карточек внизу на одной линии, а они на разной высоте.',
        ask: 'Почему margin-top: auto не сработал?',
        task: 'Кнопки всех карточек внизу, на одной линии.',
        got: 'Кнопки стоят сразу под текстом, на разной высоте.',
        file: 'style.css',
        bad: '.card__button {\n  margin-top: auto;\n}\n/* не работает */',
        good: '.card {\n  display: flex;\n  flex-direction: column;\n}\n.card__button { margin-top: auto; }',
        why: 'В обычной карточке margin-top: auto равен нулю: по высоте auto работает во flex. Карточка сама должна стать flex-столбиком.',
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
          ['Кнопки', 'gap · flex: 1', 'одной ширины'],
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
      ['Контейнер', 'flex container', ['`display: flex` пишут родителю.', 'В ряд встают только прямые дети.', '`gap` ставит промежутки между ними.']],
      ['Главная ось', 'justify-content', ['В ряду идёт слева направо.', '`flex-start`, `center`, `flex-end`.', '`space-between`: крайние к краям.']],
      ['Поперечная ось', 'align-items', ['В ряду идёт сверху вниз.', '`stretch` по умолчанию: на всю высоту.', 'Два `center`: точный центр.']],
      ['Столбик', 'flex-direction', ['`column`: друг под другом.', 'Главная ось идёт вниз.', 'По ширине выравнивает `align-items`.']],
      ['Перенос', 'flex-wrap', ['Без него flex сжимает всех в строку.', '`wrap`: лишнее на новую строку.', '`gap` и между строками.']],
      ['Деление места', 'flex · margin auto', ['`flex: 1`: у всех поровну.', '`flex: 1 1 200px`: от 200px и шире.', '`margin-left: auto`: прижать вправо.']],
    ],
    exceptions: [
      'Без `display: flex` justify-content и align-items не работают.',
      'flex действует только на прямых детей, не на внуков.',
      'В column оси меняются: по горизонтали выравнивает align-items.',
      'justify-content не двигает элементы, если свободного места нет.',
      'По умолчанию flex не переносит, а сжимает: нужен wrap.',
      'align-items: stretch растягивает элементы по высоте ряда, поэтому карточки в ряду одной высоты.',
      'gap задают контейнеру, а не элементам.',
      '`margin-left: auto` прижимает вправо элемент flex или блок с заданной шириной.',
      'Кнопка внизу карточки: карточке flex-direction: column, кнопке margin-top: auto.',
      '`text-align: center` центрирует текст, а не flex-элементы.',
    ],
  };
})();
