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
  // тёмная тема: страница в окне браузера тоже тёмная
  const BASE_DARK = 'body{background:#13151b;color:#e9ebf3}.h{background:#2a2e39}.card{background:#1d2029;border-color:#323644}.c2{background:#182029;border-color:#2c3a46}.b{color:#1d1f24}';
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги — в <b>style.css</b>; после шага — прокрутить страницу', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 11, title: 'Позиционирование', standard: 2,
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
3. В style.css 5 шагов. В каждом шаге:
   «Что:» — что сделать и где должен оказаться элемент;
   «Проверьте:» — что увидеть на странице.
   В шагах 1–2 есть «Как:» — заготовка, вместо ___ впишите своё.
   В шагах 3–5 заготовки нет, только подсказка — пишете сами.
4. После каждого шага: Ctrl+S → F5 → прокрутите страницу и сверьте по «Проверьте:».

Что нужно сделать (5 шагов):
• липкое меню;
• плашка в углу карточки;
• скидка — в другом углу;
• кнопка «Наверх» в углу экрана;
• порядок слоёв через z-index.

В конце style.css письменно ответьте на 3 вопроса и сделайте «Своё задание».
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Позиционирование',
      sub: 'Как поставить плашку в угол карточки, прикрепить кнопку к окну и сделать меню, которое прилипает к верху.',
      goals: [
        ['Поставить плашку в угол карточки: `relative` у карточки, `absolute` у плашки', 'pair'],
        ['Прикрепить кнопку к окну через `fixed` и сделать липкое меню через `sticky`', 'fixsticky'],
        ['Решить, кто лежит сверху, через `z-index`', 'zindex'],
        ['Найти, почему элемент оказался не там', 'debug'],
      ],
    },
    end: {
      next: 'Адаптив: @media, mobile-first и плавные переходы — сайт, который хорошо выглядит на телефоне.',
    },
    views: {
      // Мини-страница в iframe: позиционирование по шагам; для fixed и sticky — прокрутка
      layers(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const doc = '<!doctype html><html><head><meta charset="utf-8"><style>html{zoom:1.35}' + BASE + (h.dark ? BASE_DARK : '') + t.css + '</style></head><body>' + PAGE + (t.scroll ? '<script>scrollTo(0,' + t.scroll + ')<\/script>' : '') + '</body></html>';
        return '<div class="pair ps-pair"><div class="pane left"><div class="pane-heading"><span>style.css</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.code, { lang: 'css', active: [].concat(t.line || []) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="pane-heading"><span>СТРАНИЦА</span><span>' + (t.scroll ? 'прокручена вниз ↓' : 'вверху') + '</span></div><div class="browser"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">index.html</span></div><iframe class="pv" tabindex="-1" title="Страница" srcdoc="' + h.esc(doc) + '"></iframe></div></div></div>';
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      pos: {
        prompt: 'где окажется?', cols: 2, lang: 'css',
        items: [
          ['.badge {\n  position: relative; top: 10px;\n}', "", "", 'Что будет с плашкой?', ""],
          ['.badge {\n  position: absolute; top: 0; right: 0;\n}', "", "", 'Где окажется плашка?', ""],
          ['.card { position: relative; }\n.badge { position: absolute; top: 0; }', "", "", 'Где окажется плашка?', ""],
          ['.badge {\n  top: 20px;\n}', "", "", 'Сдвинется ли плашка?', ""],
        ],
      },
      fix: {
        prompt: 'что будет?', cols: 2, lang: 'css',
        items: [
          ['.chat {\n  position: fixed; bottom: 20px;\n}', "", "", 'Что будет с кнопкой при прокрутке?', ""],
          ['.menu {\n  position: sticky; top: 0;\n}', "", "", 'Что будет с меню при прокрутке?', ""],
          ['.menu {\n  position: sticky;\n}', "", "", 'Прилипнет ли меню?', ""],
          ['.chat {\n  position: fixed;\n}', "", "", 'Займёт ли кнопка место на странице?', ""],
        ],
      },
    },
    slides: [
      { self: "", type: 'cover', section: 'Начало', minutes: 1, notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 10</em>', lead: 'Сетка каталога.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.catalog {\n  display: grid;\n  grid-template-columns: repeat(3, 1fr);\n}\n.promo {\n  grid-column: 1 / -1;\n}', question: 'Где окажется .promo?', choices: ['На всю ширину сетки', 'В первой колонке', 'В последней колонке', 'Вне сетки'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>селекторы</em>', lead: 'Урок 6. Сегодня плашка будет внутри карточки.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card .badge {\n  color: red;\n}', question: 'К чему применится правило?', choices: ['К .badge внутри .card', 'Ко всем .badge на странице', 'К самой .card', 'К .card и к .badge'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'guess', demo: 'pos', tag: 'как думаете', section: 'position', title: "Как думаете: <em>где окажется плашка?</em>", lead: "Свойство position ещё не объясняли. Скажите свой вариант — потом откроем ответ и разберём почему.", minutes: 2, notes: "" },
      { self: "", type: 'layers', tag: 'слои и привязки', section: 'position', title: 'Слои и <em>привязки</em>', lead: 'Настоящая мини-страница. Для fixed и sticky она прокручена вниз.', minutes: 6, steps: 7, notes: "" },
      { id: 'pair', focus: [[1, 3], [4, 5], [6, 7]], self: "", type: 'theory', tag: 'пара', section: 'relative + absolute', title: 'relative + <em>absolute</em>', lead: 'Главная пара позиционирования.', minutes: 3, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.card {\n  position: relative;   /* точка отсчёта */\n}\n.card__badge {\n  position: absolute;   /* вне потока */\n  top: 12px;            /* от верха карточки */\n  left: 12px;           /* от левого края */\n}',
        items: [['Карточке — relative', 'Карточка никуда не сдвигается. Она только говорит своим детям: «координаты считайте от моих углов».', 'positioned ancestor — точка отсчёта'], ['Плашке — absolute', 'Плашка выходит из потока: соседи её не замечают, она лежит поверх.', 'out of flow — вне потока'], ['Координаты', '`top` и `left` — отступ от верхнего левого угла карточки. `right` и `bottom` — от правого нижнего.', 'offset — смещение']],
        notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'relative + absolute', title: "Заполните пропуски: <em>плашка на фото</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение — страница слева изменится.', minutes: 3, lang: 'css', zoom: 1, file: 'style.css',
        code: [["index.html", "<article class=\"card\">\n  <span class=\"card__badge\">Хит</span>\n  <div class=\"card__photo\">☕</div>\n  <h3>Раф</h3> <p>260 сом</p>\n</article>"]], task: "Положите плашку «Хит» поверх фото — в левый верхний угол карточки, 20px от краёв.",
        how: ".card { position: ___; }\n.card__badge {\n  position: ___;\n  top: ___; left: ___;\n}", answer: "",
        page: "<article class=\"card\"><span class=\"card__badge\">Хит</span><div class=\"card__photo\">☕</div><h3>Раф</h3><p>260 сом</p></article>", base: "body{margin:0;padding:10px 16px;font:16px/1.4 Arial,sans-serif;background:#ffffff;color:#1d1f24}.card{width:250px;padding:12px;background:#fffaf3;border:1px solid #e4e2da;border-radius:14px}.card__badge{display:inline-block;margin-bottom:6px;padding:3px 10px;background:#c8f25a;color:#1d1f24;border-radius:99px;font-size:13px;font-weight:700}.card__photo{height:60px;margin-bottom:10px;border-radius:10px;background:linear-gradient(135deg,#e9c9a3,#b07a4f);display:grid;place-items:center;font-size:44px}h3{margin:0 0 2px}p{margin:0}", baseDark: "body{background:#13151b;color:#e9ebf3}.card{background:#1d2029;border-color:#323644}", say: ["Плашка стоит в потоке и толкает фото вниз.", "Плашка легла поверх фото — фото поднялось."], answerNotes: ".card { position: relative; } /* точка отсчёта */\n.card__badge {\n  position: absolute;     /* поверх фото */\n  top: 20px; left: 20px;  /* от угла */\n}", notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'проверка', section: 'Закрепление', title: 'Куда <em>улетела</em>?', lead: 'Плашка должна быть в углу карточки.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card {\n  padding: 20px;\n}\n.card__badge {\n  position: absolute;\n  top: 10px;\n  right: 10px;\n}', question: 'Где окажется плашка?', choices: ['В углу страницы — у карточки нет position: relative', 'В углу карточки', 'На своём месте в строке', 'Нигде — absolute без width не работает'], correct: -1,
        explain: "", notes: "" },
      { self: "", type: 'guess', demo: 'fix', tag: 'как думаете', section: 'fixed и sticky', title: "Как думаете: <em>что будет при прокрутке?</em>", lead: "fixed и sticky ещё не объясняли. Сначала свой вариант, потом ответ.", minutes: 2, notes: "" },
      { id: 'fixsticky', focus: [[1, 5], [6, 8], [9, 9]], self: "", type: 'theory', tag: 'fixed и sticky', section: 'fixed и sticky', title: 'fixed или <em>sticky</em>', lead: 'Оба держатся на экране, но по-разному.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.chat {\n  position: fixed;     /* всегда в углу окна */\n  right: 24px;\n  bottom: 24px;\n}\n.header {\n  position: sticky;    /* прилипает при прокрутке */\n  top: 0;\n  background: #ffffff; /* иначе текст просвечивает */\n}',
        items: [['fixed — к окну', 'Кнопка привязана к окну браузера и не уезжает при прокрутке. Места на странице она не занимает.', 'fixed — фиксированное'], ['sticky — липкое', 'Меню едет вместе со страницей, а у края окна прилипает. Где прилипать, говорит `top: 0` — без него не работает.', 'sticky — липкое'], ['Фон у липкого меню', 'Под липким меню проезжает текст страницы. Без фона он будет просвечивать.', 'background — фон']],
        notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'fixed и sticky', title: "Заполните пропуски: <em>липкое меню</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение — страница слева изменится.', minutes: 3, lang: 'css', file: 'style.css',
        code: [["index.html", "<nav class=\"nav\">Меню · Акции · Контакты</nav>\n<p>Текст страницы…</p>\n<p>Текст страницы…</p>"]], task: "Сделайте меню липким: при прокрутке оно должно прилипать к верху окна.",
        how: ".nav {\n  position: ___;\n  top: ___;\n  background: #111111;\n}", answer: "",
        page: "<nav class=\"nav\">Меню · Акции · Контакты</nav><p>Строка текста №1 — страница прокручивается.</p><p>Строка текста №2 — страница прокручивается.</p><p>Строка текста №3 — страница прокручивается.</p><p>Строка текста №4 — страница прокручивается.</p><p>Строка текста №5 — страница прокручивается.</p><p>Строка текста №6 — страница прокручивается.</p><p>Строка текста №7 — страница прокручивается.</p><p>Строка текста №8 — страница прокручивается.</p><p>Строка текста №9 — страница прокручивается.</p><p>Строка текста №10 — страница прокручивается.</p><p>Строка текста №11 — страница прокручивается.</p><p>Строка текста №12 — страница прокручивается.</p>", base: "body{margin:0;font:16px/1.5 Arial,sans-serif;background:#fff}.nav{padding:12px 18px;background:#111;color:#fff;font-weight:700}p{margin:0;padding:6px 18px}", scroll: 160, baseDark: "body{background:#13151b;color:#e9ebf3}.nav{background:#2a2e39}", say: ["Страница прокручена — меню уехало вверх.", "Страница прокручена, а меню прилипло к верху."], answerNotes: ".nav {\n  position: sticky;    /* липкое */\n  top: 0;             /* у верха окна */\n  background: #111111; /* без просвета */\n}", notes: "" },
      { self: "", type: 'quiz', vote: true, tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Меню должно прилипать к верху при прокрутке.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.nav {\n  position: sticky;\n}', question: 'Почему меню уезжает?', choices: ['Нет top: 0 — непонятно, где прилипать', 'sticky не работает у nav', 'Нужен z-index', 'Нужен fixed'], correct: -1,
        explain: "", notes: "" },
      { id: 'zindex', focus: [[1, 3], [1, 3], [5, 6]], self: "", type: 'theory', tag: 'z-index', section: 'Слои', title: 'z-index — <em>кто сверху</em>', lead: 'Порядок слоёв у позиционированных элементов.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.badge  { position: absolute; z-index: 1; }\n.header { position: sticky;   z-index: 10; }\n.chat   { position: fixed;    z-index: 20; }\n\n/* inset — четыре координаты разом */\n.overlay { position: absolute; inset: 0; }',
        items: [['Больше — выше', '`z-index` — номер слоя: у кого число больше, тот лежит сверху. Без него сверху тот, кто ниже в HTML.', 'stacking order — порядок слоёв'], ['Только с position', 'У обычного элемента (`static`) `z-index` не работает. Нужен `relative`, `absolute`, `fixed` или `sticky`.', 'z-index — номер слоя'], ['inset', '`inset: 0` — то же, что `top`, `right`, `bottom` и `left` по нулю: растянуть элемент на весь родитель.', 'inset — все четыре стороны']],
        notes: "" },
      { self: "", type: 'try', tag: 'пропуски', section: 'Слои', title: "Заполните пропуски: <em>кто сверху</em>", lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение — страница слева изменится.', minutes: 2, lang: 'css', zoom: 1.3, file: 'style.css',
        code: [["index.html", "<div class=\"raf\">Раф</div>\n<div class=\"latte\">Латте</div>"]], task: "Карточки наложились, и сверху «Латте» — она ниже в HTML. Поднимите «Раф» наверх.",
        how: ".raf {\n  position: relative;\n  z-index: ___;\n}", answer: "",
        page: "<div class=\"raf\">Раф</div><div class=\"latte\">Латте</div>", base: "body{margin:0;padding:14px 22px;font:700 20px Arial,sans-serif;background:#fff}.raf,.latte{position:relative;width:200px;padding:34px 22px;border-radius:14px}.raf{background:#c8f25a}.latte{background:#cfe0e8;margin:-48px 0 0 70px}", baseDark: "body{background:#13151b}", say: ["Сверху «Латте» — она ниже в HTML.", "«Раф» теперь лежит сверху."], answerNotes: ".raf {\n  position: relative; /* для z-index */\n  z-index: 2;         /* выше «Латте» */\n}", notes: "" },
      { id: 'debug', self: "", type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему элемент <em>не там</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: "" },
      { self: "", type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>плашки и шапка</em>', lead: 'Пишет преподаватель, вы подсказываете: что писать в каждом шаге и где окажется элемент.', minutes: 25, notes: "" },
      { self: "", type: 'end', section: 'Итог', minutes: 5, notes: "" },
      { self: "", type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 1, notes: "" },
      { self: "", type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>статус и счётчик</em>', lead: 'Зелёная точка на аватаре и красный счётчик на колокольчике.', minutes: 16, notes: "" },
    ],

    bugs: [
      { title: 'Плашка улетела', problem: 'Хотели плашку «хит» в правом верхнем углу карточки, а она улетела в угол страницы.', ask: 'От чего считается position: absolute?', task: 'Плашка «хит» в правом верхнем углу карточки.', got: 'Плашка в правом верхнем углу страницы.', file: 'style.css', bad: '.card__badge {\n  position: absolute;\n  top: 10px;\n  right: 10px;\n}', good: "", why: "" },
      { title: 'Меню уезжает', problem: 'Хотели, чтобы меню прилипало к верху экрана, а оно уезжает вместе со страницей.', ask: 'Чего не хватает sticky?', task: 'Меню прилипает к верху экрана при прокрутке.', got: 'Меню уезжает вместе со страницей.', file: 'style.css', bad: '.nav {\n  position: sticky;\n}', good: "", why: "" },
      { title: 'Карточка под соседом', problem: 'Хотели карточку-хит поверх соседней, а она всё равно под соседом.', ask: 'Почему z-index не работает?', task: 'Карточка-хит поверх соседней.', got: 'Всё равно под соседом.', file: 'style.css', bad: '.card--hit {\n  z-index: 5;\n}\n/* всё равно под соседом */', good: "", why: "" },
      { title: 'Заголовок спрятался', problem: 'Хотели шапку всегда наверху, а первый заголовок спрятался под неё.', ask: 'Почему контент залез под шапку?', task: 'Шапка всегда наверху, контент виден целиком.', got: 'Первый заголовок спрятался под шапку.', file: 'style.css', bad: '.header {\n  position: fixed;\n  top: 0;\n}\n/* первый заголовок спрятался */', good: "", why: "" },
      { title: 'Текст просвечивает', problem: 'Липкая шапка работает, но через неё просвечивает текст.', ask: 'Чего не хватает шапке?', task: 'Липкая шапка поверх контента.', got: 'Через шапку видно прокручиваемый текст.', file: 'style.css', bad: '.nav {\n  position: sticky;\n  top: 0;\n}\n/* текст просвечивает */', good: "", why: "" },
      { title: 'Сердечко не в углу', problem: 'Хотели сердечко в правом нижнем углу карточки, а оно просто чуть сдвинулось.', ask: 'Какое значение position нужно?', task: 'Сердечко в правом нижнем углу карточки.', got: 'Сердечко сдвинулось, но не в угол.', file: 'style.css', bad: '.card__like {\n  position: relative;\n  right: 12px;\n  bottom: 12px;\n}\n/* сердечко сдвинулось, но не в угол */', good: "", why: "" },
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
