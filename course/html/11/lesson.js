/* HTML&CSS #11. Позиционирование — relative, absolute, fixed, sticky, z-index, inset. */
(() => {
  // Свой вид «Слои и привязки»: настоящая мини-страница; для fixed и sticky она прокручена
  const PAGE = '<header class="h">Утро · меню</header><div class="card c1"><span class="b">Хит</span><b>Раф</b> — 260 сом</div><div class="card c2"><b>Латте</b> — 220 сом</div>'
    + '<p>Свежая обжарка каждую неделю. Зёрна из Эфиопии и Колумбии.</p><p>Работаем с 8:00 до 22:00 без выходных.</p><p>Доставка по Бишкеку — 30 минут.</p><p>Оплата картой и QR.</p><a class="chat">Чат</a>';
  const BASE = 'body{margin:0;padding:0 14px 420px;font:15px/1.5 Inter,sans-serif;color:#1d1f24;background:#fff}.h{padding:8px 12px;margin:0 -14px 10px;background:#1d1f24;color:#fff;font-weight:700}'
    + '.card{padding:14px;margin-bottom:10px;border-radius:10px;background:#fffaf3;border:2px solid #e4e2da}.c2{background:#eef5f8;border-color:#cfe0e8}.b{padding:2px 8px;border-radius:99px;background:#c8f25a;font-size:12px;font-weight:700}'
    + '.chat{display:inline-block;padding:6px 12px;border-radius:99px;background:#6b3e26;color:#fff;font-weight:700}p{margin:0 0 10px}';
  const STEPS = [
    { css: '', code: '/* позиционирования нет:\n   position: static */', say: 'По умолчанию `position: static` — элемент стоит в потоке, там, где его поставил HTML. Плашка «Хит» — просто слово в строке.', term: 'static — обычный поток' },
    { css: '.b{position:relative;top:14px;left:40px}', code: '.badge {\n  position: relative;\n  top: 14px;\n  left: 40px;\n}', line: [2, 4], say: '`relative` — сдвиг от СВОЕГО места. Место в строке осталось пустым — соседи ничего не заметили.', term: 'relative — относительно себя' },
    { css: '.b{position:absolute;top:0;right:0}', code: '.badge {\n  position: absolute;\n  top: 0;\n  right: 0;\n}', line: 2, say: '`absolute` — вынули из потока и поставили по координатам. Но от чего? Родитель не позиционирован — от угла страницы.', term: 'absolute — абсолютное' },
    { css: '.c1{position:relative}.b{position:absolute;top:-10px;right:-10px}', code: '.card {\n  position: relative;\n}\n.badge {\n  position: absolute;\n  top: -10px;\n  right: -10px;\n}', line: 2, say: 'Карточке `relative` — и она стала точкой отсчёта. Плашка теперь в её углу. Минус — чуть за край.', term: 'containing block — точка отсчёта' },
    { css: '.c1{position:relative;z-index:2;box-shadow:0 6px 16px #0002}.c2{position:relative;margin-top:-34px}.b{position:absolute;top:-10px;right:-10px}', code: '.card--hit {\n  position: relative;\n  z-index: 2;\n}\n.card {\n  position: relative;\n  margin-top: -34px;\n}', line: 3, say: 'Карточки наложились. Без z-index сверху та, что ниже в HTML. `z-index: 2` поднимает «Раф» над «Латте».', term: 'z-index — порядок слоёв' },
    { css: '.chat{position:fixed;right:12px;bottom:12px}', scroll: 150, code: '.chat {\n  position: fixed;\n  right: 12px;\n  bottom: 12px;\n}\n/* страница прокручена */', line: 2, say: '`fixed` — привязан к ОКНУ. Страницу прокрутили, а кнопка чата стоит в углу экрана.', term: 'fixed — фиксированное' },
    { css: '.h{position:sticky;top:0}', scroll: 150, code: '.header {\n  position: sticky;\n  top: 0;\n}\n/* страница прокручена */', line: [2, 3], say: '`sticky` — едет вместе со страницей, пока не упрётся в `top: 0`, и там «прилипает». Так делают меню.', term: 'sticky — липкое' },
  ];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги — в <b>style.css</b>; после шага — прокрутить страницу', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 11, title: 'Позиционирование',
    materials: {
      joint: { title: 'Вместе: плашки и липкая шапка', files: ['style.css', 'index.html'] },
      solo: { title: 'Самостоятельно: статус и счётчик', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: плашки и липкое меню', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Плашки и липкое меню»

Каталог кроссовок: меню прилипает к верху при прокрутке, на карточках — плашки «Хит» и «−20%» в разных углах, в углу экрана — кнопка «Наверх», которая не уезжает. Разбираемся со слоями: что поверх чего.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере. HTML и сетка готовы, все шаги — в style.css.
3. После каждого шага: Ctrl+S → F5 → прокрутите страницу и сверьте по «Проверьте:».

Что нужно сделать (5 шагов):
• липкое меню;
• плашка в углу карточки;
• скидка — в другом углу;
• кнопка «Наверх» в углу экрана;
• порядок слоёв через z-index.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Куда угодно —<br><span>по координатам</span>',
      sub: 'Плашка в углу карточки, кнопка чата, которая не уезжает, меню, которое прилипает к верху. Всё это — свойство position и четыре координаты.',
      pills: ['relative', 'absolute', 'fixed', 'sticky', 'top · right · bottom · left', 'z-index', 'inset'],
      caption: 'position',
      html: '<div class="ps-cover"><div class="ps-cover-card"><span>Хит</span><b>Раф</b>260 сом<i>♥</i></div><div class="ps-cover-chat">Чат</div></div>',
    },
    end: {
      h1: 'relative — родителю.<br><em>absolute — ребёнку.</em>',
      p: 'relative сдвигает от своего места и становится точкой отсчёта. absolute вынимает из потока и ставит по координатам от ближайшего позиционированного предка. fixed привязан к окну, sticky прилипает при прокрутке. z-index — кто сверху.',
      tags: ['position: relative', 'absolute + top/right', 'fixed', 'sticky; top: 0', 'z-index'],
      next: 'Адаптив: @media, mobile-first и плавные переходы — сайт, который хорошо выглядит на телефоне.',
    },

    views: {
      // Мини-страница в iframe: позиционирование по шагам; для fixed и sticky — прокрутка
      layers(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const doc = '<!doctype html><html><head><meta charset="utf-8"><style>html{zoom:1.35}' + BASE + t.css + '</style></head><body>' + PAGE + (t.scroll ? '<script>scrollTo(0,' + t.scroll + ')<\/script>' : '') + '</body></html>';
        return '<div class="pair ps-pair"><div class="pane left"><div class="pane-heading"><span>style.css</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.code, { lang: 'css', active: [].concat(t.line || []) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="pane-heading"><span>СТРАНИЦА</span><span>' + (t.scroll ? 'прокручена вниз ↓' : 'вверху') + '</span></div><div class="browser"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">index.html</span></div><iframe class="pv" tabindex="-1" title="Страница" srcdoc="' + h.esc(doc) + '"></iframe></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'какой position?', cols: 4,
        items: [['плашка «Хит»', 'absolute', 'element'], ['родитель плашки', 'relative', 'element'], ['кнопка чата', 'fixed', 'element'], ['липкое меню', 'sticky', 'element'],
          ['сдвиг на 5px', 'relative', 'string'], ['обычный поток', 'static', 'string'], ['absolute один', 'от угла страницы', 'error'], ['z-index static', 'не работает', 'error']],
      },
    },

    slides: [
      { self: "Сегодня — позиционирование. До сих пор элементы стояли в обычном потоке: друг за другом, в ряд или по сетке. Теперь научимся ставить элемент поверх других, в угол карточки или прикреплять к окну.\n\nПлан: пять значений `position`, главная пара `relative` + `absolute`, `fixed` и `sticky`, кто сверху — `z-index`. В конце — две практики и тест.", type: 'cover', section: 'Начало', minutes: 2, notes: 'Урок о том, как выйти из обычного потока. Главная пара — relative у родителя и absolute у ребёнка. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { self: "Разминка по прошлому уроку: `grid-column: 1 / -1` — от первой линии сетки до последней, то есть на всю ширину.\n\nСетка и flex раскладывают элементы в потоке. Сегодня — как поставить элемент по координатам, поверх остальных.", type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 10</em>', lead: 'Сетка каталога.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.catalog {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}\n.promo {\n  grid-column: 1 / -1;\n}', question: 'Где окажется .promo?', choices: ['На всю ширину сетки', 'В первой колонке', 'В последней колонке', 'Вне сетки'], correct: 0,
        explain: '1 / -1 — от первой до последней линии. Сетка и flex раскладывают элементы в потоке. Сегодня — как поставить элемент поверх, по координатам.', notes: '' },
      { self: "Свойство `position` бывает пяти видов.\n\n`static` — обычное поведение по умолчанию: координаты не работают. `relative` — элемент остаётся на месте, но может сдвигаться и служит точкой отсчёта для детей. `absolute` — элемент вынут из потока и стоит по координатам. `fixed` — прикреплён к окну браузера. `sticky` — едет вместе со страницей, а потом прилипает.\n\nКоординаты `top`, `right`, `bottom`, `left` работают у всех, кроме `static`.", type: 'cards', tag: 'пять значений', section: 'position', title: 'Пять значений <em>position</em>', lead: 'От «как обычно» до «прилип к окну».', minutes: 3,
        cards: [['static', 'обычный', 'по умолчанию', 'Стоит в потоке, координаты не работают.', 'поток', '#6b6f7b'], ['relative', 'сдвиг', 'top · left', 'Сдвиг от своего места; точка отсчёта для детей.', 'родитель', '#1d7fb8'], ['absolute', 'по координатам', 'плашка · иконка', 'Вне потока, от позиционированного предка.', 'ребёнок', '#c2531d'], ['fixed', 'к окну', 'чат · наверх', 'Не уезжает при прокрутке.', 'окно', '#7b45d6'], ['sticky', 'липкий', 'меню · заголовок', 'Едет, потом прилипает.', 'top: 0', '#3f8a12']],
        notes: 'Координаты top, right, bottom, left работают у всех, кроме static.' },
      { self: "Настоящая мини-страница. Перед каждым шагом угадайте, где окажется элемент.\n\nГлавная ошибка — на третьем шаге: `absolute` без `relative` у родителя улетает в угол всей страницы. Подумайте, что нужно сделать, чтобы плашка встала в угол именно карточки.", type: 'layers', tag: 'слои и привязки', section: 'position', title: 'Слои и <em>привязки</em>', lead: 'Настоящая мини-страница. Для fixed и sticky она прокручена вниз.', minutes: 8, steps: 7, notes: 'Шаг 3 — главная ошибка: absolute без relative у родителя улетает в угол страницы. Перед шагом 4 спросите: «что нужно, чтобы плашка встала в угол карточки?».' },
      { self: "Главная пара позиционирования.\n\nРодитель (карточка) получает `position: relative`. Сам он никуда не сдвигается, а только говорит детям: «координаты считайте от меня».\n\nРебёнок (плашка) получает `position: absolute`. Он выходит из потока: соседи его не замечают, он лежит поверх. `top: 12px` и `left: 12px` — отступы от верхнего левого угла карточки, `right` и `bottom` — от правого нижнего.\n\nЕсли элемент с `absolute` «улетел» — первым делом проверьте, есть ли `relative` у родителя.", type: 'theory', tag: 'пара', section: 'relative + absolute', title: 'relative + <em>absolute</em>', lead: 'Главная пара позиционирования.', minutes: 4, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.card {\n  position: relative;   /* точка отсчёта */\n}\n.card__badge {\n  position: absolute;   /* вне потока */\n  top: 12px;            /* от верха карточки */\n  left: 12px;           /* от левого края */\n}',
        items: [['Родитель — relative', 'Без сдвигов. Просто говорит детям: «считайте от меня».', 'positioned ancestor — позиционированный предок'], ['Ребёнок — absolute', 'Вынут из потока: соседи его не замечают, он лежит поверх.', 'out of flow — вне потока'], ['Координаты', 'top и left — от верхнего левого угла; right и bottom — от правого нижнего.', 'offset — смещение']],
        notes: 'Если absolute «улетел» — первым делом проверяем, есть ли relative у карточки.' },
      { self: "Оба значения держат элемент на экране, но по-разному.\n\n`fixed` всегда привязан к окну браузера: кнопка чата в углу стоит на месте при любой прокрутке. Места под ним на странице не остаётся.\n\n`sticky` сначала стоит в потоке как обычно, а когда при прокрутке доезжает до `top: 0` — прилипает. Без `top` он не работает. Липкой шапке нужен фон, иначе контент будет просвечивать под ней.", type: 'theory', tag: 'fixed и sticky', section: 'fixed и sticky', title: 'fixed или <em>sticky</em>', lead: 'Оба держатся на экране, но по-разному.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.chat {\n  position: fixed;     /* всегда в углу окна */\n  right: 24px;\n  bottom: 24px;\n}\n.header {\n  position: sticky;    /* прилипает при прокрутке */\n  top: 0;\n}',
        items: [['fixed', 'Привязан к окну браузера, вне потока. Место под ним не остаётся.', 'fixed — фиксированное'], ['sticky', 'В потоке, пока не дошёл до top — потом прилипает. Без top не работает.', 'sticky — липкое'], ['Фон', 'Липкой шапке нужен фон — иначе контент будет просвечивать под ней.', 'background — фон']],
        notes: 'sticky прилипает только в пределах родителя: если родитель короткий — шапка уедет вместе с ним.' },
      { self: "Когда элементы лежат друг на друге, `z-index` решает, кто сверху: у кого число больше, тот и сверху. Без `z-index` сверху тот, кто ниже в HTML.\n\n`z-index` работает только у позиционированных элементов — со `static` он ничего не делает.\n\nУдобно завести «лестницу»: 1 — плашки, 10 — шапка, 20 — плавающие кнопки. `inset: 0` — короткая запись всех четырёх координат по нулю: растянуть элемент на весь родитель.", type: 'theory', tag: 'z-index', section: 'Слои', title: 'z-index — <em>кто сверху</em>', lead: 'Порядок слоёв у позиционированных элементов.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.badge  { position: absolute; z-index: 1; }\n.header { position: sticky;   z-index: 10; }\n.chat   { position: fixed;    z-index: 20; }\n\n/* inset — четыре координаты разом */\n.overlay { position: absolute; inset: 0; }',
        items: [['Больше — выше', 'z-index — число: у кого больше, тот поверх. Без него сверху тот, что ниже в HTML.', 'stacking order — порядок наложения'], ['Только с position', 'У static z-index не работает. Нужен relative, absolute, fixed или sticky.', 'z-index — индекс слоя'], ['inset', '`inset: 0` = top, right, bottom, left по 0 — растянуть на весь родитель.', 'inset — вставка']],
        notes: 'Совет: заводите «лестницу» значений: 1 — плашки, 10 — шапка, 20 — плавающие кнопки, 100 — модальные окна.' },
      { self: "Проверьте себя: у плашки `position: absolute`, но у карточки нет `position: relative`. От чего тогда будут считаться координаты?", type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Куда <em>улетела</em>?', lead: 'Плашка должна быть в углу карточки.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card {\n  padding: 20px;\n}\n.card__badge {\n  position: absolute;\n  top: 10px;\n  right: 10px;\n}', question: 'Где окажется плашка?', choices: ['В углу страницы — у карточки нет position: relative', 'В углу карточки', 'На своём месте в строке', 'Нигде — absolute без width не работает'], correct: 0,
        explain: 'absolute отсчитывается от ближайшего позиционированного предка. Нет такого — от страницы. Нужно `.card { position: relative; }`.', notes: '' },
      { self: "Проверьте себя: у меню `position: sticky`, но оно всё равно уезжает при прокрутке. Чего не хватает, чтобы браузер знал, где прилипать?", type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Меню должно прилипать к верху при прокрутке.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.nav {\n  position: sticky;\n}', question: 'Почему меню уезжает?', choices: ['Нет top: 0 — непонятно, где прилипать', 'sticky не работает у nav', 'Нужен z-index', 'Нужен fixed'], correct: 0,
        explain: 'sticky прилипает, когда доезжает до заданной координаты. Без `top` прилипать некуда.', notes: '' },
      { self: "Закрепление: для каждой задачи решите, какое значение `position` нужно, и только потом откройте карточку.", type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какой <em>position</em>?', lead: 'Задача — какое значение position решит?', minutes: 4, notes: '' },
      { self: "Шесть типичных ошибок с позиционированием. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nПорядок проверки: какой `position` у элемента? У родителя? Есть ли координаты? Кто кого перекрывает?", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему элемент <em>не там</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Порядок проверки: какой position у элемента? У родителя? Есть ли координаты? Кто кого перекрывает — z-index.' },
      { self: "В классе эту практику делают вместе с преподавателем. Сделайте её сами.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` — в браузере. Все шаги — в `style.css`: задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 в браузере → прокрутите страницу и сделайте то, что написано в строке «Проверьте:». Не совпало — перечитайте шаг и слайды урока.", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>плашки и шапка</em>', lead: 'Липкая шапка, плашки и сердечки в углах карточек, кнопка чата.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Все шаги — в style.css.' },
      { self: "Самостоятельная практика: зелёная точка статуса на аватаре и красный счётчик на колокольчике. Перед каждым шагом спросите себя: кто точка отсчёта, в каком углу стоит элемент и можно ли ему выйти за край?\n\nПосле каждого шага проверяйте результат по строке «Проверьте:».", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>статус и счётчик</em>', lead: 'Зелёная точка на аватаре и красный счётчик на колокольчике.', minutes: 15, notes: 'Подсказка: «кто точка отсчёта? в каком углу? можно ли за край?».' },
      { self: "Словарь урока: как эти вещи называют по-английски — в документации, в инструментах разработчика и в работе.", type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { self: "Весь урок на одном экране. Если какая-то строка непонятна — вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).", type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { self: "Ловушки — на них чаще всего ломается позиционирование в домашке. Про каждую спросите себя: «почему так?». Если не можете объяснить — вернитесь к слайду с этой темой.", type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают позиционирование в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { self: "Урок пройден. Осталось два шага: пройдите тест урока — так преподаватель увидит, что тема закрыта, — и сделайте домашнее задание.", type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: каталог кроссовок с плашками, липким меню и кнопкой «Наверх». Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Плашка улетела', problem: 'Хотели плашку «хит» в правом верхнем углу карточки, а она улетела в угол страницы.', ask: 'От чего считается position: absolute?', task: 'Плашка «хит» в правом верхнем углу карточки.', got: 'Плашка в правом верхнем углу страницы.', file: 'style.css', bad: '.card__badge {\n  position: absolute;\n  top: 10px;\n  right: 10px;\n}', good: '.card { position: relative; }\n.card__badge {\n  position: absolute;\n  top: 10px;\n  right: 10px;\n}', why: 'absolute считается от ближайшего позиционированного предка. Нет relative у карточки — от страницы.' },
      { title: 'Меню уезжает', problem: 'Хотели, чтобы меню прилипало к верху экрана, а оно уезжает вместе со страницей.', ask: 'Чего не хватает sticky?', task: 'Меню прилипает к верху экрана при прокрутке.', got: 'Меню уезжает вместе со страницей.', file: 'style.css', bad: '.nav {\n  position: sticky;\n}', good: '.nav {\n  position: sticky;\n  top: 0;\n}', why: 'sticky прилипает к координате. Без top прилипать некуда — меню уезжает.' },
      { title: 'Карточка под соседом', problem: 'Хотели карточку-хит поверх соседней, а она всё равно под соседом.', ask: 'Почему z-index не работает?', task: 'Карточка-хит поверх соседней.', got: 'Всё равно под соседом.', file: 'style.css', bad: '.card--hit {\n  z-index: 5;\n}\n/* всё равно под соседом */', good: '.card--hit {\n  position: relative;\n  z-index: 5;\n}', why: 'z-index работает только у позиционированных элементов.' },
      { title: 'Заголовок спрятался', problem: 'Хотели шапку всегда наверху, а первый заголовок спрятался под неё.', ask: 'Почему контент залез под шапку?', task: 'Шапка всегда наверху, контент виден целиком.', got: 'Первый заголовок спрятался под шапку.', file: 'style.css', bad: '.header {\n  position: fixed;\n  top: 0;\n}\n/* первый заголовок спрятался */', good: '.header {\n  position: sticky;\n  top: 0;\n}', why: 'fixed вынут из потока — контент заезжает под него. sticky остаётся в потоке.' },
      { title: 'Текст просвечивает', problem: 'Липкая шапка работает, но через неё просвечивает текст.', ask: 'Чего не хватает шапке?', task: 'Липкая шапка поверх контента.', got: 'Через шапку видно прокручиваемый текст.', file: 'style.css', bad: '.nav {\n  position: sticky;\n  top: 0;\n}\n/* текст просвечивает */', good: '.nav {\n  position: sticky;\n  top: 0;\n  background: #ffffff;\n  z-index: 10;\n}', why: 'У шапки нет фона — под ней виден прокручиваемый контент. Фон и z-index — обязательно.' },
      { title: 'Сердечко не в углу', problem: 'Хотели сердечко в правом нижнем углу карточки, а оно просто чуть сдвинулось.', ask: 'Какое значение position нужно?', task: 'Сердечко в правом нижнем углу карточки.', got: 'Сердечко сдвинулось, но не в угол.', file: 'style.css', bad: '.card__like {\n  position: relative;\n  right: 12px;\n  bottom: 12px;\n}\n/* сердечко сдвинулось, но не в угол */', good: '.card__like {\n  position: absolute;\n  right: 12px;\n  bottom: 12px;\n}', why: 'relative — сдвиг от своего места. В угол родителя ставит absolute.' },
    ],

    practice: {
      joint: {
        title: 'Плашки и липкая шапка', files: 'index.html · style.css', flow: FLOW, tip: 'HTML и сетка готовы. Все шаги — в <b>style.css</b>. После шагов 1 и 5 — прокрутите.',
        tasks: [
          ['Липкая шапка', 'sticky · top: 0', 'НОВОЕ: sticky'],
          ['Точка отсчёта', '.card relative', 'НОВОЕ: relative'],
          ['Плашка', 'absolute · top · left', 'НОВОЕ: absolute'],
          ['Сердечко', 'right · bottom', 'другой угол'],
          ['Чат', 'fixed · z-index', 'НОВОЕ: fixed, слои'],
        ],
      },
      solo: {
        title: 'Статус и счётчик', files: 'index.html · style.css', flow: FLOW, tip: 'HTML и вид готовы. Все шаги — в style.css.',
        tasks: [
          ['Точки отсчёта', 'relative', 'через запятую'],
          ['Статус', 'absolute · bottom · right', 'в углу'],
          ['Счётчик', 'top: -6px', 'за край'],
        ],
      },
    },

    glossary: [
      ['Позиционирование', 'position', '«позишн»', 'position: relative'],
      ['Обычный поток', 'static', '«статик»', 'по умолчанию'],
      ['Относительное', 'relative', '«рилэйтив»', '.card'],
      ['Абсолютное', 'absolute', '«эбсолют»', '.badge'],
      ['Фиксированное', 'fixed', '«фиксд»', '.chat'],
      ['Липкое', 'sticky', '«стики»', '.header'],
      ['Смещение', 'offset', '«топ, лефт»', 'top: 12px'],
      ['Точка отсчёта', 'containing block', '«контейнинг блок»', 'relative-родитель'],
      ['Вне потока', 'out of flow', '«вне потока»', 'absolute'],
      ['Индекс слоя', 'z-index', '«зет-индекс»', 'z-index: 10'],
      ['Порядок наложения', 'stacking order', '«слои»', 'кто сверху'],
      ['Вставка', 'inset', '«инсет»', 'inset: 0'],
      ['Плашка', 'badge · label', '«бейдж»', '«Хит»'],
      ['Плавающая кнопка', 'floating button', '«флоатинг»', 'чат в углу'],
    ],

    summary: [
      ['position', 'значения', ['static — по умолчанию, в потоке.', 'relative — сдвиг от своего места.', 'absolute, fixed, sticky — ниже.']],
      ['Пара', 'relative + absolute', ['Родителю — `position: relative`.', 'Ребёнку — `absolute` + координаты.', 'Отсчёт — от углов родителя.']],
      ['Координаты', 'top · right · bottom · left', ['top/left — от верхнего левого угла.', 'Отрицательные — за край.', '`inset: 0` — на весь родитель.']],
      ['fixed', 'к окну', ['Не уезжает при прокрутке.', 'Вне потока: место не занимает.', 'Кнопки чата, «наверх».']],
      ['sticky', 'липкое', ['В потоке, прилипает у `top`.', 'Без top не работает.', 'Нужен фон и z-index.']],
      ['z-index', 'слои', ['Больше — выше.', 'Только у позиционированных.', 'Лестница: 1 · 10 · 20 · 100.']],
    ],
    exceptions: [
      'absolute без relative у родителя считается от страницы.',
      'relative сдвигает от своего места — пустое место остаётся.',
      'absolute и fixed выпадают из потока — соседи их не замечают.',
      'sticky без top не прилипает.',
      'Липкой шапке нужен фон, иначе контент просвечивает.',
      'z-index не работает у static.',
      'fixed-шапка закрывает начало страницы — чаще нужен sticky.',
      'Отрицательная координата выводит элемент за край родителя.',
      'right и left вместе растягивают absolute на ширину.',
      'Чтобы перебить left, ставят `left: auto`.',
    ],
  };
})();
