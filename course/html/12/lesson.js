/* HTML&CSS #12. Адаптив — @media, mobile-first, viewport; transition, transform, box-shadow, :hover. Стандарт 2 (как html/11, js/20): цели, «Как думаете», пропуски с живой страницей. */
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
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги — в <b>style.css</b>; ширина — F12 → значок телефона → 375 · 768 · 1200', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];
  // «Заполните пропуски»: одна страница на телефоне и на компьютере рядом — @media срабатывают по-настоящему
  const DEVICES = [[375, 'Телефон', 0.62], [960, 'Компьютер', 0.42]];
  const CARDS_PAGE = '<section class="cards"><div>Экран</div><div>Батарея</div><div>Чистка</div><div>Стекло</div></section>';
  const CARDS_BASE = '*{box-sizing:border-box}body{margin:0;padding:18px;font:700 34px/1.2 Arial,sans-serif;background:#fff;color:#12313a}.cards{display:grid;grid-template-columns:1fr;gap:14px}.cards div{padding:30px 12px;border-radius:16px;background:#8cb6c0;text-align:center}';
  const HEAD_PAGE = '<header class="header"><b class="logo">Мастер</b><span class="burger">☰</span><nav class="nav"><a>Ремонт</a><a>Цены</a><a>Контакты</a></nav></header><p class="txt">Ремонт телефонов за час</p>';
  const HEAD_BASE = '*{box-sizing:border-box}body{margin:0;font:600 30px/1.3 Arial,sans-serif;background:#fff;color:#1d1f24}.header{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:20px 24px;background:#1d3557;color:#fff}.logo{font-size:34px}.burger{font-size:40px}.nav{display:flex;gap:18px}.nav a{color:#fff}.txt{margin:0;padding:24px}';
  const HOVER_PAGE = '<article class="card">Экран<small>от 1 500 сом</small></article><article class="card">Батарея<small>от 900 сом</small></article>';
  const HOVER_TRY = 'body{margin:0;padding:26px 22px;display:flex;gap:22px;font:700 20px/1.3 Arial,sans-serif;background:#f4f1ea;color:#1d1f24}.card{flex:1;padding:26px 18px;border-radius:14px;background:#fff;border:1px solid #e4e2da;text-align:center}.card small{display:block;margin-top:6px;font-weight:500;font-size:15px;color:#6b6e78}';
  const HOVER_HTML = '<div class="row"><div class="card">Обычная</div><div class="card is-hover">При наведении</div></div>';
  const HOVER_BASE = '.row{display:flex;gap:18px;padding:20px 6px}.card{flex:1;padding:28px 12px;border-radius:14px;background:#fff;border:1px solid #e4e2da;text-align:center;font-weight:700}';

  window.LESSON = {
    track: 'html', n: 12, title: 'Адаптив: @media, mobile-first, анимации', standard: 2,
    materials: {
      joint: { title: 'Практика: адаптивная сетка услуг', files: ['style.css', 'index.html'] },
      solo: { title: 'Дополнительно: шапка с бургером', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: сайт для телефона', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Сайт для телефона»

Страница студии дизайна: первый экран и сетка работ. Делаем по принципу mobile-first: сначала стили для телефона, потом @media (min-width) для планшета и компьютера. И оживляем интерфейс: плавное увеличение кнопки и тень у карточек при наведении.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере. HTML готов, все шаги — в style.css.
3. В style.css 5 шагов. В каждом шаге:
   «Что:» — что сделать;
   «Проверьте:» — что увидеть на странице.
   В шагах 1–2 есть «Как:» — заготовка, вместо ___ впишите своё.
   В шагах 3–5 заготовки нет, только подсказка — пишете сами.
4. Ширину проверяйте так: F12 → значок телефона (Toggle device toolbar) → вверху поставьте 375, 768, 1280.
5. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:».

Что нужно сделать (5 шагов):
• стили для телефона без @media;
• две колонки от 600px;
• четыре колонки и крупный заголовок от 1000px;
• кнопка плавно увеличивается при наведении;
• тень у карточек при наведении.

В конце style.css письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Один сайт —<br><span>все экраны</span>',
      sub: 'Больше половины людей открывают сайты с телефона. Учим страницу перестраиваться под ширину экрана и оживляем её плавными эффектами.',
      goals: [
        ['Включить правило только на широких экранах', 'media', "Правило в `@media (min-width: …)` работает только на широких экранах"],
        ['Сверстать страницу сначала для телефона', 'mobile', "Сначала стили для телефона, потом `min-width` добавляет для шире"],
        ['Сделать плавный эффект при наведении', 'hover', "`transition` пишут у обычного состояния: плавно туда и обратно"],
        ['Найти, почему адаптив не работает', 'debug', "Нет строки viewport или порядок правил не тот: адаптив не сработает"],
      ],
    },
    end: {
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
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      media: {
        prompt: 'экран 700px', cols: 2, lang: 'css',
        items: [
          ['@media (min-width: 600px) {\n  .cards { … }\n}', 'да', 'boolean', 'Сработает ли на экране 700px?', '`min-width: 600px` — «от 600px и шире». 700 больше 600 — правило работает.'],
          ['@media (min-width: 900px) {\n  .cards { … }\n}', 'нет', 'error', 'Сработает ли на экране 700px?', '«От 900px и шире». 700 меньше 900 — правило ждёт экрана пошире.'],
          ['@media (max-width: 768px) {\n  .cards { … }\n}', 'да', 'boolean', 'Сработает ли на экране 700px?', '`max-width` — наоборот: «до 768px». 700 меньше 768 — работает.'],
          ['.cards {\n  gap: 16px;\n}', 'да', 'boolean', 'Работает ли это правило на 700px?', 'Правило без `@media` работает всегда — на любой ширине.'],
        ],
      },
      mobile: {
        prompt: 'что на телефоне?', cols: 2, lang: 'css',
        items: [
          ['.nav { display: none; }\n@media (min-width: 768px) {\n  .nav { display: flex; }\n}', 'скрыто', 'string', 'Видно ли меню на телефоне 375px?', 'Правило без `@media` — для телефона: меню скрыто. `flex` включится только от 768px.'],
          ['.title { font-size: 28px; }\n@media (min-width: 960px) {\n  .title { font-size: 44px; }\n}', '28px', 'number', 'Какой размер заголовка на телефоне?', 'На 375px медиа не срабатывает — работает базовое правило: 28px. 44px — от 960px.'],
          ['@media (min-width: 600px) { … }\n@media (min-width: 960px) { … }', 'оба', 'string', 'Какие медиа работают на экране 1200px?', '1200 больше и 600, и 960 — работают оба. Если они спорят об одном свойстве, побеждает нижний.'],
          ['<head>\n  <!-- нет meta viewport -->\n</head>', 'всё мелко', 'error', 'Что увидит человек с телефона?', 'Без viewport телефон рисует страницу как экран ~980px и уменьшает её. Медиа для телефона не срабатывают.'],
        ],
      },
      hover: {
        prompt: 'что будет?', cols: 2, lang: 'css',
        items: [
          ['.btn:hover {\n  background: #0f2540;\n}', 'пока мышь сверху', 'string', 'Когда кнопка станет тёмной?', '`:hover` работает, только пока над элементом мышь. Убрали мышь — цвет вернулся.'],
          ['.card {\n  transition: transform 0.2s;\n}', 'плавно', 'string', 'Как карточка будет двигаться при наведении?', '`transition` растягивает изменение на 0.2 секунды: не рывком, а плавно.'],
          ['.card:hover {\n  transform: translateY(-4px);\n}', 'нет', 'error', 'Сдвинутся ли соседние карточки?', '`transform` двигает только вид элемента. Его место в потоке не меняется — соседи стоят.'],
          ['.btn:hover {\n  transform: scale(1.1);\n}', 'больше на 10%', 'number', 'Что станет с кнопкой?', '`scale(1.1)` — масштаб: в 1,1 раза больше, то есть на 10%.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): 27.11 ночью, перед первой темой
    scene: { main: { steps: [{ art: 'board', label: 'На телефоне', title: 'МЕНЮ', rows: [['Чай', '50'], ['Кофе', '120'], ['Сок', '90']], say: 'На телефоне меню идёт одной колонкой: блюдо под блюдом, крупно.' }, { art: 'cells', label: 'На табло', title: 'ТАБЛО В КАФЕ', items: ['Чай 50', 'Кофе 120', 'Сок 90'], nums: false, say: 'На большом табло то же меню в три колонки: места хватает.' }, { art: 'editor', label: 'CSS', ok: true, lines: ['.menu { columns: 1 }', '@media (min-width: 768px)'], bad: [2, 0, 25], tip: 'если экран шире', say: 'В CSS так же: сначала стили для телефона, а @media добавляет правила, когда экран шире. Это mobile-first.' }], sum: 'Содержимое одно, раскладка по ширине экрана: сначала телефон.', term: 'media query — медиазапрос' } },

    slides: [
      { self: "Тема урока — адаптив: страница сама перестраивается под ширину экрана, от телефона до компьютера. И плавные эффекты при наведении.\n\nНа обложке — что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: "Прочитайте вслух 4 пункта «вы сможете». Спросите: «кто открывал свой сайт из прошлых уроков на телефоне?» В конце урока вернёмся к этим пунктам на слайде «Проверьте себя»." },
      { self: "Разминка по уроку 10: сетка в три колонки на телефоне шириной 360px. Сетка не знает про ширину экрана, поэтому колонки получатся по ~100px, и текст в них не влезет.\n\nСегодня научим сетку меняться: на телефоне одна колонка, шире — больше.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 10</em>', lead: 'Сетка услуг на телефоне шириной 360px.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 24px;\n}', question: 'Что увидит человек с телефона?', choices: ['Три узкие колонки по ~100px — текст не влезает', 'Одну колонку', 'Две колонки', 'Горизонтальную прокрутку с нормальными карточками'], correct: 0,
        explain: 'Сетка не знает про ширину экрана — три колонки всегда. Сегодня научим её меняться: `@media`.', notes: "Голосование с устройств (кнопка на слайде). 30–70% верных — минута обсудить с соседом и переголосовать." },
      { self: "Разминка по уроку 5: два правила для одного элемента с одинаковым весом — побеждает то, что ниже в файле.\n\nСегодня это решает, сработает ли `@media`: правило для широких экранов должно стоять ниже обычного.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>каскад</em>', lead: 'Урок 5. Сегодня от этого зависит, сработает ли @media.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.title {\n  font-size: 20px;\n}\n.title {\n  font-size: 28px;\n}', question: 'Какой размер будет у .title?', choices: ['28px', '20px', '48px — сложатся', 'Браузер покажет ошибку'], correct: 0,
        explain: 'Вес одинаковый — побеждает правило ниже по файлу: 28px. Сегодня `@media` тоже будет «правилом ниже» — поэтому его пишут после обычных стилей.', notes: "Голосование с устройств. Свяжите с сегодняшним: «@media ниже по файлу — поэтому он перебивает обычное правило»." },
      { self: 'Адаптив похож на меню кафе: на телефоне одна колонка, на большом табло три. Содержимое одно, а раскладка зависит от ширины экрана.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Медиазапрос: <em>меню на телефоне и на табло</em>',
        lead: 'Одно меню, раскладка по ширине.', minutes: 2,
        notes: 'Без кода. Спросите: «меню на телефоне и на табло: блюда разные?» Нет, одни и те же, меняется только раскладка.' },
      { self: "Запись `@media` ещё не объясняли. Экран шириной 700px — подумайте, сработает ли каждое правило, и только потом откройте карточку: под ответом будет объяснение.\n\nОшибиться не страшно: когда сначала думаешь сам, объяснение запоминается лучше.", type: 'guess', demo: 'media', tag: 'как думаете', section: 'Медиазапросы', title: "Как думаете: <em>сработает на 700px?</em>", lead: "Запись @media ещё не объясняли. Скажите свой вариант — потом откроем ответ и разберём почему.", minutes: 2, notes: "Карточки не открывайте сразу: пусть 2–3 человека скажут версии. Подсказка, если молчат: «min — это минимум. Минимум 600 — значит, сколько можно?»" },
      { self: "Настоящая страница в окне нужной ширины, а шкала сверху показывает, где мы сейчас. Перед каждым шагом угадайте, какие правила `@media` сработают.\n\nПоследний шаг напоминает урок 2: без строки `meta viewport` адаптив на телефоне не работает.", type: 'widths', tag: 'ширина экрана', section: 'Медиазапросы', title: 'Ширина экрана → <em>@media</em>', lead: 'Настоящая страница в окне нужной ширины. Шкала — где мы сейчас.', minutes: 2, steps: 7, notes: 'Перед каждым шагом спрашивайте: «какие медиа сработают?». Шаг 7 — связь с уроком 2: без viewport адаптив не работает.' },
      { id: 'media', focus: [[5, 9], [5, 5], [1, 3]], self: "`@media` — правила, которые работают только при условии. Внутри пишутся обычные правила со своими фигурными скобками.\n\n`min-width: 600px` означает «экран шириной 600px и больше». `max-width` — наоборот, «до этой ширины».\n\nКаскад работает как обычно: правило из `@media` ниже по файлу перебивает базовое. Следите за скобками: в конце две подряд — одна закрывает правило, вторая закрывает `@media`.", type: 'theory', tag: 'media', section: 'Медиазапросы', title: '@media — <em>правила по условию</em>', lead: 'Стили внутри @media работают, только когда условие выполнено.', minutes: 3, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.services {\n  grid-template-columns: 1fr;          /* всегда */\n}\n\n@media (min-width: 600px) {          /* от 600px */\n  .services {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}',
        items: [['Синтаксис', '`@media (условие) { правила }` — внутри обычные правила со своими скобками. В конце две `}` подряд.', 'media query — медиазапрос'], ['min-width', '«От этой ширины и больше». `max-width` — «до этой ширины».', 'min-width — минимальная ширина'], ['Каскад работает', 'Медиа-правило ниже по файлу перебивает базовое с тем же весом.', 'cascade — каскад']],
        notes: 'Две фигурные скобки подряд в конце — частая ошибка: закрыли правило, но забыли закрыть @media (или наоборот).' },
      { self: "Попробуйте сами в VS Code: сетка услуг. Слева одна и та же страница на телефоне и на компьютере. Сейчас на обоих одна колонка — на компьютере карточки растянуты на всю ширину.\n\nДобавьте `@media` и откройте решение: телефон останется прежним, а компьютер перестроится.", type: 'try', tag: 'пропуски', section: 'Медиазапросы', title: "Заполните пропуски: <em>две колонки</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение — страница слева перестроится.', minutes: 3, lang: 'css', file: 'style.css',
        code: [['style.css', '/* <section class="cards"> — 4 карточки */\n.cards {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 14px;\n}']], task: "От 600px и шире карточки встают в две колонки. На телефоне остаётся одна.",
        how: "@media (min-width: ___) {\n  .cards {\n    grid-template-columns: ___;\n  }\n}", answer: "@media (min-width: 600px) {\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}",
        page: CARDS_PAGE, base: CARDS_BASE, widths: DEVICES, frameH: 270, say: ["На телефоне и на компьютере одно и то же: одна колонка. На широком экране карточки растянуты.", "Телефон — одна колонка: 375 меньше 600, медиа спит. Компьютер — две: 960 больше 600, медиа сработало."],
        answerNotes: "@media (min-width: 600px) {   /* от 600px */\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}                               /* закрыли @media */", notes: "Спросите 2–3 человек, что вписать. Покажите: телефон не изменился — правило работает только от 600px. Спросите: «а если написать max-width?» → две колонки станут на телефоне, а не на компьютере." },
      { self: "Проверьте себя: экран планшета 800px. Пройдите по правилам сверху вниз: какие условия `@media` выполняются при такой ширине?", type: 'quiz', vote: true, tag: 'проверка', section: 'Медиазапросы', title: 'Сколько <em>колонок</em>?', lead: 'Экран планшета — 800px.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.cards { grid-template-columns: 1fr; }\n\n@media (min-width: 600px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}\n@media (min-width: 1000px) {\n  .cards { grid-template-columns: repeat(4, 1fr); }\n}', question: 'Сколько колонок на 800px?', choices: ['2', '1', '4', '3'], correct: 0,
        explain: '800 ≥ 600 — первое медиа сработало. 800 < 1000 — второе нет. Две колонки.', notes: "Голосование с устройств. 30–70% верных — минута с соседом и переголосовать." },
      { self: "Подход mobile-first ещё не объясняли. Подумайте, что увидит человек с телефона, и только потом откройте карточку.", type: 'guess', demo: 'mobile', tag: 'как думаете', section: 'Mobile-first', title: "Как думаете: <em>что на телефоне?</em>", lead: "Экран телефона — 375px. Сначала свой вариант, потом ответ.", minutes: 2, notes: "Ключевой вопрос к каждой карточке: «какое правило работает без условия?»" },
      { id: 'mobile', focus: [[1, 2], [4, 8], null], self: "Mobile-first — сначала стили для телефона, потом дополнения для экранов пошире.\n\nОбычные стили без `@media` — это телефон: одна колонка. `@media (min-width: 600px)` добавляет планшет, `@media (min-width: 960px)` — компьютер. Простая раскладка — основа, шире — только дополнения: меньше кода и сюрпризов.\n\nИ обязательно строка `meta viewport` в `head` (урок 2). Без неё телефон делает вид, что экран шириной 980px, и медиа для телефона не срабатывают.\n\nПроверять удобно в F12: значок телефона, затем вверху меняйте ширину.", type: 'theory', tag: 'mobile-first', section: 'Mobile-first', title: 'Mobile-first', lead: 'Сначала телефон — потом шире.', minutes: 3, lang: 'css', file: 'style.css',
        code: '/* 1. телефон — без @media */\n.cards { grid-template-columns: 1fr; }\n\n/* 2. планшет — от 600px */\n@media (min-width: 600px) { … }\n\n/* 3. компьютер — от 960px */\n@media (min-width: 960px) { … }',
        items: [['Сначала телефон', 'Обычные стили — для телефона. `min-width` только добавляет для экранов пошире.', 'mobile-first — сначала мобильный'], ['Точки перелома', 'Обычно 600, 768, 960–1024. Ставим там, где вёрстка начинает ломаться.', 'breakpoint — точка перелома'], ['Строка viewport', '`<meta name="viewport" content="width=device-width, initial-scale=1.0">` в head. Без неё адаптив на телефоне не работает.', 'viewport — область просмотра']],
        notes: 'Desktop-first (max-width) тоже встречается в чужих проектах — читать его умеем, пишем mobile-first. Покажите F12 → значок телефона.' },
      { self: "Попробуйте сами в VS Code: шапка сайта. Сейчас на телефоне меню не помещается и налезает на логотип, а бургер ☰ виден даже на компьютере, где он не нужен.\n\nСделайте по mobile-first: на телефоне — только бургер, от 768px — меню, а бургер прячется.", type: 'try', tag: 'пропуски', section: 'Mobile-first', title: "Заполните пропуски: <em>бургер или меню</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение — страница слева изменится.', minutes: 3, lang: 'css', file: 'style.css',
        code: [['index.html', '<header class="header">\n  <b class="logo">Мастер</b>\n  <span class="burger">☰</span>\n  <nav class="nav">\n    <a>Ремонт</a> <a>Цены</a> <a>Контакты</a>\n  </nav>\n</header>']], task: "Телефон: меню скрыто, виден бургер. От 768px: меню в ряд (`flex`), бургер скрыт.",
        how: ".nav { display: ___; }\n\n@media (min-width: ___) {\n  .nav { display: flex; }\n  .burger { display: ___; }\n}", answer: ".nav { display: none; }\n\n@media (min-width: 768px) {\n  .nav { display: flex; }\n  .burger { display: none; }\n}",
        page: HEAD_PAGE, base: HEAD_BASE, widths: DEVICES, frameH: 200, say: ["Телефон: меню налезает на логотип. Компьютер: рядом с меню лишний бургер.", "Телефон: только бургер — меню скрыто обычным правилом. Компьютер: от 768px меню в ряд, бургер спрятан."],
        answerNotes: ".nav { display: none; }       /* телефон */\n\n@media (min-width: 768px) {    /* от 768px */\n  .nav { display: flex; }\n  .burger { display: none; }\n}", notes: "Ответы вслух, потом решение. Спросите: «почему `display: none` для меню написано без @media?» → это телефон, mobile-first." },
      { self: "Проверьте себя: на компьютере всё отлично, а на телефоне мелко и `@media` не срабатывают. Посмотрите на `head` — какой строки из урока 2 не хватает?", type: 'quiz', vote: true, tag: 'что не так', section: 'Mobile-first', title: 'Что <em>не так</em>?', lead: 'На компьютере всё отлично, а на телефоне — мелко и @media не срабатывают.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<head>\n  <meta charset="UTF-8">\n  <title>Мастер</title>\n  <link rel="stylesheet" href="style.css">\n</head>', question: 'Чего не хватает?', choices: ['meta viewport', 'Второго файла стилей', '@media в HTML', 'lang="ru"'], correct: 0,
        explain: 'Без `<meta name="viewport" content="width=device-width, initial-scale=1.0">` телефон считает экран шириной ~980px — медиа для телефона не срабатывают.', notes: 'Это та самая строка из урока 2. Теперь понятно, зачем она.' },
      { self: "Наведение и плавные эффекты ещё не объясняли. Подумайте над каждым вопросом и только потом откройте карточку.", type: 'guess', demo: 'hover', tag: 'как думаете', section: 'Оживляем', title: "Как думаете: <em>что будет при наведении?</em>", lead: "Сначала свой вариант, потом ответ и разбор.", minutes: 2, notes: "Третья карточка — главная: «сдвинутся ли соседи?» Свяжите с уроком 11: relative тоже не двигал соседей." },
      { id: 'hover', focus: [[5, 7], [2, 3], null], self: "`:hover` — правило, которое работает, пока над элементом мышь. Например, кнопка темнеет при наведении.\n\n`transition` делает изменение плавным: что анимировать и сколько секунд. Пишется в обычном правиле, а не в `:hover` — иначе плавным будет только появление, а возврат будет резким.\n\nНа телефоне наведения нет. Поэтому `:hover` — украшение: всё важное должно работать и без него.", type: 'theory', tag: 'hover', section: 'Оживляем', title: ':hover и <em>transition</em>', lead: 'Состояние при наведении и плавный переход к нему.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.button {\n  background: #1d3557;\n  transition: background-color 0.2s;\n}\n.button:hover {\n  background: #0f2540;\n}',
        items: [[':hover', 'Псевдокласс: правило работает, пока над элементом мышь.', 'pseudo-class — псевдокласс'], ['transition', 'Пишем у ОБЫЧНОГО состояния: что анимировать и сколько секунд. Тогда плавно и туда, и обратно.', 'transition — переход'], ['На телефоне', 'Наведения нет — hover для украшения, важное без него тоже должно работать.', 'touch — касание']],
        notes: 'Если transition написать только в :hover — плавным будет только появление, а уход — резким.' },
      { self: "Слева — обычная карточка, справа — она же при наведении: чуть приподнята (`transform: translateY`) и с тенью (`box-shadow`). Вместе с `transition` карточка плавно «всплывает», когда на неё наводят мышь.", type: 'page', demo: 'hover', tag: 'эффекты', section: 'Оживляем', title: 'transform и <em>тень</em>', lead: 'Слева — обычная карточка, справа — как она выглядит при наведении.', minutes: 2, notes: 'Пройдите 4 шага. Перед каждым: «что изменится справа?»' },
      { self: "Попробуйте сами в VS Code: две карточки услуг. Страница на слайде сама «наводит мышь» на карточки — сейчас ничего не происходит, правила `:hover` нет.\n\nДопишите эффект и откройте решение: карточки начнут плавно подниматься и получать тень.", type: 'try', tag: 'пропуски', section: 'Оживляем', title: "Заполните пропуски: <em>карточка всплывает</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение — карточки на странице оживут.', minutes: 3, lang: 'css', zoom: 1.2, file: 'style.css',
        code: [['index.html', '<article class="card">Экран</article>\n<article class="card">Батарея</article>']], task: "При наведении карточка плавно поднимается на 6px и получает мягкую тень. Плавно — и вверх, и обратно.",
        how: ".card {\n  transition: ___ 0.2s, box-shadow 0.2s;\n}\n.card:hover {\n  transform: ___(-6px);\n  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.15);\n}", answer: ".card {\n  transition: transform 0.2s, box-shadow 0.2s;\n}\n.card:hover {\n  transform: translateY(-6px);\n  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.15);\n}",
        page: HOVER_PAGE, base: HOVER_TRY, hover: '.card', say: ["Мышь наводится на карточки, но ничего не меняется: правил `:hover` нет.", "Карточки плавно поднимаются и получают тень — и так же плавно опускаются: `transition` стоит у обычного состояния."],
        answerNotes: ".card {\n  transition: transform 0.2s,  /* плавно */\n              box-shadow 0.2s;\n}\n.card:hover {\n  transform: translateY(-6px); /* вверх */\n  box-shadow: 0 10px 24px\n    rgba(0, 0, 0, 0.15);       /* тень */\n}", notes: "Ответы вслух, потом решение. Спросите: «а если перенести transition в :hover?» → вверх плавно, вниз рывком. Можно навести мышь на окно страницы и самому." },
      { id: 'debug', self: "Шесть типичных ошибок с адаптивом и эффектами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nПорядок проверки: есть ли `meta viewport`? Закрыты ли скобки `@media`? Стоит ли `@media` ниже обычных стилей? Та ли ширина в режиме устройства, что вы думаете?", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему адаптив <em>не работает</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Порядок проверки: есть viewport? скобки @media закрыты? медиа ниже базовых стилей? ширина в режиме устройства та, что думаем?' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Все шаги — в `style.css`: задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Ширину меняйте в F12 → значок телефона. Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>адаптивная сетка</em>', lead: 'Решите до шага: что писать в каждом шаге и что изменится на телефоне и компьютере.', minutes: 24, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите шаг на экране и спросите: «что пишем?» и «что будет на 375 и на 1200?» — потом F5. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены — нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока — так преподаватель увидит, что тема закрыта. Дальше — самостоятельная работа и домашнее задание.", type: 'end', section: 'Итог', minutes: 5, notes: "Пусть каждый про себя ответит на 4 пункта. Потом тест урока (5 минут) — по его ошибкам соберите разминку следующего урока. Дальше — самостоятельная до конца урока. Домашка: сайт студии для телефона, планшета и компьютера." },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 1, notes: 'Не читайте — покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: шапка с бургером. На телефоне видно только кнопку-бургер, а от 768px — обычное меню. Перед каждым шагом спросите себя: что видно на телефоне и что меняется от 768px?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами. После каждого шага проверяйте результат по строке «Проверьте:».", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>шапка с бургером</em>', lead: 'На телефоне — бургер, от 768px — меню.', minutes: 16, notes: 'Для тех, кто сделал практику урока раньше. Ходите по классу, спрашивайте: «что видно на телефоне? что меняется от 768?» Не успели — доделывают дома.' },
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
          ['Телефон', 'grid · 1fr · 28px', 'урок 10: grid'],
          ['Планшет', '@media (min-width: 600px)', 'НОВОЕ: медиазапрос'],
          ['Компьютер', '@media (min-width: 960px)', 'НОВОЕ: точка перелома'],
          ['Плавность', 'transition: 0.2s', 'НОВОЕ: переход'],
          ['Наведение', ':hover · transform · тень', 'НОВОЕ: эффекты'],
        ],
      },
      solo: {
        title: 'Шапка с бургером', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Все шаги — в style.css.',
        tasks: [
          ['Телефон', '.header__nav: none', 'mobile-first'],
          ['От 768px', 'nav flex · burger none', '@media'],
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
