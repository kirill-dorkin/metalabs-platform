/* HTML&CSS #9. Flexbox — оси, justify-content, align-items, направление, перенос, gap, flex-grow. */
(() => {
  // Свой вид «Оси flex»: контейнер, элементы и стрелки осей; justify — по главной, align — по поперечной
  const STEPS = [
    { code: '.box {\n  display: flex;\n}', line: 2, box: 'display:flex', n: 3, say: '`display: flex` у родителя — дети встают в ряд вдоль ГЛАВНОЙ оси: слева направо.', term: 'main axis — главная ось' },
    { code: '.box {\n  display: flex;\n  justify-content: space-between;\n}', line: 3, box: 'display:flex;justify-content:space-between', n: 3, say: '`justify-content` раскладывает элементы по главной оси. `space-between` — крайние к краям, остальное поровну.', term: 'justify-content — выравнивание по главной оси' },
    { code: '.box {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}', line: 4, box: 'display:flex;justify-content:space-between;align-items:center', n: 3, say: '`align-items` выравнивает по ПОПЕРЕЧНОЙ оси — сверху вниз. center — посередине по высоте.', term: 'cross axis — поперечная ось' },
    { code: '.box {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n  align-items: center;\n}', line: 3, box: 'display:flex;flex-direction:column;justify-content:center;align-items:center', n: 3, col: true, say: '`flex-direction: column` — главная ось повернулась вниз. Теперь justify — по вертикали, align — по горизонтали.', term: 'flex-direction — направление' },
    { code: '.box {\n  display: flex;\n  flex-wrap: wrap;\n  gap: 12px;\n}\n.item { width: 150px; }', line: [3, 4], box: 'display:flex;flex-wrap:wrap;gap:12px;align-content:flex-start', item: 'width:150px', n: 7, say: 'Не помещаются — `flex-wrap: wrap` переносит на новую строку. `gap` — расстояние между элементами, без margin.', term: 'wrap · gap — перенос · промежуток' },
    { code: '.box {\n  display: flex;\n  gap: 12px;\n}\n.item:nth-child(2) {\n  flex-grow: 1;\n}', line: 6, box: 'display:flex;gap:12px', grow: 1, n: 3, say: '`flex-grow: 1` — элемент забирает всё свободное место. У двух с grow 1 — делят поровну.', term: 'flex-grow — коэффициент роста' },
    { code: '.box {\n  display: flex;\n  gap: 12px;\n}\n.item:last-child {\n  margin-left: auto;\n}', line: 6, box: 'display:flex;gap:12px', push: true, n: 3, say: '`margin-left: auto` во flex съедает свободное место слева — элемент уезжает вправо. Так в шапке прижимают телефон или кнопку.', term: 'auto margin — автоотступ' },
  ];
  const ITEMS = ['Лого', 'Меню', 'Вход', 'Кофе', 'Чай', 'Какао', 'Раф'];
  const J_HTML = '<div class="box"><span>Лого</span><span>Меню</span><span>Вход</span></div>';
  const J_BASE = '.box{display:flex;padding:10px;background:#f6f3ee;border:2px dashed #9aa0ad;border-radius:10px}.box span{padding:8px 14px;background:#8cb6c0;border-radius:8px;color:#12313a;font-weight:700}';
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги — в <b>style.css</b>; flex — РОДИТЕЛЮ', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 9, title: 'Flexbox',
    materials: {
      joint: { title: 'Вместе: главная кофейни на flex', files: ['style.css', 'index.html'] },
      solo: { title: 'Самостоятельно: профиль на flex', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: шапка и услуги', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Шапка и услуги»

Страница автосервиса: шапка с логотипом, меню и телефоном, прижатым вправо, и три карточки услуг в ряд. Текст в карточках разной длины, а кнопки «Записаться» должны стоять на одной линии внизу — это делаем вложенным flex и margin-top: auto.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере. HTML готов, все шаги — в style.css.
3. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». Во F12 → Elements у flex-контейнера есть значок flex — нажмите, увидите оси.

Что нужно сделать (5 шагов):
• шапка на flex;
• меню в ряд с gap;
• телефон прижать вправо;
• три услуги делят ширину поровну;
• кнопки — внизу карточек на одной линии.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Две оси —<br><span>и всё ровно</span>',
      sub: 'Flexbox раскладывает элементы в ряд или столбик, выравнивает, переносит и делит место. Шапка сайта — за пять строк CSS.',
      pills: ['display: flex', 'главная ось', 'justify-content', 'align-items', 'flex-direction', 'flex-wrap', 'gap', 'flex-grow'],
      caption: 'flexbox',
      html: '<div class="fx-cover"><div class="fx-cover-row"><span>Лого</span><span class="fx-cover-sp"></span><span>Меню</span><span>Вход</span></div><div class="fx-cover-ax"><b>justify-content →</b><b>align-items ↓</b></div></div>',
    },
    end: {
      h1: 'justify — вдоль.<br><em>align — поперёк.</em>',
      p: 'flex задают родителю, дети встают по главной оси. justify-content раскладывает вдоль неё, align-items выравнивает поперёк. column поворачивает оси. wrap переносит, gap — промежутки, flex-grow делит свободное место, margin auto прижимает.',
      tags: ['display: flex', 'justify-content', 'align-items: center', 'flex-wrap: wrap', 'gap: 20px'],
      next: 'Flexbox + Grid: сетки из колонок и строк — grid-template-columns, fr, repeat и gap. Когда flex, а когда grid.',
    },

    page: {
      justify: {
        zoom: 1.7, sayRight: true, heading: 'JUSTIFY-CONTENT',
        steps: [
          { lang: 'css', file: 'style.css', html: J_HTML, css: J_BASE, code: '.box {\n  display: flex;\n}', line: 2, label: 'По умолчанию — `flex-start`: всё прижато к началу главной оси.', term: 'flex-start — к началу' },
          { css: J_BASE + '.box{justify-content:center}', code: '.box {\n  display: flex;\n  justify-content: center;\n}', line: 3, label: '`center` — группа по центру.', term: 'center — по центру' },
          { css: J_BASE + '.box{justify-content:flex-end}', code: '.box {\n  display: flex;\n  justify-content: flex-end;\n}', line: 3, label: '`flex-end` — к концу оси.', term: 'flex-end — к концу' },
          { css: J_BASE + '.box{justify-content:space-between}', code: '.box {\n  display: flex;\n  justify-content: space-between;\n}', line: 3, label: '`space-between` — крайние к краям, промежутки поровну. Шапки сайтов — почти всегда так.', term: 'space-between — промежутки между' },
          { css: J_BASE + '.box{justify-content:space-around}', code: '.box {\n  display: flex;\n  justify-content: space-around;\n}', line: 3, label: '`space-around` — поровну вокруг каждого: у краёв половина промежутка.', term: 'space-around — промежутки вокруг' },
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

    guess: {
      main: {
        prompt: 'какое свойство?', cols: 4,
        items: [['лого ↔ меню', 'justify: space-between', 'string'], ['центр по высоте', 'align-items: center', 'string'], ['в столбик', 'flex-direction: column', 'string'], ['перенос вниз', 'flex-wrap: wrap', 'string'],
          ['20px между', 'gap: 20px', 'number'], ['забрать место', 'flex-grow: 1', 'number'], ['кнопку вправо', 'margin-left: auto', 'string'], ['центр по 2 осям', 'justify + align: center', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'Самый важный урок вёрстки: на flex собирают шапки, меню, карточки, формы. Главная мысль — две оси. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 8</em>', lead: 'Хотели ссылки в ряд.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.promo__text,\n.promo__link {\n  display: flex;\n}', question: 'Почему они всё ещё столбиком?', choices: ['flex задают родителю — .promo', 'Нужен inline-block', 'Нужен flex-direction', 'Ссылки не умеют в flex'], correct: 0,
        explain: 'display: flex — у контейнера, тогда его ДЕТИ встают в ряд. Сегодня — всё о том, как именно они встают.', notes: '' },
      { type: 'theory', tag: 'контейнер', section: 'Основа', title: 'Контейнер и <em>элементы</em>', lead: 'Свойства flex делятся на две группы: для родителя и для детей.', minutes: 4, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.header {               /* контейнер */\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n  gap: 20px;\n}\n.header__phone {        /* элемент */\n  margin-left: auto;\n}',
        items: [['Контейнер', 'Тот, кому `display: flex`. Ему же — justify-content, align-items, direction, wrap, gap.', 'flex container — флекс-контейнер'], ['Элементы', 'Его прямые дети. Им — flex-grow, flex-shrink, flex-basis, order, margin auto.', 'flex item — флекс-элемент'], ['Только дети', 'Внуки не участвуют. Нужно им — делаем ребёнка тоже flex-контейнером.', 'nested flex — вложенный flex']],
        notes: 'В F12 → Elements рядом с flex-контейнером есть значок «flex» — нажмите, и на странице нарисуются границы и промежутки.' },
      { type: 'axes', tag: 'оси', section: 'Основа', title: 'Две <em>оси</em>', lead: 'Главная ось — куда идут элементы, поперечная — поперёк.', minutes: 7, steps: 7, notes: 'Перед шагом 4 спросите: «если повернуть в столбик, что будет делать justify-content?». Это главный момент урока.' },
      { type: 'theory', tag: 'justify', section: 'Выравнивание', title: 'justify-content — <em>вдоль</em>', lead: 'Как разложить элементы по главной оси.', minutes: 3, lang: 'css', file: 'style.css',
        code: 'justify-content: flex-start;    /* к началу */\njustify-content: center;        /* по центру */\njustify-content: flex-end;      /* к концу */\njustify-content: space-between; /* по краям */\njustify-content: space-around;  /* вокруг */',
        items: [['Где работает', 'Только когда есть свободное место по главной оси.', 'free space — свободное место'], ['space-between', 'Крайние к краям, между остальными — поровну. Шапки, панели.', 'space-between'], ['center', 'Всё по центру. Вместе с align-items: center — идеальный центр.', 'centering — центрирование']],
        notes: '' },
      { type: 'page', demo: 'justify', tag: 'justify по шагам', section: 'Выравнивание', title: 'Пять значений <em>justify</em>', lead: 'Один контейнер, меняем только justify-content.', minutes: 3, notes: 'Пусть группа предскажет каждое значение до клика.' },
      { type: 'theory', tag: 'align', section: 'Выравнивание', title: 'align-items — <em>поперёк</em>', lead: 'Как выровнять элементы по поперечной оси.', minutes: 3, lang: 'css', file: 'style.css',
        code: 'align-items: stretch;     /* растянуть (по умолчанию) */\nalign-items: flex-start;  /* к началу */\nalign-items: center;      /* по центру */\nalign-items: flex-end;    /* к концу */\n\n/* центр по обеим осям */\n.box { display: flex;\n  justify-content: center;\n  align-items: center; }',
        items: [['stretch', 'По умолчанию: элементы тянутся на всю высоту контейнера. Отсюда «одинаковые по высоте» карточки.', 'stretch — растянуть'], ['center', 'Лого, меню и кнопка в шапке — на одной линии по центру.', 'align-items — выравнивание поперёк'], ['Идеальный центр', 'justify + align center — знаменитое «поставить по центру» в две строки.', 'centering — центрирование']],
        notes: '' },
      { type: 'theory', tag: 'direction и wrap', section: 'Направление', title: 'Направление, перенос, <em>gap</em>', lead: 'Столбик вместо ряда, перенос и промежутки.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.hero {\n  display: flex;\n  flex-direction: column;  /* столбиком */\n}\n.cards {\n  display: flex;\n  flex-wrap: wrap;          /* переносить */\n  gap: 20px;                /* промежутки */\n}',
        items: [['flex-direction', '`row` (по умолчанию) или `column`. Column поворачивает обе оси.', 'flex-direction — направление'], ['flex-wrap', 'По умолчанию элементы сжимаются в одну строку. `wrap` — переносит лишнее вниз.', 'flex-wrap — перенос'], ['gap', 'Промежуток между элементами — без margin и без лишнего отступа у краёв.', 'gap — промежуток']],
        notes: 'gap — лучшая замена margin-right у пунктов меню: у последнего не будет лишнего хвоста.' },
      { type: 'theory', tag: 'grow', section: 'Направление', title: 'Кто сколько <em>места</em>', lead: 'flex: grow shrink basis — как элементы делят ширину.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.card {\n  flex: 1 1 200px;\n  /* grow 1   — растёт в свободное место\n     shrink 1 — сжимается, если тесно\n     basis 200px — исходная ширина */\n}\n.service { flex: 1; } /* поровну */',
        items: [['flex-grow', 'Доля свободного места: у кого 2 — растёт вдвое быстрее, чем у кого 1.', 'flex-grow — рост'], ['flex-shrink', 'Сжиматься ли при нехватке места. 0 — не сжиматься.', 'flex-shrink — сжатие'], ['flex-basis', 'Исходная ширина до деления места. `flex: 1` — basis 0, все строго поровну.', 'flex-basis — основа']],
        notes: 'Для начала хватит двух записей: flex: 1 (поровну) и flex: 1 1 200px (растут от 200 и переносятся).' },
      { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Как <em>по центру</em>?', lead: 'Квадрат 64×64, внутри буквы «АК».', minutes: 2, lang: 'css', file: 'style.css',
        code: '.avatar {\n  width: 64px;\n  height: 64px;\n  display: flex;\n  /* ? */\n}', question: 'Что дописать, чтобы буквы встали точно в центр?', choices: ['justify-content: center; align-items: center;', 'text-align: center;', 'margin: auto;', 'flex-direction: column;'], correct: 0,
        explain: 'justify — по главной оси (горизонталь), align — по поперечной (вертикаль). Вместе — центр.', notes: '' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Хотели: лого слева, меню справа.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.header {\n  justify-content: space-between;\n}\n/* лого и меню друг под другом */', question: 'Что забыли?', choices: ['display: flex — без него justify-content не работает', 'flex-wrap', 'align-items', 'gap'], correct: 0,
        explain: 'justify-content, align-items, gap — свойства flex-контейнера. Сначала `display: flex`.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какое <em>свойство</em>?', lead: 'Задача — какое свойство flex её решит?', minutes: 4, notes: 'Пусть отвечают командами: кто быстрее назовёт свойство и значение.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему flex <em>не слушается</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Порядок проверки: у кого display: flex? Это тот же элемент, которому я пишу justify? Свойство для контейнера или для элемента?' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>главная на flex</em>', lead: 'Шапка, меню, главный экран, карточки с переносом и подвал.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Все шаги — в style.css.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>профиль</em>', lead: 'Аватар и текст в ряд, буквы по центру круга, кнопки.', minutes: 15, notes: 'Подсказка: «кто здесь контейнер? по какой оси выравниваем?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают flex в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: шапка автосервиса и три услуги с кнопками на одной линии. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Шапка не разъехалась', problem: 'Хотели логотип слева и меню справа, а всё стоит друг под другом.', ask: 'Почему justify-content ничего не сделал?', task: 'Логотип слева, меню справа.', got: 'Всё стоит как стояло, друг под другом.', file: 'style.css', bad: '.header {\n  justify-content: space-between;\n}', good: '.header {\n  display: flex;\n  justify-content: space-between;\n}', why: 'justify-content работает только у flex-контейнера.' },
      { title: 'Меню столбиком', problem: 'Логотип и меню встали в ряд, а пункты меню — всё ещё столбиком.', ask: 'Почему flex не дошёл до пунктов меню?', task: 'Пункты меню в шапке — в ряд.', got: 'Логотип и меню в ряд, а пункты меню — столбиком.', file: 'style.css', bad: '.header {\n  display: flex;\n}\n/* li в .nav всё равно столбиком */', good: '.header { display: flex; }\n.nav { display: flex; }', why: 'flex распространяется только на прямых детей. Список внутри — отдельный контейнер.' },
      { title: 'Не по центру по горизонтали', problem: 'Хотели всё по центру, а по горизонтали содержимое прижато влево.', ask: 'Какое свойство отвечает за горизонталь в column?', task: 'Всё содержимое по центру — и по вертикали, и по горизонтали.', got: 'По вертикали по центру, по горизонтали — прижато влево.', file: 'style.css', bad: '.hero {\n  display: flex;\n  flex-direction: column;\n  justify-content: center;\n}\n/* по горизонтали не по центру */', good: '.hero {\n  display: flex;\n  flex-direction: column;\n  align-items: center;\n}', why: 'В column главная ось вертикальная. По горизонтали теперь отвечает align-items.' },
      { title: 'Карточки-полоски', problem: 'Хотели: сколько карточек влезет — в ряд, остальные ниже. А все 8 сжались в узкие полоски.', ask: 'Чего не хватает контейнеру?', task: '8 карточек: сколько влезет в ряд, остальные — ниже.', got: 'Все 8 в одну строку, сжались в узкие полоски.', file: 'style.css', bad: '.cards {\n  display: flex;\n}\n/* 8 карточек сжались в узкие полоски */', good: '.cards {\n  display: flex;\n  flex-wrap: wrap;\n}', why: 'По умолчанию flex не переносит, а сжимает. wrap — лишнее уходит на новую строку.' },
      { title: 'Лишний отступ справа', problem: 'Хотели ровные промежутки между пунктами меню, а после последнего — лишний отступ.', ask: 'Как поставить отступ только между пунктами?', task: 'Ровные промежутки между пунктами меню.', got: 'После последнего пункта лишний отступ, меню сдвинуто.', file: 'style.css', bad: '.nav__link {\n  margin-right: 20px;\n}\n/* лишний отступ у последнего */', good: '.nav {\n  display: flex;\n  gap: 20px;\n}', why: 'gap ставит промежутки только МЕЖДУ элементами и задаётся один раз у контейнера.' },
      { title: 'Кнопки на разной высоте', problem: 'Хотели кнопки всех карточек внизу на одной линии, а они на разной высоте.', ask: 'Почему margin-top: auto не сработал?', task: 'Кнопки всех карточек — внизу, на одной линии.', got: 'Кнопки стоят сразу под текстом, на разной высоте.', file: 'style.css', bad: '.service__button {\n  margin-top: auto;\n}\n/* не работает */', good: '.service {\n  display: flex;\n  flex-direction: column;\n}\n.service__button { margin-top: auto; }', why: 'margin: auto «съедает» место только внутри flex-контейнера. Карточка должна сама быть flex-column.' },
    ],

    practice: {
      joint: {
        title: 'Главная на flex', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Все шаги — в <b>style.css</b>. Помним: flex — родителю.',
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
        title: 'Профиль на flex', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Все шаги — в style.css.',
        tasks: [
          ['Аватар и текст', 'align-items: center', 'по вертикали'],
          ['Буквы по центру', 'justify + align', 'центр круга'],
          ['Кнопки', 'flex · gap', 'в ряд'],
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
      ['Контейнер', 'flex container', ['`display: flex` — у родителя.', 'Работает только на прямых детей.', 'В F12 — значок flex.']],
      ['Две оси', 'axes', ['row: главная →, поперечная ↓.', 'column: главная ↓, поперечная →.', 'justify — вдоль главной, align — поперёк.']],
      ['justify-content', 'вдоль', ['flex-start, center, flex-end.', 'space-between — по краям.', 'space-around — поровну вокруг.']],
      ['align-items', 'поперёк', ['stretch — по умолчанию.', 'center — по центру.', 'Вместе с justify center — идеальный центр.']],
      ['Перенос и gap', 'wrap · gap', ['`flex-wrap: wrap` — на новую строку.', '`gap: 20px` — между элементами.', 'gap лучше margin у пунктов.']],
      ['Элементы', 'flex items', ['`flex: 1` — делят поровну.', '`flex: 1 1 200px` — растут от 200px.', '`margin-left: auto` — прижать вправо.']],
    ],
    exceptions: [
      'Без `display: flex` justify-content и align-items не работают.',
      'flex действует только на прямых детей, не на внуков.',
      'В column оси меняются: по горизонтали теперь align-items.',
      'justify-content не двигает элементы, если свободного места нет.',
      'По умолчанию flex не переносит, а сжимает — нужен wrap.',
      'align-items: stretch растягивает элементы по высоте — отсюда «одинаковые» карточки.',
      'gap задают контейнеру, а не элементам.',
      '`margin-left: auto` прижимает вправо только внутри flex.',
      'Кнопка внизу карточки: карточка — flex-column, кнопке margin-top: auto.',
      '`text-align: center` центрирует текст, а не flex-элементы.',
    ],
  };
})();
