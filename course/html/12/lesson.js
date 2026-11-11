/* HTML&CSS #12. Адаптив — @media, mobile-first, viewport; transition, transform, box-shadow, :hover. */
(() => {
  // Свой вид «Ширина экрана»: настоящая страница в окне заданной ширины — @media срабатывают сами
  const GRID = '.cards {\n  display: grid;\n  grid-template-columns: 1fr;\n}\n@media (min-width: 600px) {\n  .cards { grid-template-columns: 1fr 1fr; }\n}\n@media (min-width: 900px) {\n  .cards { grid-template-columns: 1fr 1fr 1fr; }\n}';
  const NAV = '.nav { display: none; }\n.burger { display: block; }\n\n@media (min-width: 768px) {\n  .nav { display: flex; }\n  .burger { display: none; }\n}';
  const BASE = '*{box-sizing:border-box}body{margin:0;font:16px/1.4 Inter,sans-serif;color:#1d1f24;background:#fff}.top{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#1d3557;color:#fff;font-weight:800}'
    + '.nav{gap:14px;font-weight:600}.burger{font-size:22px}.cards{display:grid;gap:12px;padding:16px}.cards div{padding:26px 10px;border-radius:12px;background:#8cb6c0;color:#12313a;font-weight:800;text-align:center}';
  const PAGE = '<div class="top">Мастер<span class="burger">☰</span><span class="nav">Ремонт · Цены · Контакты</span></div><div class="cards"><div>Экран</div><div>Батарея</div><div>Чистка</div><div>Стекло</div><div>Камера</div><div>Динамик</div></div>';
  const GRID_CSS = '.nav{display:none}.cards{grid-template-columns:1fr}@media (min-width:600px){.cards{grid-template-columns:repeat(2,1fr)}}@media (min-width:900px){.cards{grid-template-columns:repeat(3,1fr)}}';
  const NAV_CSS = '.cards{grid-template-columns:repeat(2,1fr)}.nav{display:none}.burger{display:block}@media (min-width:768px){.nav{display:flex}.burger{display:none}}';
  const STEPS = [
    { w: 360, code: GRID, css: GRID_CSS, line: [1, 4], say: 'Телефон, 360px. Ни одно `@media` не сработало — действуют базовые стили: одна колонка. Это и есть mobile-first.', term: 'mobile-first — сначала телефон' },
    { w: 600, code: GRID, css: GRID_CSS, line: [5, 7], say: 'Ширина дошла до 600px — сработало `min-width: 600px`: две колонки. Базовые стили тоже действуют, медиа их дополняет.', term: 'breakpoint — точка перелома' },
    { w: 900, code: GRID, css: GRID_CSS, line: [8, 10], say: 'От 900px работают ОБА медиа-запроса. Нижний в файле побеждает (каскад, урок 5): три колонки.', term: 'media query — медиазапрос' },
    { w: 1200, code: GRID, css: GRID_CSS, line: [8, 10], say: 'На 1200 новых правил нет — остаются три колонки, просто шире. Точки перелома ставим там, где вёрстка ломается.', term: 'min-width — от ширины' },
    { w: 375, code: NAV, css: NAV_CSS, line: [1, 2], say: 'Шапка на телефоне: меню не влезает — прячем, показываем бургер.', term: 'burger menu — бургер-меню' },
    { w: 1024, code: NAV, css: NAV_CSS, line: [4, 7], say: 'От 768px места хватает: меню — flex, бургер прячем. Один HTML, разные стили.', term: 'responsive — адаптивный' },
    { w: 375, noViewport: true, code: '<!-- в head НЕТ строки: -->\n<!-- <meta name="viewport"\n       content="width=device-width"> -->', lang: 'html', css: GRID_CSS, line: [1, 3], say: 'Без meta viewport (урок 2) телефон рисует страницу шириной 980px и уменьшает. Медиа для телефона не срабатывают — всё мелко.', term: 'viewport — область просмотра' },
  ];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'F12 → значок телефона → ширина 375 · 768 · 1200', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];
  const HOVER_HTML = '<div class="row"><div class="card">Обычная</div><div class="card is-hover">При наведении</div></div>';
  const HOVER_BASE = '.row{display:flex;gap:18px;padding:20px 6px}.card{flex:1;padding:28px 12px;border-radius:14px;background:#fff;border:1px solid #e4e2da;text-align:center;font-weight:700}';

  window.LESSON = {
    track: 'html', n: 12, title: 'Адаптив: @media, mobile-first, анимации',
    materials: {
      joint: { title: 'Вместе: адаптивная сетка услуг', files: ['style.css', 'index.html'] },
      solo: { title: 'Самостоятельно: шапка с бургером', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: сайт для телефона', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Сайт для телефона»

Страница студии дизайна: первый экран и сетка работ. Делаем по принципу mobile-first: сначала стили для телефона, потом @media (min-width) для планшета и компьютера. И оживляем интерфейс: плавное увеличение кнопки и тень у карточек при наведении.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере. HTML готов, все шаги — в style.css.
3. Проверяйте на разной ширине: F12 → значок телефона (Toggle device toolbar) → 375, 768, 1280.
4. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:».

Что нужно сделать (5 шагов):
• стили для телефона без @media;
• две колонки от 600px;
• четыре колонки и крупный заголовок от 1000px;
• кнопка плавно увеличивается при наведении;
• тень у карточек при наведении.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Один сайт —<br><span>все экраны</span>',
      sub: 'Больше половины людей открывают сайты с телефона. Учим страницу подстраиваться под ширину экрана и оживляем её плавными эффектами.',
      pills: ['@media', 'min-width', 'mobile-first', 'viewport', 'transition', 'transform', 'box-shadow', ':hover'],
      caption: '@media',
      html: '<div class="rs-cover"><div class="rs-cover-ph"><i></i><i></i><i></i></div><div class="rs-cover-tb"><i></i><i></i><i></i><i></i></div><div class="rs-cover-dt"><i></i><i></i><i></i><i></i><i></i><i></i></div></div>',
    },
    end: {
      h1: 'Сначала телефон.<br><em>Потом шире.</em>',
      p: 'Базовые стили — для телефона, @media (min-width) дополняет их для экранов шире. Без meta viewport адаптив не работает. :hover меняет вид при наведении, transition делает переход плавным, transform двигает и масштабирует, box-shadow даёт тень.',
      tags: ['@media (min-width: 600px)', 'mobile-first', 'meta viewport', 'transition: 0.2s', 'transform · box-shadow'],
      next: 'Формы и финал HTML&CSS: label, input, select, required — и итоговая страница, в которой есть всё, что прошли.',
    },

    page: {
      hover: {
        zoom: 1.5, sayRight: true, heading: 'ОБЫЧНАЯ И ПРИ НАВЕДЕНИИ',
        steps: [
          { lang: 'css', file: 'style.css', html: HOVER_HTML, css: HOVER_BASE, code: '.card {\n  background: #ffffff;\n}', line: 2, label: 'Две одинаковые карточки. Справа будем показывать состояние «при наведении».', term: ':hover — при наведении' },
          { css: HOVER_BASE + '.is-hover{transform:translateY(-8px)}', code: '.card:hover {\n  transform: translateY(-8px);\n}', line: 2, label: '`transform: translateY(-8px)` — сдвиг вверх. Соседи не двигаются: transform не трогает поток.', term: 'transform — преобразование' },
          { css: HOVER_BASE + '.is-hover{transform:translateY(-8px);box-shadow:0 12px 28px rgba(0,0,0,.18)}', code: '.card:hover {\n  transform: translateY(-8px);\n  box-shadow: 0 12px 28px\n    rgba(0, 0, 0, 0.18);\n}', line: [3, 4], label: '`box-shadow`: сдвиг по X, по Y, размытие и цвет. Мягкая тень — карточка «всплыла».', term: 'box-shadow — тень' },
          { css: HOVER_BASE + '.is-hover{transform:scale(1.05);box-shadow:0 12px 28px rgba(0,0,0,.18)}', code: '.card {\n  transition: transform 0.2s,\n              box-shadow 0.2s;\n}\n.card:hover {\n  transform: scale(1.05);\n}', line: [2, 3], label: '`scale(1.05)` — увеличить на 5%. А `transition` у обычного состояния делает переход плавным за 0.2 секунды.', term: 'transition — плавный переход' },
        ],
      },
    },

    views: {
      // Окно заданной ширины: iframe шириной w, уменьшенный под слайд — медиазапросы настоящие
      widths(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const real = t.noViewport ? 980 : t.w;
        const boxW = 780, boxH = 330, scale = Math.min(boxW / real, 1.25), frameW = Math.round(real * scale), frameH = Math.round(Math.min(boxH, t.noViewport ? 760 * scale : boxH));
        const doc = '<!doctype html><html><head><meta charset="utf-8"><style>' + BASE + t.css + '</style></head><body>' + PAGE + '</body></html>';
        const marks = [0, 600, 768, 900, 1200].map((m) => '<i style="left:' + (m / 1200 * 100) + '%">' + m + '</i>').join('');
        return '<div class="pair rs-pair"><div class="pane left"><div class="pane-heading"><span>' + (t.lang ? 'index.html' : 'style.css') + '</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.code, { lang: t.lang || 'css', active: [].concat(t.line) }) + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div><div class="rs-ruler"><span class="caps">ширина экрана</span><b>' + t.w + 'px' + (t.noViewport ? ' · рисует как 980' : '') + '</b><div class="rs-scale">' + marks + '<em style="left:' + Math.min(100, t.w / 1200 * 100) + '%"></em></div></div>'
          + '<div class="rs-box"><div class="rs-device" data-scan-skip style="width:' + frameW + 'px;height:' + frameH + 'px"><iframe tabindex="-1" title="Страница" style="width:' + real + 'px;height:' + Math.round(frameH / scale) + 'px;transform:scale(' + scale + ')" srcdoc="' + h.esc(doc) + '"></iframe></div></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'сработает на 700px?', cols: 4,
        items: [['min-width: 600px', 'да — 700 ≥ 600', 'boolean'], ['min-width: 900px', 'нет — 700 < 900', 'error'], ['max-width: 768px', 'да — 700 ≤ 768', 'boolean'], ['без @media', 'да — всегда', 'boolean'],
          ['transition', 'плавный переход', 'string'], ['scale(1.1)', 'больше на 10%', 'number'], ['translateY(-4px)', 'вверх на 4px', 'number'], ['нет viewport', 'всё мелко', 'error']],
      },
    },

    slides: [
      { self: "Сегодня — адаптив и «оживление» страницы. Больше половины людей открывают сайты с телефона, поэтому страница должна менять раскладку под ширину экрана. А плавные эффекты при наведении делают её живой.\n\nПлан: правила по условию `@media`, подход mobile-first, наведение `:hover` и плавный переход `transition`, сдвиг и тень. В конце — две практики и тест.", type: 'cover', section: 'Начало', minutes: 2, notes: 'Урок адаптива и «оживления». В плане месяца это два урока (адаптив и анимации) — здесь главное из обоих. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { self: "Разминка по прошлым урокам: сетка в три колонки на телефоне шириной 360px. Сетка не знает про ширину экрана, поэтому колонки получатся узкими, по ~100px, и текст в них не влезет.\n\nСегодня научим сетку меняться: на телефоне одна колонка, шире — больше.", type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 10</em>', lead: 'Сетка услуг на телефоне шириной 360px.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 24px;\n}', question: 'Что увидит человек с телефона?', choices: ['Три узкие колонки по ~100px — текст не влезает', 'Одну колонку', 'Две колонки', 'Горизонтальную прокрутку с нормальными карточками'], correct: 0,
        explain: 'Сетка не знает про ширину экрана — три колонки всегда. Сегодня научим её меняться: @media.', notes: 'Откройте любой свой сайт из прошлых уроков на телефоне — пусть увидят проблему вживую.' },
      { self: "`@media` — правила, которые работают только при условии. Внутри пишутся обычные правила со своими фигурными скобками.\n\n`min-width: 600px` означает «экран шириной 600px и больше». `max-width` — наоборот, «до этой ширины».\n\nКаскад работает как обычно: правило из `@media` ниже по файлу перебивает базовое. Следите за скобками: в конце две подряд — одна закрывает правило, вторая закрывает `@media`.", type: 'theory', tag: 'media', section: 'Медиазапросы', title: '@media — <em>правила по условию</em>', lead: 'Стили внутри @media работают, только когда условие выполнено.', minutes: 4, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.services {\n  grid-template-columns: 1fr;          /* всегда */\n}\n\n@media (min-width: 600px) {          /* от 600px */\n  .services {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}',
        items: [['Синтаксис', '`@media (условие) { правила }` — внутри обычные правила со своими скобками.', 'media query — медиазапрос'], ['min-width', '«от этой ширины и больше». max-width — «до этой ширины».', 'min-width — минимальная ширина'], ['Каскад работает', 'Медиа-правило ниже по файлу перебивает базовое с тем же весом.', 'cascade — каскад']],
        notes: 'Две фигурные скобки подряд в конце — частая ошибка: закрыли правило, но забыли закрыть @media (или наоборот).' },
      { self: "Настоящая страница в окне нужной ширины, а шкала сверху показывает, где мы сейчас. Перед каждым шагом угадайте, какие правила `@media` сработают.\n\nПоследний шаг напоминает урок 2: без строки `meta viewport` адаптив на телефоне не работает.", type: 'widths', tag: 'ширина экрана', section: 'Медиазапросы', title: 'Ширина экрана → <em>@media</em>', lead: 'Настоящая страница в окне нужной ширины. Шкала — где мы сейчас.', minutes: 8, steps: 7, notes: 'Перед каждым шагом спрашивайте: «какие медиа сработают?». Шаг 7 — связь с уроком 2: без viewport адаптив не работает.' },
      { self: "Mobile-first — сначала стили для телефона, потом дополнения для экранов пошире.\n\nБазовые стили без `@media` — это телефон: одна колонка. Потом `@media (min-width: 600px)` добавляет планшет, `@media (min-width: 960px)` — компьютер.\n\nТак меньше кода и сюрпризов: простая раскладка — основа, шире — только дополнения. Точку перелома ставят там, где вёрстка начинает ломаться. Проверять удобно в F12: значок телефона, затем меняйте ширину.", type: 'theory', tag: 'mobile-first', section: 'Подход', title: 'Mobile-first', lead: 'Сначала телефон — потом шире.', minutes: 3, lang: 'css', file: 'style.css',
        code: '/* 1. телефон — без @media */\n.cards { grid-template-columns: 1fr; }\n\n/* 2. планшет */\n@media (min-width: 600px) { … }\n\n/* 3. компьютер */\n@media (min-width: 960px) { … }',
        items: [['Почему с телефона', 'Простая раскладка — база; шире — только дополнения. Меньше кода и сюрпризов.', 'mobile-first — сначала мобильный'], ['Точки перелома', 'Типично 600, 768, 960–1024. Ставим там, где вёрстка начинает ломаться.', 'breakpoint — точка перелома'], ['Проверка', 'F12 → значок телефона: меняйте ширину и смотрите, как перестраивается страница.', 'device toolbar — режим устройства']],
        notes: 'Desktop-first (max-width) тоже встречается в чужих проектах — читать его умеем, пишем mobile-first.' },
      { self: "`:hover` — правило, которое работает, пока над элементом мышь. Например, кнопка темнеет при наведении.\n\n`transition` делает изменение плавным: что анимировать и сколько секунд. Пишется в обычном правиле, а не в `:hover` — иначе плавным будет только появление, а возврат будет резким.\n\nНа телефоне наведения нет. Поэтому `:hover` — украшение: всё важное должно работать и без него.", type: 'theory', tag: 'hover', section: 'Оживляем', title: ':hover и <em>transition</em>', lead: 'Состояние при наведении и плавный переход к нему.', minutes: 4, lang: 'css', file: 'style.css',
        code: '.button {\n  background: #1d3557;\n  transition: background-color 0.2s;\n}\n.button:hover {\n  background: #0f2540;\n}',
        items: [[':hover', 'Псевдокласс: правило работает, пока над элементом мышь.', 'pseudo-class — псевдокласс'], ['transition', 'Пишем у ОБЫЧНОГО состояния: что анимировать и сколько секунд.', 'transition — переход'], ['На телефоне', 'Наведения нет — hover для украшения, важное без него тоже должно работать.', 'touch — касание']],
        notes: 'Если transition написать только в :hover — плавным будет только появление, а уход — резким.' },
      { self: "Слева — обычная карточка, справа — она же при наведении: чуть приподнята (`transform: translateY(-4px)`) и с тенью (`box-shadow`). Вместе с `transition` карточка плавно «всплывает», когда на неё наводят мышь.", type: 'page', demo: 'hover', tag: 'эффекты', section: 'Оживляем', title: 'transform и <em>тень</em>', lead: 'Слева — обычная карточка, справа — как она выглядит при наведении.', minutes: 4, notes: 'Покажите вживую в практике: навели — карточка плавно всплыла.' },
      { self: "Проверьте себя: экран планшета 800px. Пройдите по правилам сверху вниз: какие условия `@media` выполняются при такой ширине?", type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Сколько <em>колонок</em>?', lead: 'Экран планшета — 800px.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.cards { grid-template-columns: 1fr; }\n\n@media (min-width: 600px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}\n@media (min-width: 1000px) {\n  .cards { grid-template-columns: repeat(4, 1fr); }\n}', question: 'Сколько колонок на 800px?', choices: ['2', '1', '4', '3'], correct: 0,
        explain: '800 ≥ 600 — сработало первое медиа. 800 < 1000 — второе нет. Две колонки.', notes: '' },
      { self: "Проверьте себя: на компьютере всё отлично, а на телефоне мелко и `@media` не срабатывают. Посмотрите на `head` — какой строки из урока 2 не хватает?", type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'На компьютере всё отлично, а на телефоне — мелко и @media не срабатывают.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<head>\n  <meta charset="UTF-8">\n  <title>Мастер</title>\n  <link rel="stylesheet" href="style.css">\n</head>', question: 'Чего не хватает?', choices: ['meta viewport', 'Второго файла стилей', '@media в HTML', 'lang="ru"'], correct: 0,
        explain: 'Без `<meta name="viewport" content="width=device-width, initial-scale=1.0">` телефон считает экран шириной ~980px.', notes: 'Это та самая строка из урока 2. Теперь понятно, зачем она.' },
      { self: "Закрепление. Верхний ряд: экран 700px — сработает ли правило? Нижний: что делает свойство. Ответьте сами, потом откройте карточку.", type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Сработает <em>или нет</em>?', lead: 'Верхний ряд: экран 700px. Нижний: что делает свойство.', minutes: 3, notes: '' },
      { self: "Шесть типичных ошибок с адаптивом. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nПорядок проверки: есть ли `meta viewport`? Закрыты ли скобки `@media`? Стоит ли `@media` ниже базовых стилей? Та ли ширина в режиме устройства, что вы думаете?", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему адаптив <em>не работает</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Порядок проверки: есть viewport? скобки @media закрыты? медиа ниже базовых стилей? ширина в режиме устройства та, что думаем?' },
      { self: "В классе эту практику делают вместе с преподавателем. Сделайте её сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Все шаги — в `style.css`: задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Ширину проверяйте в F12 → значок телефона. Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>адаптивная сетка</em>', lead: 'Одна колонка на телефоне, две на планшете, три на компьютере — и эффекты при наведении.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Все шаги — в style.css.' },
      { self: "Самостоятельная практика: шапка с бургером. На телефоне видно только кнопку-бургер, а от 768px — обычное меню. Перед каждым шагом спросите себя: что видно на телефоне и что меняется от 768px?\n\nПосле каждого шага проверяйте результат по строке «Проверьте:».", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>шапка с бургером</em>', lead: 'На телефоне — бургер, от 768px — меню.', minutes: 15, notes: 'Подсказка: «что видно на телефоне? что меняется от 768?».' },
      { self: "Словарь урока: как эти вещи называют по-английски — в документации, в инструментах разработчика и в работе.", type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { self: "Ловушки — на них чаще всего ломается адаптив в домашке. Про каждую спросите себя: «почему так?». Если не можете объяснить — вернитесь к слайду с этой темой.", type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают адаптив в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { self: "Урок пройден. Осталось два шага: пройдите тест урока — так преподаватель увидит, что тема закрыта, — и сделайте домашнее задание.", type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: сайт студии для телефона, планшета и компьютера. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Телефон: мелко', problem: 'На телефоне страница выглядит как на компьютере, только мелко.', ask: 'Чего не хватает в head?', task: 'На телефоне — версия для телефона, крупно.', got: 'Страница как на компьютере, только мелкая.', lang: 'html', bad: '<head>\n  <meta charset="UTF-8">\n  <title>Мастер</title>\n</head>', good: '<head>\n  <meta charset="UTF-8">\n  <meta name="viewport"\n    content="width=device-width, initial-scale=1.0">\n  <title>Мастер</title>\n</head>', why: 'Без viewport телефон рисует страницу шириной ~980px и уменьшает. Медиа для телефона не срабатывают.' },
      { title: 'Две колонки не появились', problem: 'Хотели две колонки от 600px, а на любом экране одна.', ask: 'Почему базовое правило перебило медиа?', task: 'От 600px — две колонки карточек.', got: 'На любом экране одна колонка.', file: 'style.css', bad: '@media (min-width: 600px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}\n.cards { grid-template-columns: 1fr; }', good: '.cards { grid-template-columns: 1fr; }\n@media (min-width: 600px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}', why: 'Вес одинаковый — побеждает нижнее. Базовое правило ниже перебило медиа. Медиа — после базовых стилей.' },
      { title: 'Подвал сломался', problem: 'Подвал должен выглядеть одинаково на любом экране, а его стили работают только от 600px.', ask: 'Что не закрыли?', task: 'Подвал выглядит одинаково на любом экране.', got: 'Стили подвала работают только от 600px.', file: 'style.css', bad: '@media (min-width: 600px) {\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }\n.footer { … }', good: '@media (min-width: 600px) {\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}\n.footer { … }', why: 'Без последней } всё ниже оказалось внутри медиа и работает только от 600px.' },
      { title: 'Медиа не сработало', problem: 'Хотели другую раскладку от 600px, а она не меняется никогда.', ask: 'Что не так в условии?', task: 'От 600px — другая раскладка.', got: 'Раскладка не меняется никогда.', file: 'style.css', bad: '@media (min-width:600 px) { … }', good: '@media (min-width: 600px) { … }', why: 'Число и px пишутся слитно. С пробелом условие неверное — медиа не сработает никогда.' },
      { title: 'Возврат рывком', problem: 'Карточка поднимается плавно, а обратно опускается рывком.', ask: 'Где должен стоять transition?', task: 'Карточка плавно поднимается и плавно опускается.', got: 'Поднимается плавно, а обратно — рывком.', file: 'style.css', bad: '.card:hover {\n  transform: translateY(-4px);\n  transition: transform 0.2s;\n}', good: '.card {\n  transition: transform 0.2s;\n}\n.card:hover {\n  transform: translateY(-4px);\n}', why: 'transition у обычного состояния — плавно и туда, и обратно. В :hover — обратно резко.' },
      { title: 'Грубая тень', problem: 'Хотели мягкую лёгкую тень при наведении, а она тёмная и грубая.', ask: 'Чего не хватает в box-shadow?', task: 'Мягкая лёгкая тень при наведении.', got: 'Тень тёмная и грубая.', file: 'style.css', bad: '.card:hover {\n  box-shadow: 0 8px 24px;\n}\n/* тень слишком тёмная */', good: '.card:hover {\n  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);\n}', why: 'Без цвета тень берёт цвет текста — грубо. rgba с прозрачностью 0.1–0.2 — мягкая тень.' },
    ],

    practice: {
      joint: {
        title: 'Адаптивная сетка услуг', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Все шаги — в <b>style.css</b>. Ширину меняйте в режиме устройства (F12).',
        tasks: [
          ['Телефон', 'grid: 1fr', 'урок 10: grid'],
          ['Планшет', '@media (min-width: 600px)', 'НОВОЕ: медиазапрос'],
          ['Компьютер', '@media (min-width: 960px)', 'НОВОЕ: точка перелома'],
          ['Плавность', 'transition: 0.2s', 'НОВОЕ: переход'],
          ['Наведение', ':hover · transform', 'НОВОЕ: тень и сдвиг'],
        ],
      },
      solo: {
        title: 'Шапка с бургером', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Все шаги — в style.css.',
        tasks: [
          ['Телефон', '.nav none', 'mobile-first'],
          ['От 768px', 'nav flex · burger none', 'медиа'],
          ['Ссылки', ':hover · transition', 'плавный цвет'],
        ],
      },
    },

    glossary: [
      ['Медиазапрос', 'media query', '«медиа-квери»', '@media'],
      ['Точка перелома', 'breakpoint', '«брейкпоинт»', '600px'],
      ['Минимальная ширина', 'min-width', '«мин-видс»', '(min-width: 600px)'],
      ['Максимальная ширина', 'max-width', '«макс-видс»', '(max-width: 599px)'],
      ['Сначала мобильный', 'mobile-first', '«мобайл-фёрст»', 'база → шире'],
      ['Адаптивный', 'responsive', '«респонсив»', 'под любой экран'],
      ['Область просмотра', 'viewport', '«вьюпорт»', 'meta viewport'],
      ['Псевдокласс', 'pseudo-class', '«псевдокласс»', ':hover'],
      ['Плавный переход', 'transition', '«транзишн»', '0.2s'],
      ['Преобразование', 'transform', '«трансформ»', 'scale(1.05)'],
      ['Сдвиг', 'translate', '«транслейт»', 'translateY(-4px)'],
      ['Тень', 'box-shadow', '«бокс-шэдоу»', '0 8px 24px'],
      ['Бургер-меню', 'burger menu', '«бургер»', '☰'],
      ['Режим устройства', 'device toolbar', '«девайс тулбар»', 'F12 → 📱'],
    ],

    summary: [
      ['@media', 'media query', ['`@media (min-width: 600px) { … }`.', 'Внутри — обычные правила.', 'Число и px — слитно.']],
      ['Mobile-first', 'сначала телефон', ['Базовые стили — для телефона.', 'min-width добавляет для широких.', 'Медиа — ниже базовых стилей.']],
      ['viewport', 'meta', ['`<meta name="viewport" content="width=device-width…">`.', 'Без него телефон рисует как 980px.', 'Проверка — F12 → режим устройства.']],
      [':hover', 'наведение', ['Правило работает под мышью.', 'На телефоне наведения нет.', 'Важное — не только в hover.']],
      ['transition', 'переход', ['Пишем у обычного состояния.', '`transition: transform 0.2s`.', 'Плавно туда и обратно.']],
      ['transform · тень', 'эффекты', ['`translateY(-4px)` — сдвиг, `scale(1.05)` — масштаб.', 'Не двигает соседей.', '`box-shadow: 0 8px 24px rgba(…)`.']],
    ],
    exceptions: [
      'Без meta viewport адаптив на телефоне не работает.',
      'Медиа выше базовых стилей проигрывают им в каскаде.',
      'Забытая } у @media затягивает в него всё, что ниже.',
      '`600 px` с пробелом — условие неверное.',
      'Несколько min-width срабатывают вместе — побеждает нижнее.',
      'transition — у обычного состояния, не в :hover.',
      'transform не сдвигает соседей — в отличие от margin.',
      'На телефоне нет наведения: не прячьте важное за :hover.',
      'Тень без rgba-цвета получается грубой.',
      'Проверяйте в режиме устройства, а не только сужая окно.',
    ],
  };
})();
