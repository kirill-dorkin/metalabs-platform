/* HTML&CSS #12. Адаптив: @media, mobile-first, viewport и картинки по ширине экрана; :hover, transition, transform, box-shadow. Стандарт 2 (как html/13, js/22): пять тем, у каждой «Как думаете» до и пропуски с живой страницей после. */
(() => {
  // Свой вид «Ширина экрана»: настоящая страница в окне заданной ширины, @media срабатывают сами
  const GRID = '.cards {\n  display: grid;\n  grid-template-columns: 1fr;\n}\n@media (min-width: 600px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}\n@media (min-width: 900px) {\n  .cards { grid-template-columns: repeat(3, 1fr); }\n}';
  const BASE = '*{box-sizing:border-box}body{margin:0;font:16px/1.4 Inter,sans-serif;color:#1d1f24;background:#fff}.top{display:flex;justify-content:space-between;align-items:center;padding:12px 16px;background:#1d3557;color:#fff;font-weight:800}'
    + '.cards{display:grid;gap:12px;padding:16px}.cards div{padding:26px 10px;border-radius:12px;background:#8cb6c0;color:#12313a;font-weight:800;text-align:center}';
  const PAGE = '<div class="top">Мастер<span>ремонт телефонов</span></div><div class="cards"><div>Экран</div><div>Батарея</div><div>Чистка</div><div>Стекло</div><div>Камера</div><div>Динамик</div></div>';
  const GRID_CSS = '.cards{grid-template-columns:1fr}@media (min-width:600px){.cards{grid-template-columns:repeat(2,1fr)}}@media (min-width:900px){.cards{grid-template-columns:repeat(3,1fr)}}';
  const STEPS = [
    { w: 360, code: GRID, css: GRID_CSS, line: [1, 2, 3, 4], say: 'Телефон, 360px. Ни один `@media` не сработал, действуют обычные правила: одна колонка.', term: 'media query — медиазапрос' },
    { w: 600, code: GRID, css: GRID_CSS, line: [5, 6, 7], say: 'Ширина дошла до 600px: сработал `min-width: 600px`, две колонки. Обычные правила тоже действуют, медиазапрос их дополняет.', term: 'min-width — от ширины' },
    { w: 900, code: GRID, css: GRID_CSS, line: [8, 9, 10], say: 'От 900px работают оба медиазапроса. Оба меняют колонки, побеждает нижний в файле: три колонки.', term: 'cascade — каскад' },
    { w: 1200, code: GRID, css: GRID_CSS, line: [8, 9, 10], say: 'На 1200px новых правил нет: те же три колонки, только шире. Следующую точку ставят там, где раскладка начнёт выглядеть плохо.', term: 'breakpoint — точка перелома' },
  ];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги — в <b>style.css</b>; ширина — F12 → значок телефона → 375 · 768 · 1200', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];
  // «Заполните пропуски»: одна страница на телефоне и на компьютере рядом, @media срабатывают по-настоящему
  const DEVICES = [[375, 'Телефон', 0.62], [960, 'Компьютер', 0.42]];
  const CARDS_PAGE = '<section class="cards"><div>Экран</div><div>Батарея</div><div>Чистка</div><div>Стекло</div></section>';
  const CARDS_BASE = '*{box-sizing:border-box}body{margin:0;padding:18px;font:700 34px/1.2 Arial,sans-serif;background:#fff;color:#12313a}.cards{display:grid;grid-template-columns:1fr;gap:14px}.cards div{padding:30px 12px;border-radius:16px;background:#8cb6c0;text-align:center}';
  const HEAD_PAGE = '<header class="header"><b class="logo">Мастер</b><span class="burger">☰</span><nav class="nav"><a>Ремонт</a><a>Цены</a><a>Контакты</a></nav></header><p class="txt">Ремонт телефонов за час</p>';
  const HEAD_BASE = '*{box-sizing:border-box}body{margin:0;font:600 30px/1.3 Arial,sans-serif;background:#fff;color:#1d1f24}.header{display:flex;justify-content:space-between;align-items:center;gap:18px;padding:20px 24px;background:#1d3557;color:#fff}.logo{font-size:34px}.burger{font-size:40px}.nav{display:flex;gap:18px}.nav a{color:#fff}.txt{margin:0;padding:24px}';
  // фото мастерской 1200×600: рисунок вместо файла, чтобы страница на слайде не ходила в сеть
  const PHOTO = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="600"><rect width="1200" height="600" fill="#bfe0f2"/><circle cx="980" cy="150" r="70" fill="#f2b84b"/><polygon points="0,600 260,250 470,470 700,200 1000,520 1200,330 1200,600" fill="#5b8c6e"/><rect x="40" y="40" width="330" height="80" rx="14" fill="#fffdf8"/><text x="205" y="95" font-family="Arial" font-size="44" font-weight="700" text-anchor="middle" fill="#2b2742">1200 × 600</text></svg>');
  const IMG_PAGE = '<h2>Мастерская</h2><img src="' + PHOTO + '" alt="Мастер за работой">';
  const IMG_BASE = '*{box-sizing:border-box}body{margin:0;padding:18px;font:700 34px/1.2 Arial,sans-serif;background:#fff;color:#12313a}h2{margin:0 0 14px;font-size:40px}img{display:block}';
  const BTN_PAGE = '<p class="t">Ремонт телефона за час</p><button class="button">Записаться</button>';
  const BTN_BASE = 'body{margin:0;padding:28px;font:700 24px/1.3 Arial,sans-serif;background:#f4f1ea;color:#1d1f24}.t{margin:0 0 18px}.button{padding:16px 30px;border:0;border-radius:12px;font:inherit;color:#fff;background-color:#1d3557}';
  const HOVER_PAGE = '<article class="card">Экран<small>от 1 500 сом</small></article><article class="card">Батарея<small>от 900 сом</small></article>';
  const HOVER_TRY = 'body{margin:0;padding:26px 22px;display:flex;gap:22px;font:700 20px/1.3 Arial,sans-serif;background:#f4f1ea;color:#1d1f24}.card{flex:1;padding:26px 18px;border-radius:14px;background:#fff;border:1px solid #e4e2da;text-align:center}.card small{display:block;margin-top:6px;font-weight:500;font-size:15px;color:#6b6e78}';

  window.LESSON = {
    track: 'html', n: 12, title: 'Адаптив: @media, mobile-first, анимации', standard: 2,
    materials: {
      joint: { title: 'Практика: адаптивная сетка услуг', files: ['style.css', 'index.html'] },
      solo: { title: 'Дополнительно: шапка с бургером', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: сайт для телефона', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Сайт для телефона»

Страница студии дизайна: первый экран с фото, сетка работ и кнопка звонка. Сначала правила для телефона, потом @media (min-width) для планшета и компьютера. Затем оживляем кнопку и карточки при наведении. Готового кода в задании нет: написано, что должно получиться.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html в браузере. HTML готов, все шаги в style.css.
3. Ширину проверяйте так: F12 → значок телефона (Toggle device toolbar) → вверху поставьте 375, 768, 1280. Перед наведением мыши закройте F12: в режиме телефона мышь работает как палец.
4. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:».

Что нужно сделать (8 шагов):
• первый экран на телефоне;
• фото, которое не вылезает за экран;
• работы в одну колонку;
• от 600px две колонки и широкая первая работа;
• от 1000px четыре колонки и большая первая работа;
• кнопка плавно растёт и темнеет при наведении;
• мягкая тень у работ при наведении;
• кнопка звонка всегда внизу экрана телефона, на компьютере её нет.

В style.css письменно ответьте на 3 вопроса.
Бонус по желанию: свой эффект для первой работы.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Один сайт:<br><span>все экраны</span>',
      sub: 'Больше половины людей открывают сайты с телефона. Учим страницу перестраиваться под ширину экрана и оживляем её плавными эффектами.',
      goals: [
        ['Включить правило только на широких экранах', 'media', '`@media (min-width: 600px)` включает правила от 600px и шире'],
        ['Сверстать страницу сначала для телефона', 'mobile', 'Правила без `@media` для телефона, `min-width` добавляет для шире'],
        ['Вписать страницу и фото в экран телефона', 'fit', 'Нужны строка viewport в head и `max-width: 100%` у картинок'],
        ['Сделать плавную смену цвета при наведении', 'hover', '`transition` пишут у обычного состояния: плавно туда и обратно'],
        ['Приподнять карточку с тенью при наведении', 'lift', '`transform` двигает только вид, соседи стоят; тень даёт `box-shadow`'],
      ],
    },
    end: {
      next: 'Формы и финал HTML&CSS: label, input, select, required и итоговая страница со всем, что прошли.',
    },

    views: {
      // Окно заданной ширины: iframe шириной w, уменьшенный под слайд, медиазапросы настоящие
      widths(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const real = t.w;
        // на телефоне окно уже 780px: масштаб от ширины экрана, иначе страница вылезает вправо
        const boxW = Math.min(780, (window.innerWidth || 1920) - 40), boxH = 330, scale = Math.min(boxW / real, 1.25), frameW = Math.round(real * scale), frameH = boxH;
        const doc = '<!doctype html><html><head><meta charset="utf-8"><style>' + BASE + t.css + '</style></head><body>' + PAGE + '</body></html>';
        const marks = [0, 600, 900, 1200].map((m) => '<i style="left:' + (m / 1200 * 100) + '%">' + m + '</i>').join('');
        return '<div class="pair rs-pair"><div class="pane left"><div class="pane-heading"><span>style.css</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.code, { lang: 'css', active: [].concat(t.line) }) + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div><div class="rs-ruler"><span class="caps">ширина экрана</span><b>' + t.w + 'px</b><div class="rs-scale">' + marks + '<em style="left:' + Math.min(100, t.w / 1200 * 100) + '%"></em></div></div>'
          + '<div class="rs-box"><div class="rs-device" data-scan-skip style="width:' + frameW + 'px;height:' + frameH + 'px"><iframe tabindex="-1" title="Страница" style="width:' + real + 'px;height:' + Math.round(frameH / scale) + 'px;transform:scale(' + scale + ')" srcdoc="' + h.esc(doc) + '"></iframe></div></div></div></div>';
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      media: {
        prompt: 'экран 700px', cols: 2, lang: 'css',
        items: [
          ['@media (min-width: 600px) {\n  .cards { … }\n}', 'да', 'boolean', 'Сработает на экране 700px?', '`min-width: 600px` значит «от 600px и шире». 700 больше 600, правило работает.'],
          ['@media (min-width: 900px) {\n  .cards { … }\n}', 'нет', 'error', 'Сработает на экране 700px?', '«От 900px и шире». 700 меньше 900: правило ждёт экрана пошире.'],
          ['@media (max-width: 768px) {\n  .cards { … }\n}', 'да', 'boolean', 'Сработает на экране 700px?', '`max-width` наоборот: «до 768px». 700 меньше 768, правило работает.'],
          ['.cards {\n  gap: 16px;\n}', 'да', 'boolean', 'Работает это правило на 700px?', 'Правило без `@media` работает на любой ширине.'],
        ],
      },
      mobile: {
        prompt: 'какое правило работает?', cols: 3, lang: 'css',
        items: [
          ['.nav { display: none; }\n@media (min-width: 768px) {\n  .nav { display: flex; }\n}', 'скрыто', 'string', 'Видно меню на 375px?', 'Правило без `@media` для телефона: меню скрыто. `flex` включится от 768px.'],
          ['.title { font-size: 28px; }\n@media (min-width: 960px) {\n  .title { font-size: 44px; }\n}', '28px', 'number', 'Заголовок на 375px?', 'На 375px медиазапрос спит, работает обычное правило: 28px. 44px будет от 960px.'],
          ['@media (min-width: 600px) { … }\n@media (min-width: 960px) { … }', 'оба', 'string', 'Какие работают на 1200px?', '1200 больше и 600, и 960: работают оба. Если спорят об одном свойстве, побеждает нижний.'],
        ],
      },
      fit: {
        prompt: 'телефон 375px', cols: 3,
        items: [
          ['<head>\n  <meta charset="UTF-8">\n  <!-- строки viewport нет -->\n</head>', 'всё мелко', 'error', 'Что на телефоне?', 'Без viewport телефон рисует страницу как экран 980px и уменьшает её. Текст мелкий.'],
          ['<meta name="viewport"\n content="width=device-width">', '375px', 'number', 'Ширина для @media?', '`width=device-width`: ширина страницы равна ширине экрана, 375px.'],
          ['<img src="master.jpg">\n<!-- фото шириной 1200px -->', 'вылезет вбок', 'error', 'Фото на экране 375px?', 'Картинка без правил встаёт в свой размер, 1200px. Страница уедет вбок.'],
        ],
      },
      hover: {
        prompt: 'что будет?', cols: 3, lang: 'css',
        items: [
          ['.button:hover {\n  background-color: #e63946;\n}', 'пока мышь сверху', 'string', 'Когда станет красной?', '`:hover` работает, только пока над кнопкой мышь. Убрали мышь, цвет вернулся.'],
          ['.button {\n  transition:\n    background-color 0.3s;\n}', 'плавно', 'string', 'Как сменится цвет при наведении?', '`transition` растягивает смену цвета на 0.3 секунды.'],
          ['.button:hover {\n  background-color: #e63946;\n  transition: background-color 0.3s;\n}', 'рывком', 'error', 'Мышь ушла. Как вернётся цвет?', 'Мышь ушла, правило `:hover` выключилось вместе с `transition`. Возврат без перехода.'],
        ],
      },
      lift: {
        prompt: 'при наведении', cols: 3, lang: 'css',
        items: [
          ['.card:hover {\n  transform:\n    translateY(-6px);\n}', 'нет', 'error', 'Соседи сдвинутся?', '`transform` двигает только вид карточки, её место остаётся. Как `relative` в уроке 11.'],
          ['.button:hover {\n  transform: scale(1.1);\n}', 'больше на 10%', 'number', 'Что с кнопкой?', '`scale(1.1)`: в 1,1 раза больше, то есть на 10%.'],
          ['.card {\n  box-shadow:\n    0 8px 24px gray;\n}', 'под карточкой', 'string', 'Где будет тень?', 'Первые два числа: сдвиг вправо 0 и вниз 8px. Тень лежит под карточкой.'],
        ],
      },
    },

    // «Без кода» (шаблон движка scene, docs/STANDARD.md §2.6.2): одна страница на телефоне, планшете и ноутбуке
    scene: { main: { steps: [
      { art: 'screens', label: 'Без адаптива', cols: [3, 3, 3], say: 'Сетка в три колонки на всех экранах. На ноутбуке хорошо, а на телефоне карточки узкие и текст не влезает.' },
      { art: 'screens', label: 'Сначала телефон', cols: [1, 1, 1], mark: [0, 1, 2], dim: true, say: 'Сначала пишем правила для телефона: одна колонка. Они работают на любом экране, поэтому на ноутбуке карточки растянуты.' },
      { art: 'screens', label: 'От 600px', cols: [1, 2, 2], mark: [1, 2], dim: true, say: 'Добавляем правило «от 600px две колонки». Планшет и ноутбук шире 600px, правило включилось. Телефон его не замечает.' },
      { art: 'editor', label: 'В CSS', ok: true, lines: ['.cards { 1 колонка }', '@media (min-width: 600px) {', '  .cards { 2 колонки }', '}'], bad: [2, 7, 25], tip: 'от 600px и шире', say: 'В CSS условие пишут в @media. Правила внутри работают, только когда экран шириной от 600 пикселей.' },
    ], sum: 'Сначала правила для телефона, @media добавляет правила для экранов шире.', term: 'media query — медиазапрос' } },

    slides: [
      { self: "Тема урока: адаптив. Страница сама перестраивается под ширину экрана, от телефона до компьютера. Вторая часть урока: плавные эффекты при наведении мыши.\n\nНа обложке пять умений, которые появятся после урока. В конце вернётесь к этому списку и проверите себя.", type: 'cover', section: 'Начало', minutes: 1, notes: "Прочитайте вслух 5 пунктов «вы сможете». Спросите: «кто открывал свой сайт из прошлых уроков на телефоне? Что там было?» В конце урока вернёмся к этим пунктам на слайде «Проверьте себя»." },
      { self: "Разминка по уроку 10: сетка в три колонки на телефоне шириной 360px. Сетка не знает про ширину экрана, поэтому колонки получатся примерно по 100px, и текст в них не влезет.\n\nСегодня научим сетку меняться: на телефоне одна колонка, на экране шире больше.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 10</em>', lead: 'Сетка услуг на телефоне шириной 360px.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.services {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n  gap: 24px;\n}', question: 'Что увидит человек с телефона?', choices: ['Три узкие колонки по ~100px', 'Одну колонку на всю ширину', 'Две колонки по ~170px', 'Три обычные карточки и прокрутку вбок'], correct: 0,
        explain: 'Сетка не знает про ширину экрана: три колонки всегда. 360px минус два промежутка по 24px, делим на три: около 100px. Сегодня научим сетку меняться.', notes: "Голосование с устройств (кнопка на слайде). 30–70% верных: минута обсудить с соседом и переголосовать. Посчитайте вслух: 360 − 48 = 312, делим на 3, выходит 104px." },
      { self: "Разминка по уроку 5: два правила для одного элемента с одинаковым весом. Побеждает то, что ниже в файле.\n\nСегодня от этого зависит, сработает ли `@media`: правило для широких экранов должно стоять ниже обычного.", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>каскад</em>', lead: 'Урок 5. Сегодня от этого зависит, сработает ли @media.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.title {\n  font-size: 20px;\n}\n.title {\n  font-size: 28px;\n}', question: 'Какой размер будет у .title?', choices: ['28px', '20px', '48px, они сложатся', 'Браузер покажет ошибку'], correct: 0,
        explain: 'Вес одинаковый, побеждает правило ниже по файлу: 28px. Сегодня `@media` тоже будет «правилом ниже», поэтому его пишут после обычных стилей.', notes: "Голосование с устройств. Свяжите с сегодняшним: «@media стоит ниже по файлу, поэтому перебивает обычное правило»." },
      { self: 'Одна и та же страница на телефоне (375px), планшете (768px) и ноутбуке (1280px). Сначала её верстают для телефона, потом добавляют правила с условием «если экран шире».\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Медиазапрос: <em>одна страница на трёх экранах</em>',
        lead: 'HTML один, раскладка зависит от ширины экрана.', minutes: 2,
        notes: 'Без кода. Перед шагом 1 спросите: «вы открывали один и тот же сайт с телефона и с ноутбука? Он выглядел одинаково?» На шаге 3: «почему телефон не замечает правило?» (375 меньше 600). Цифры под экранами: ширина в пикселях.' },

      // ── тема 1: @media
      { self: "Запись `@media` ещё не объясняли. Экран шириной 700px: подумайте, сработает ли каждое правило, и только потом откройте карточку. Под ответом будет объяснение.\n\nОшибиться не страшно: после своей догадки объяснение запоминается.", type: 'guess', demo: 'media', tag: 'как думаете', section: 'Медиазапросы', title: "Сработает <em>на 700px</em>?", lead: "Запись @media ещё не объясняли. Сначала свой вариант, потом ответ.", minutes: 2, notes: "Карточки не открывайте сразу: пусть 2–3 человека скажут версии. Подсказка, если молчат: «min значит минимум. Минимум 600: сколько можно?»" },
      { id: 'media', focus: [[7, 7], [8, 11], [1, 5]], self: "Раньше любое правило CSS работало всегда. `@media` добавляет условие: правила внутри работают, только когда экран нужной ширины.\n\n`(min-width: 600px)` читается «экран шириной 600px и больше». На телефоне 375px правило спит, на планшете и ноутбуке работает.\n\nВнутри `@media` пишут обычные правила со своими скобками, поэтому в конце две `}` подряд: первая закрывает правило `.cards`, вторая закрывает `@media`.\n\nОбычное правило `.cards` сверху работает на любой ширине. Медиазапрос стоит ниже по файлу и с тем же селектором, поэтому от 600px его колонки побеждают (каскад, урок 5).", type: 'theory', tag: 'тема 1 из 5', section: 'Медиазапросы', title: '@media: <em>правило с условием</em>', lead: 'Работает, только когда экран нужной ширины.', minutes: 3, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.cards {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 16px;\n}\n\n@media (min-width: 600px) {\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}',
        items: [['Условие', '`min-width: 600px`: от 600px и шире.', 'min-width — от ширины'], ['Внутри', 'Обычное правило. В конце две `}`.', 'media query — медиазапрос'], ['Без условия', 'Работает всегда, медиазапрос ниже перебивает.', 'cascade — каскад']],
        notes: 'Ведите по частям пробелом: условие, правило внутри, обычное правило. Спросите: «на 375px сколько колонок? А на 1000?» Частая ошибка: закрыли правило, а `@media` забыли закрыть. `max-width` («до этой ширины») встретится в чужом коде: читаем наоборот.' },
      { self: "Настоящая страница в окне нужной ширины, шкала сверху показывает, где мы сейчас. Перед каждым шагом угадайте, какие правила `@media` сработают.", type: 'widths', tag: 'ширина экрана', section: 'Медиазапросы', title: 'Ширина экрана и <em>@media</em>', lead: 'Настоящая страница в окне нужной ширины. Шкала показывает, где мы.', minutes: 2, steps: 4, notes: 'Перед каждым шагом спрашивайте: «какие медиазапросы сработают? Сколько колонок?». На шаге 3 главное: работают оба, побеждает нижний.' },
      { self: "Попробуйте сами в VS Code: сетка услуг. Слева одна и та же страница на телефоне и на компьютере. Сейчас на обоих одна колонка, на компьютере карточки растянуты на всю ширину.\n\nДобавьте `@media` и откройте решение: телефон останется прежним, а компьютер перестроится.", type: 'try', tag: 'пропуски', section: 'Медиазапросы', title: "Заполните пропуски: <em>две колонки</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение, и страница слева перестроится.', minutes: 2, lang: 'css', file: 'style.css',
        code: [['style.css', '/* <section class="cards"> с 4 карточками */\n.cards {\n  display: grid;\n  grid-template-columns: 1fr;\n  gap: 14px;\n}']], task: "От 600px и шире карточки встают в две колонки. На телефоне остаётся одна.",
        how: "@media (min-width: ___) {\n  .cards {\n    grid-template-columns: ___;\n  }\n}", answer: "@media (min-width: 600px) {\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}",
        page: CARDS_PAGE, base: CARDS_BASE, widths: DEVICES, frameH: 270, say: ["На телефоне и на компьютере одна колонка. На широком экране карточки растянуты.", "Телефон: одна колонка, 375 меньше 600, медиазапрос спит. Компьютер: две, 960 больше 600, медиазапрос сработал."],
        answerNotes: "@media (min-width: 600px) {   /* от 600px */\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}                               /* закрыли @media */", notes: "Спросите 2–3 человек, что вписать. Покажите: телефон не изменился, правило работает только от 600px. Спросите: «а если написать max-width?» Тогда две колонки будут на телефоне, а не на компьютере." },
      { self: "Проверьте себя: экран планшета 800px. Пройдите по правилам сверху вниз: какие условия `@media` выполняются при такой ширине?", type: 'quiz', vote: true, optional: true, tag: 'проверка', section: 'Медиазапросы', title: 'Сколько <em>колонок</em>?', lead: 'Экран планшета: 800px.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.cards { grid-template-columns: 1fr; }\n\n@media (min-width: 600px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}\n@media (min-width: 1000px) {\n  .cards { grid-template-columns: repeat(4, 1fr); }\n}', question: 'Сколько колонок на 800px?', choices: ['2', '1', '4', '3'], correct: 0,
        explain: '800 больше 600: первый медиазапрос сработал. 800 меньше 1000: второй нет. Две колонки.', notes: "Голосование с устройств, если осталось время. 30–70% верных: минута с соседом и переголосовать." },

      // ── тема 2: mobile-first
      { self: "Подход mobile-first ещё не объясняли. Подумайте, что увидит человек с телефона, и только потом откройте карточку.", type: 'guess', demo: 'mobile', tag: 'как думаете', section: 'Mobile-first', title: "Какое правило <em>сработает</em>?", lead: "Ширина экрана в вопросе карточки. Сначала свой вариант, потом ответ.", minutes: 1, notes: "Главный вопрос к каждой карточке: «какое правило работает без условия?»" },
      { id: 'mobile', focus: [[1, 3], [5, 8], [10, 14]], self: "Mobile-first значит «сначала телефон». Правила без `@media` пишут для самого узкого экрана: одна колонка, заголовок поменьше.\n\nДальше каждый `@media (min-width: …)` добавляет только то, что меняется на экране пошире. Планшету от 600px нужны две колонки, а размер заголовка он берёт из правил телефона.\n\nОт 960px работают оба медиазапроса. Оба меняют колонки, побеждает нижний в файле: три колонки. Заголовок становится 44px.\n\nТочки перелома (600, 960) ставят там, где раскладка начинает выглядеть плохо. Проверяют в браузере: F12, значок телефона, вверху ширина.", type: 'theory', tag: 'тема 2 из 5', section: 'Mobile-first', title: 'Mobile-first: <em>сначала телефон</em>', lead: 'Сначала узкий экран, потом шире.', minutes: 3, lang: 'css', file: 'style.css',
        code: '/* телефон: без @media */\n.cards { grid-template-columns: 1fr; }\n.title { font-size: 28px; }\n\n/* планшет: от 600px */\n@media (min-width: 600px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}\n\n/* компьютер: от 960px */\n@media (min-width: 960px) {\n  .cards { grid-template-columns: repeat(3, 1fr); }\n  .title { font-size: 44px; }\n}',
        items: [['Телефон', 'Без `@media`: одна колонка, заголовок 28px.', 'mobile-first — сначала телефон'], ['Планшет', 'От 600px две колонки, заголовок прежний.', 'breakpoint — точка перелома'], ['Компьютер', 'От 960px работают оба, нижний побеждает.', 'responsive — адаптивный']],
        notes: 'По каждой части спросите: «что видно на 375? на 700? на 1200?». Почему с телефона: для узкого экрана правил меньше всего, остальное добавляется сверху. Desktop-first с `max-width` встретится в чужих проектах: читать умеем, пишем mobile-first. Покажите F12 → значок телефона.' },
      { self: "Попробуйте сами в VS Code: шапка сайта. Сейчас на телефоне меню не помещается и уходит за правый край, а бургер ☰ (кнопка из трёх полосок) виден даже на компьютере, где он не нужен.\n\nСделайте по mobile-first: на телефоне только бургер, от 768px меню, а бургер прячется.", type: 'try', tag: 'пропуски', section: 'Mobile-first', title: "Заполните пропуски: <em>бургер или меню</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение, и страница слева изменится.', minutes: 2, lang: 'css', file: 'style.css',
        code: [['index.html', '<header class="header">\n  <b class="logo">Мастер</b>\n  <span class="burger">☰</span>\n  <nav class="nav">\n    <a>Ремонт</a> <a>Цены</a> <a>Контакты</a>\n  </nav>\n</header>']], task: "Телефон: меню скрыто, виден бургер. От 768px меню стоит в ряд, а бургер скрыт.",
        how: ".nav { display: ___; }\n\n@media (min-width: ___) {\n  .nav { display: flex; }\n  .burger { display: ___; }\n}", answer: ".nav { display: none; }\n\n@media (min-width: 768px) {\n  .nav { display: flex; }\n  .burger { display: none; }\n}",
        page: HEAD_PAGE, base: HEAD_BASE, widths: DEVICES, frameH: 200, say: ["Телефон: меню не помещается и уходит за край. Компьютер: рядом с меню лишний бургер.", "Телефон: только бургер, меню скрыто обычным правилом. Компьютер: от 768px меню в ряд, бургер спрятан."],
        answerNotes: ".nav { display: none; }       /* телефон */\n\n@media (min-width: 768px) {    /* от 768px */\n  .nav { display: flex; }\n  .burger { display: none; }\n}", notes: "Ответы вслух, потом решение. Спросите: «почему `display: none` для меню написано без @media?» Это правило для телефона, mobile-first. Нажатие на бургер (меню открывается) сделаем в JavaScript." },

      // ── тема 3: viewport и картинки
      { self: "Здесь две причины, почему страница плохо выглядит на телефоне. Подумайте над каждой карточкой и только потом откройте ответ.", type: 'guess', demo: 'fit', tag: 'как думаете', section: 'Экран телефона', title: "Что не так <em>на телефоне</em>?", lead: "Строку viewport вы писали в уроке 2. Сегодня видно, зачем она.", minutes: 1, notes: "Первая карточка: вспомните урок 2, где эту строку вставляли в каждый шаблон. Третья: «кто видел сайт, который на телефоне уезжает вбок?»" },
      { id: 'fit', focus: [[3, 4], [8, 8], null], self: "Две причины, почему страница плохо выглядит на телефоне, даже если `@media` написаны верно.\n\nПервая: нет строки `viewport` в `head` (урок 2). Без неё телефон рисует страницу как экран шириной 980px и уменьшает её. Текст мелкий, а медиазапросы видят 980px вместо 375px. `width=device-width` значит «ширина страницы равна ширине экрана», `initial-scale=1.0` значит «открыть без увеличения и уменьшения».\n\nВторая: картинка. Без правил она встаёт в свой настоящий размер. Фото шириной 1200px на телефоне 375px вылезает за край, и страница уезжает вбок.\n\nИсправляет одно правило в style.css: `img { max-width: 100%; height: auto; }`. `max-width: 100%` не даёт картинке стать шире своего блока (урок 7). `height: auto` уменьшает высоту вместе с шириной, и фото не сплющивается.", type: 'theory', tag: 'тема 3 из 5', section: 'Экран телефона', title: 'Страница по ширине <em>телефона</em>', lead: 'Строка в head, правило в CSS.', minutes: 3, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<head>\n  <meta charset="UTF-8">\n  <meta name="viewport"\n        content="width=device-width, initial-scale=1.0">\n  <link rel="stylesheet" href="style.css">\n</head>\n<body>\n  <img src="master.jpg" alt="Мастер за работой">\n</body>',
        items: [['Строка viewport', 'Без неё телефон рисует 980px и уменьшает.', 'viewport — область просмотра'], ['Большое фото', 'Картинка встаёт в свой размер.', 'scroll — прокрутка'], ['Правило для img', '`img { max-width: 100%; height: auto; }`', 'max-width — наибольшая ширина']],
        notes: 'Покажите в F12 (значок телефона): уберите строку viewport, и страница станет мелкой. Спросите: «почему не `width: 100%`?» Маленькую иконку `width: 100%` растянет на весь экран, а `max-width` только не даёт стать шире.' },
      { self: "Попробуйте сами в VS Code: фото мастерской шириной 1200px. Слева одна страница на телефоне и на компьютере: на обоих фото вылезает за край.\n\nВпишите правило и откройте решение: фото встанет по ширине экрана.", type: 'try', tag: 'пропуски', section: 'Экран телефона', title: "Заполните пропуски: <em>фото по ширине экрана</em>", lead: 'Что вписать вместо ___, чтобы фото не вылезало за край?', minutes: 2, lang: 'css', file: 'style.css',
        code: [['index.html', '<h2>Мастерская</h2>\n<img src="master.jpg" alt="Мастер за работой">\n<!-- фото шириной 1200px -->']], task: 'Фото не шире экрана и не сплющено: на телефоне и на компьютере видно целиком.',
        how: 'img {\n  ___: 100%;\n  height: ___;\n}', answer: 'img {\n  max-width: 100%;\n  height: auto;\n}',
        page: IMG_PAGE, base: IMG_BASE, widths: DEVICES, frameH: 250, say: ['Фото 1200px шире обоих экранов: правая часть обрезана, страница уезжает вбок.', 'Фото сжалось до ширины экрана и видно целиком. Высота уменьшилась вместе с шириной.'],
        answerNotes: 'img {\n  max-width: 100%;  /* не шире блока */\n  height: auto;     /* без сплющивания */\n}', notes: 'Спросите 2–3 человек. Частая ошибка: `max-width: 100px` вместо процентов, тогда фото станет крошечным. Спросите: «на компьютере фото растянется шире 1200px?» Нет: max-width только ограничивает.' },

      // ── тема 4: :hover и transition
      { self: "Наведение и плавные эффекты ещё не объясняли. Подумайте над каждым вопросом и только потом откройте карточку.", type: 'guess', demo: 'hover', tag: 'как думаете', section: 'Наведение', title: "Что будет <em>при наведении</em>?", lead: "Сначала свой вариант, потом ответ и разбор.", minutes: 2, notes: "Третья карточка главная: transition внутри :hover. Пусть класс сам догадается, почему обратно рывком." },
      { id: 'hover', focus: [[7, 9], [4, 4], [1, 5]], self: "`:hover` называют псевдоклассом: это состояние элемента «над ним мышь». Правило `.button:hover` работает, пока мышь над кнопкой. Убрали мышь, правило выключилось, цвет вернулся. Двоеточие пишут вплотную: с пробелом (`.button :hover`) правило достанется не кнопке, а элементам внутри неё.\n\n`transition` растягивает изменение во времени: какое свойство менять плавно и за сколько секунд. Без него цвет меняется мгновенно.\n\n`transition` пишут в обычном правиле `.button`. Тогда он действует и при наведении, и при уходе мыши. Если написать его только в `:hover`, он выключится вместе с наведением, и цвет вернётся рывком.\n\nНа телефоне мыши нет, поэтому ссылки, кнопки и цены должны быть видны и без наведения.", type: 'theory', tag: 'тема 4 из 5', section: 'Наведение', title: ':hover и <em>transition</em>', lead: 'Цвет меняется под мышью, плавно.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.button {\n  background-color: #1d3557;\n  color: #ffffff;\n  transition: background-color 0.3s;\n}\n\n.button:hover {\n  background-color: #e63946;\n}',
        items: [[':hover', 'Работает, пока над кнопкой мышь.', 'pseudo-class — псевдокласс'], ['transition', 'Что менять плавно и за сколько секунд.', 'transition — плавный переход'], ['Где писать', 'У обычного `.button`: туда и обратно.', 'state — состояние']],
        notes: 'Наведите мышь на любую кнопку на этом слайде или на сайте: вот :hover. Спросите: «что будет, если перенести transition в :hover?» Вверх плавно, обратно рывком. Секунды пишут с точкой: 0.3s.' },
      { self: "Попробуйте сами в VS Code: кнопка «Записаться». Страница на слайде сама «наводит мышь» на кнопку, сейчас ничего не меняется: правила `:hover` нет.\n\nДопишите правило и откройте решение: кнопка начнёт плавно менять цвет.", type: 'try', tag: 'пропуски', section: 'Наведение', title: "Заполните пропуски: <em>кнопка меняет цвет</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение, и кнопка оживёт.', minutes: 2, lang: 'css', file: 'style.css',
        code: [['index.html', '<p>Ремонт телефона за час</p>\n<button class="button">Записаться</button>']], task: "При наведении фон кнопки становится красным `#e63946`. Плавно, за 0.3 секунды, туда и обратно.",
        how: ".button {\n  background-color: #1d3557;\n  ___: background-color 0.3s;\n}\n.button___ {\n  background-color: #e63946;\n}", answer: ".button {\n  background-color: #1d3557;\n  transition: background-color 0.3s;\n}\n.button:hover {\n  background-color: #e63946;\n}",
        page: BTN_PAGE, base: BTN_BASE, hover: '.button', say: ["Мышь наводится на кнопку, но ничего не меняется: правила `:hover` нет.", "Кнопка плавно краснеет и так же плавно становится синей: `transition` стоит у обычного `.button`."],
        answerNotes: ".button {\n  background-color: #1d3557;\n  transition: background-color 0.3s;  /* плавно */\n}\n.button:hover {                        /* под мышью */\n  background-color: #e63946;\n}", notes: "Ответы вслух, потом решение. Частая ошибка: `.button :hover` с пробелом. Можно навести мышь на окно страницы и самому." },

      // ── тема 5: transform и box-shadow
      { self: "`transform` и `box-shadow` ещё не объясняли. Подумайте над каждым вопросом и только потом откройте карточку.", type: 'guess', demo: 'lift', tag: 'как думаете', section: 'Эффекты', title: "Что сделает <em>transform</em>?", lead: "Новые свойства. Сначала свой вариант, потом ответ.", minutes: 1, notes: "Первая карточка главная: «сдвинутся ли соседи?» Свяжите с уроком 11: relative тоже не двигал соседей." },
      { id: 'lift', focus: [[6, 6], [7, 7], [10, 12]], self: "Карточка «всплывает» при наведении: приподнимается и отбрасывает тень.\n\n`transform: translateY(-6px)` сдвигает карточку на 6px вверх (минус значит вверх). Место карточки на странице не меняется, поэтому соседи не двигаются. Так же вёл себя `relative` в уроке 11.\n\n`box-shadow` рисует тень: сдвиг вправо, сдвиг вниз, размытие и цвет. `rgba(0, 0, 0, 0.15)` это цвет из четырёх чисел. Первые три (0, 0, 0) дают чёрный. Четвёртое говорит, насколько цвет виден: от 0 (не виден совсем) до 1 (виден полностью). 0.15 значит чёрный, видимый на 15%, поэтому тень мягкая.\n\n`scale(1.05)` увеличивает в 1,05 раза, то есть на 5%. Соседей это тоже не двигает.\n\n`transition` в первом правиле перечисляет через запятую оба свойства: и сдвиг, и тень меняются плавно.", type: 'theory', tag: 'тема 5 из 5', section: 'Эффекты', title: 'transform и <em>box-shadow</em>', lead: 'Карточка приподнимается с тенью, соседи стоят.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.card {\n  transition: transform 0.2s, box-shadow 0.2s;\n}\n\n.card:hover {\n  transform: translateY(-6px);\n  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.15);\n}\n\n.button:hover {\n  transform: scale(1.05);\n}',
        items: [['translateY', '6px вверх. Соседи не двигаются.', 'transform — преобразование'], ['box-shadow', 'Сдвиг вправо, вниз, размытие, цвет.', 'box-shadow — тень'], ['scale', '`scale(1.05)`: на 5% больше.', 'scale — масштаб']],
        notes: 'Спросите: «а если сдвинуть карточку через margin-top: -6px?» Тогда соседи поедут вместе с ней. Покажите на любом сайте с карточками: так делают почти все магазины.' },
      { self: "Попробуйте сами в VS Code: две карточки услуг. Страница на слайде сама «наводит мышь» на карточки, сейчас ничего не происходит: правила `:hover` нет.\n\nДопишите эффект и откройте решение: карточки начнут плавно подниматься и получать тень.", type: 'try', tag: 'пропуски', section: 'Эффекты', title: "Заполните пропуски: <em>карточка всплывает</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение, и карточки оживут.', minutes: 2, lang: 'css', zoom: 1.2, file: 'style.css',
        code: [['index.html', '<article class="card">\n  Экран <small>от 1 500 сом</small>\n</article>\n<article class="card">\n  Батарея <small>от 900 сом</small>\n</article>']], task: "При наведении карточка плавно поднимается на 6px и получает мягкую тень. Плавно и вверх, и обратно.",
        how: ".card {\n  transition: ___ 0.2s, box-shadow 0.2s;\n}\n.card:hover {\n  transform: ___(-6px);\n  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.15);\n}", answer: ".card {\n  transition: transform 0.2s, box-shadow 0.2s;\n}\n.card:hover {\n  transform: translateY(-6px);\n  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.15);\n}",
        page: HOVER_PAGE, base: HOVER_TRY, hover: '.card', say: ["Мышь наводится на карточки, но ничего не меняется: правил `:hover` нет.", "Карточки плавно поднимаются, получают тень и так же плавно опускаются: `transition` стоит у обычного состояния."],
        answerNotes: ".card {\n  transition: transform 0.2s,  /* плавно */\n              box-shadow 0.2s;\n}\n.card:hover {\n  transform: translateY(-6px); /* вверх */\n  box-shadow: 0 10px 24px\n    rgba(0, 0, 0, 0.15);       /* тень */\n}", notes: "Ответы вслух, потом решение. Спросите: «а если перенести transition в :hover?» Вверх плавно, вниз рывком. Можно навести мышь на окно страницы и самому." },
      { id: 'debug', self: "Шесть типичных ошибок с адаптивом и эффектами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nПорядок проверки: есть ли `meta viewport`? Закрыты ли скобки `@media`? Стоит ли `@media` ниже обычных стилей? Та ли ширина в режиме устройства, что вы думаете?", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему адаптив <em>не работает</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 3, notes: 'Если осталось время. Порядок проверки: есть viewport? скобки @media закрыты? медиазапрос ниже обычных стилей? ширина в режиме устройства та, что думаем?' },
      { type: 'type', project: 'Открытка «Закат»', tag: 'проект урока', section: 'Практика', title: 'Открытка <em>«Закат»</em>', lead: 'Печатаете код и сразу видите, как садится солнце.', minutes: 10, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. После каждого шага наведите мышь на открытку, на телефоне коснитесь её. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. После шага 1 солнце прыгает рывком, так задумано: плавность добавит шаг 2. Последний шаг виден, когда страница шире 540px. Ждать всех не нужно: не успели, продолжат дома с того же места.' },
      { self: "В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Все шаги — в `style.css`: задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Ширину меняйте в F12 → значок телефона. Перед наведением мыши закройте F12: в режиме телефона мышь работает как палец. Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>адаптивная сетка</em>', lead: 'Решите до шага: что писать в каждом шаге и что изменится на телефоне и компьютере.', minutes: 19, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите шаг на экране и спросите: «что пишем?» и «что будет на 375 и на 1200?» — потом F5. Сценарий — teacher/JOINT-GUIDE.md.' },
      { self: "Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.", type: 'end', section: 'Итог', minutes: 3, notes: "Пусть каждый про себя ответит на 5 пунктов. По ошибкам теста, который ученики пройдут в кабинете перед домашним заданием, соберите разминку следующего урока. Дальше самостоятельная до конца урока. Домашка: сайт студии для телефона, планшета и компьютера." },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: "Дополнительное задание: шапка с бургером. На телефоне видно только кнопку-бургер, а от 768px — обычное меню. Перед каждым шагом спросите себя: что видно на телефоне и что меняется от 768px?\n\nПодсказка «Как:» есть только в первом шаге — дальше пишите сами. После каждого шага проверяйте результат по строке «Проверьте:».", type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>шапка с бургером</em>', lead: 'На телефоне — бургер, от 768px — меню.', minutes: 16, notes: 'Для тех, кто сделал практику урока раньше. Ходите по классу, спрашивайте: «что видно на телефоне? что меняется от 768?» Не успели — доделывают дома.' },
    ],

    bugs: [
      { title: 'Телефон: мелко', problem: 'На телефоне страница выглядит как на компьютере, только мелко.', ask: 'Чего не хватает в head?', task: 'На телефоне версия для телефона, крупно.', got: 'Страница как на компьютере, только мелкая.', lang: 'html', bad: '<head>\n  <meta charset="UTF-8">\n  <title>Мастер</title>\n</head>', good: '<head>\n  <meta charset="UTF-8">\n  <meta name="viewport"\n    content="width=device-width, initial-scale=1.0">\n  <title>Мастер</title>\n</head>', why: 'Без viewport телефон рисует страницу шириной 980px и уменьшает. Медиазапросы для телефона не срабатывают.' },
      { title: 'Две колонки не появились', problem: 'Хотели две колонки от 600px, а на любом экране одна.', ask: 'Почему обычное правило перебило медиазапрос?', task: 'От 600px две колонки карточек.', got: 'На любом экране одна колонка.', file: 'style.css', bad: '@media (min-width: 600px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}\n.cards { grid-template-columns: 1fr; }', good: '.cards { grid-template-columns: 1fr; }\n@media (min-width: 600px) {\n  .cards { grid-template-columns: repeat(2, 1fr); }\n}', why: 'Вес одинаковый, побеждает нижнее. Обычное правило ниже перебило медиазапрос. Медиазапросы пишут после обычных стилей.' },
      { title: 'Подвал сломался', problem: 'Подвал должен выглядеть одинаково на любом экране, а его стили работают только от 600px.', ask: 'Что не закрыли?', task: 'Подвал выглядит одинаково на любом экране.', got: 'Стили подвала работают только от 600px.', file: 'style.css', bad: '@media (min-width: 600px) {\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }\n.footer { … }', good: '@media (min-width: 600px) {\n  .cards {\n    grid-template-columns: repeat(2, 1fr);\n  }\n}\n.footer { … }', why: 'Без последней } всё ниже оказалось внутри медиазапроса и работает только от 600px.' },
      { title: 'Медиазапрос не сработал', problem: 'Хотели другую раскладку от 600px, а она не меняется никогда.', ask: 'Что не так в условии?', task: 'От 600px другая раскладка.', got: 'Раскладка не меняется никогда.', file: 'style.css', bad: '@media (min-width:600 px) { … }', good: '@media (min-width: 600px) { … }', why: 'Число и px пишутся слитно. С пробелом условие неверное, и медиазапрос не сработает никогда.' },
      { title: 'Возврат рывком', problem: 'Карточка поднимается плавно, а обратно опускается рывком.', ask: 'Где должен стоять transition?', task: 'Карточка плавно поднимается и плавно опускается.', got: 'Поднимается плавно, а обратно рывком.', file: 'style.css', bad: '.card:hover {\n  transform: translateY(-4px);\n  transition: transform 0.2s;\n}', good: '.card {\n  transition: transform 0.2s;\n}\n.card:hover {\n  transform: translateY(-4px);\n}', why: 'transition у обычного состояния работает и туда, и обратно. Внутри :hover он выключается вместе с наведением.' },
      { title: 'Грубая тень', problem: 'Хотели мягкую лёгкую тень при наведении, а она тёмная и грубая.', ask: 'Чего не хватает в box-shadow?', task: 'Мягкая лёгкая тень при наведении.', got: 'Тень тёмная и грубая.', file: 'style.css', bad: '.card:hover {\n  box-shadow: 0 8px 24px;\n}\n/* тень слишком тёмная */', good: '.card:hover {\n  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.12);\n}', why: 'Без цвета тень берёт цвет текста. У `rgba(0, 0, 0, 0.12)` четвёртое число 0.12: чёрный виден на 12%, тень мягкая.' },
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
      ['Сначала мобильный', 'mobile-first', '«мобайл-фёрст»', 'обычные правила → шире'],
      ['Адаптивный', 'responsive', '«респонсив»', 'под любой экран'],
      ['Область просмотра', 'viewport', '«вьюпорт»', 'meta viewport'],
      ['Ширина устройства', 'device-width', '«девайс-видс»', 'width=device-width'],
      ['Псевдокласс', 'pseudo-class', '«псевдокласс»', ':hover'],
      ['Плавный переход', 'transition', '«транзишн»', '0.3s'],
      ['Преобразование', 'transform', '«трансформ»', 'translateY(-6px)'],
      ['Сдвиг', 'translate', '«транслейт»', 'translateY(-6px)'],
      ['Масштаб', 'scale', '«скейл»', 'scale(1.05)'],
      ['Тень', 'box-shadow', '«бокс-шэдоу»', '0 10px 24px'],
      ['Цвет с прозрачностью', 'rgba', '«эр-гэ-бэ-а»', 'rgba(0, 0, 0, 0.15)'],
      ['Бургер-меню', 'burger menu', '«бургер»', '☰'],
      ['Режим устройства', 'device toolbar', '«девайс тулбар»', 'F12 → 📱'],
    ],

    summary: [
      ['@media', 'правило с условием', ['`@media (min-width: 600px) { … }`.', 'Работает от 600px и шире.', 'Внутри обычные правила, в конце две `}`.']],
      ['Mobile-first', 'сначала телефон', ['Правила без `@media` для телефона.', '`min-width` добавляет для экранов шире.', 'Медиазапросы ниже обычных правил.']],
      ['viewport · img', 'по ширине телефона', ['Строка `<meta name="viewport" …>` в head.', 'Без неё телефон рисует как 980px.', '`img { max-width: 100%; height: auto; }`.']],
      [':hover · transition', 'наведение', ['`.button:hover` работает под мышью.', '`transition: background-color 0.3s`.', 'transition у обычного состояния.']],
      ['transform · тень', 'эффекты', ['`translateY(-6px)` вверх, `scale(1.05)` больше.', 'Соседи не сдвигаются.', '`box-shadow: 0 10px 24px rgba(…)`.']],
    ],
    exceptions: [
      'Без meta viewport адаптив на телефоне не работает.',
      'Медиазапросы выше обычных стилей проигрывают им в каскаде.',
      'Забытая } у @media затягивает в него всё, что ниже.',
      '`600 px` с пробелом: условие неверное.',
      'Несколько min-width срабатывают вместе, побеждает нижний.',
      'Картинка без max-width встаёт в свой размер и вылезает за экран.',
      'transition у обычного состояния, а не в :hover.',
      'transform не сдвигает соседей, в отличие от margin.',
      'На телефоне нет мыши: важное не прячут в :hover.',
      'Тень без rgba-цвета получается грубой.',
    ],
  };
})();
