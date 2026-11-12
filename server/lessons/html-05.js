/* HTML&CSS #5. Знакомство с CSS — подключение, правило, текстовые свойства, каскад, span. */
(() => {
  // Свой вид «Панель Styles»: style.css растёт по шагам, справа — страница и панель как в F12
  const PAGE = '<h1>Кофейня Утро</h1>\n<p>Латте — <span>220 сом</span></p>';
  const BASE = 'body{font-family:Inter,sans-serif}';
  const C1 = 'h1 {\n  color: #6b3e26;\n}';
  const C2 = 'h1 {\n  color: #6b3e26;\n  font-size: 40px;\n}';
  const C3 = C2 + '\np { font-size: 20px; }';
  const C4 = C3 + '\nspan { color: #c2531d; }';
  const C5 = C4 + '\nh1 { color: #2f6f57; }';
  const C6 = C2 + '\nh1 { colr: #2f6f57; }';
  const C7 = C2 + '\nh1 {\n  color: #2f6f57\n  font-size: 60px;\n}';
  // панель: [селектор, строка в файле, [[свойство, значение, состояние: on | off | bad]]]
  const STEPS = [
    { css: C1, line: [1, 3], sel: 'h1', panel: [['h1', 1, [['color', '#6b3e26', 'on']]]], say: 'Правило: селектор `h1`, в скобках свойство и значение. Заголовок стал коричневым.', term: 'rule — CSS-правило' },
    { css: C2, line: 3, sel: 'h1', panel: [['h1', 1, [['color', '#6b3e26', 'on'], ['font-size', '40px', 'on']]]], say: 'В одном правиле — сколько угодно объявлений. Каждое заканчивается точкой с запятой.', term: 'declaration — объявление' },
    { css: C3, line: 5, sel: 'p', panel: [['p', 5, [['font-size', '20px', 'on']]]], say: 'Новое правило для `p`. В панели — только правила, которые подходят выбранному элементу.', term: 'selector — селектор' },
    { css: C4, line: 6, sel: 'span', panel: [['span', 6, [['color', '#c2531d', 'on']]], ['унаследовано от p', 5, [['font-size', '20px', 'on']]]], say: '`<span>` — строчная обёртка для части текста. Размер шрифта он взял у родителя p — это наследование.', term: 'span — строчный контейнер' },
    { css: C5, line: 7, sel: 'h1', panel: [['h1', 7, [['color', '#2f6f57', 'on']]], ['h1', 1, [['color', '#6b3e26', 'off'], ['font-size', '40px', 'on']]]], say: 'Второе правило для h1 ниже в файле. Победил последний цвет, первый — зачёркнут. Это каскад.', term: 'cascade — каскад' },
    { css: C6, line: 5, sel: 'h1', panel: [['h1', 5, [['colr', '#2f6f57', 'bad']]], ['h1', 1, [['color', '#6b3e26', 'on'], ['font-size', '40px', 'on']]]], say: 'Опечатка `colr` — браузер такого свойства не знает и молча пропускает. В F12 рядом ⚠ и зачёркнуто.', term: 'invalid property — неизвестное свойство' },
    { css: C7, line: [6, 7], sel: 'h1', panel: [['h1', 5, [['color', '#2f6f57 font-size: 60px', 'bad']]], ['h1', 1, [['color', '#6b3e26', 'on'], ['font-size', '40px', 'on']]]], say: 'Забыли `;` — две строки слились в одно непонятное значение. Сломались ОБА объявления.', term: 'semicolon — точка с запятой' },
  ];
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Открыть <b>index.html</b> в браузере, стили — в <b>style.css</b>', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];
  const TEXT_HTML = '<h1>Кофейня Утро</h1><p>Латте с халвой — <span>220 сом</span>. Готовим на овсяном или обычном молоке.</p>';

  window.LESSON = {
    track: 'html', n: 5, title: 'Знакомство с CSS',
    materials: {
      joint: { title: 'Вместе: оформляем кофейню', files: ['style.css', 'index.html'] },
      solo: { title: 'Самостоятельно: афиша кино на крыше', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: оформляем рецепт', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Оформляем рецепт»

Рецепт сырников из урока 3 уже свёрстан. Подключаем к нему style.css и оформляем текст: шрифт, цвета, размеры, выравнивание и межстрочный интервал. И убираем стиль, вписанный прямо в тег, — переносим его в CSS.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере.
3. Шаги 1 и 7 — в index.html, остальные — в style.css. HTML (кроме этих шагов) не меняем.
4. После каждого шага: Ctrl+S → F5 → сверьте страницу по «Проверьте:». Значения смотрите в F12 → Elements → Computed.

Что нужно сделать (7 шагов):
• подключить style.css;
• шрифт, цвет и фон всей страницы;
• заголовки h1 и h2;
• пункты списков;
• важное — цветом;
• убрать атрибут style и перенести цвет в CSS.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Страница<br><span>в цвете</span>',
      sub: 'HTML отвечает за смысл, CSS — за вид. Подключаем файл стилей, пишем первые правила и разбираемся, почему из двух правил побеждает одно.',
      pills: ['link', 'style.css', 'правило', 'color', 'font-size', 'font-family', 'text-align', 'каскад', 'span'],
      caption: 'style.css',
      html: '<div class="sk-cover"><code><span class="token keyword">h1</span> {</code><code>&nbsp;&nbsp;<span class="token method">color</span>: <span class="token string">#6b3e26</span>;</code><code>&nbsp;&nbsp;<span class="token method">font-size</span>: <span class="token number">40px</span>;</code><code>}</code><div class="sk-cover-arrow">↓ браузер рисует</div><div class="sk-cover-page"><b style="color:#6b3e26;font-size:40px">Кофейня Утро</b></div></div>',
    },
    end: {
      h1: 'Селектор, свойство,<br><em>значение.</em>',
      p: 'Стили — в style.css, подключённом через link. Правило: селектор { свойство: значение; }. Из двух равных правил побеждает последнее. Ошибку в свойстве браузер молча пропускает — ищем в F12 → Styles.',
      tags: ['<link rel="stylesheet">', 'h1 { color: … }', 'font-size: 18px', 'line-height: 1.5', 'каскад'],
      next: 'Классы, селекторы и приоритеты: стилизуем не все p сразу, а нужные — по классу. И кто победит, если правила спорят.',
    },

    page: {
      text: {
        zoom: 1.5, sayRight: true,
        steps: [
          { lang: 'css', file: 'style.css', html: TEXT_HTML, code: 'body { font-family: Georgia, serif; }', css: 'body{font-family:Georgia,serif}', line: 1, label: '`font-family` — шрифт. Через запятую — запасной: если Georgia нет, будет любой serif.', term: 'font family — семейство шрифтов' },
          { code: 'body { font-family: Georgia, serif; }\nh1 {\n  font-size: 44px;\n}', css: 'body{font-family:Georgia,serif}h1{font-size:44px}', line: 3, sel: 'h1', label: '`font-size` — размер шрифта в пикселях. Тот самый «размер» заголовка — меняем здесь, а не тегом.', term: 'font size — размер шрифта' },
          { code: 'body { font-family: Georgia, serif; }\nh1 {\n  font-size: 44px;\n  color: #6b3e26;\n  text-align: center;\n}', css: 'body{font-family:Georgia,serif}h1{font-size:44px;color:#6b3e26;text-align:center}', line: [4, 5], sel: 'h1', label: '`color` — цвет текста, `text-align: center` — выравнивание по центру.', term: 'text-align — выравнивание' },
          { code: 'body { font-family: Georgia, serif; }\nh1 {\n  font-size: 44px;\n  color: #6b3e26;\n  text-align: center;\n}\np { line-height: 1.8; }', css: 'body{font-family:Georgia,serif}h1{font-size:44px;color:#6b3e26;text-align:center}p{line-height:1.8}', line: 7, sel: 'p', label: '`line-height` — расстояние между строками. Число без px: «1.8 от размера шрифта».', term: 'line height — межстрочный интервал' },
          { code: 'body { font-family: Georgia, serif; }\nh1 {\n  font-size: 44px;\n  color: #6b3e26;\n  text-align: center;\n}\np { line-height: 1.8; }\nspan {\n  font-weight: bold;\n  background-color: #fde6c8;\n}', css: 'body{font-family:Georgia,serif}h1{font-size:44px;color:#6b3e26;text-align:center}p{line-height:1.8}span{font-weight:bold;background-color:#fde6c8}', line: [9, 10], sel: 'span', label: '`font-weight: bold` — жирный, `background-color` — фон. Только у цены: она в `<span>`.', term: 'background color — цвет фона' },
        ],
      },
    },

    views: {
      // style.css слева; справа страница (выбранный элемент подсвечен) и панель Styles как в F12
      styles(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const doc = '<!doctype html><html><head><meta charset="utf-8"><style>html{zoom:1.15}body{margin:0;padding:14px 22px;font:16px/1.5 Inter,sans-serif;color:#1d1f24;background:#fff}h1{margin:0 0 6px}p{margin:0}.__hl{box-shadow:0 0 0 3px #86a91a,0 0 0 7px #c8f25a66;border-radius:4px}' + BASE + '</style><style>' + t.css.replace(/\n/g, ' ') + '</style></head><body>' + PAGE + '<script>var e=document.querySelector(' + JSON.stringify(t.sel) + ');if(e)e.classList.add("__hl")<\/script></body></html>';
        const panel = t.panel.map(([sel, line, decls]) => '<div class="cs-rule' + (/^унасл/.test(sel) ? ' inh' : '') + '"><div class="cs-head"><b>' + h.esc(sel) + (/^унасл/.test(sel) ? '' : ' {') + '</b><i>style.css:' + line + '</i></div>'
          + decls.map(([p, v, state]) => '<div class="cs-decl ' + state + '">' + (state === 'bad' ? '<em>⚠</em>' : '') + '<span>' + h.esc(p) + '</span>: <code>' + h.esc(v) + '</code>;</div>').join('') + (/^унасл/.test(sel) ? '' : '<div class="cs-close">}</div>') + '</div>').join('');
        return '<div class="pair cs-pair"><div class="pane left"><div class="pane-heading"><span>style.css</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.css, { lang: 'css', active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="browser cs-browser"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">index.html</span></div><iframe class="pv" tabindex="-1" title="Страница" srcdoc="' + h.esc(doc) + '"></iframe></div>'
          + '<div class="cs-panel"><div class="cs-tabs"><b>Styles</b><span>выбран: ' + h.esc('<' + t.sel + '>') + '</span></div>' + panel + '</div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['h1{color:red}', 'красный заголовок', 'string'], ['p{colr:red}', 'ничего — опечатка', 'error'], ['h1×2: red, blue', 'синий — нижнее', 'string'], ['font-size: 20', 'ничего — нет px', 'error'],
          ['line-height: 2', 'интервал ×2', 'number'], ['<p style="…">', 'работает, но плохо', 'object'], ['color: #f00', 'красный, HEX', 'string'], ['<link href=…>', 'нет rel — не подключён', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'Первый урок CSS — момент «вау»: страницы, которые 4 урока были чёрно-белыми, оживают. Теги не трогаем, всё оформление — в style.css. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 4</em>', lead: 'Страница pages/about.html.', minutes: 2, lang: 'html', file: 'pages/about.html',
        code: '<!-- site/\n       img/logo.svg\n       pages/about.html  ← мы здесь -->\n<img src="?" alt="Логотип">', question: 'Какой src у логотипа?', choices: ['../img/logo.svg', 'img/logo.svg', 'logo.svg', '/pages/img/logo.svg'], correct: 0,
        explain: 'Путь — от файла со ссылкой: из pages выходим `../` и заходим в img. Сегодня так же подключим style.css.', notes: 'Сегодня link href="style.css" — тот же относительный путь.' },
      { type: 'theory', tag: 'зачем css', section: 'Подключение', title: 'HTML — смысл, <em>CSS — вид</em>', lead: 'Стили живут в отдельном файле и подключаются в head.', minutes: 4, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<head>\n  <meta charset="UTF-8">\n  <title>Кофейня Утро</title>\n  <link rel="stylesheet" href="style.css">\n</head>\n\n<!-- ✗ так не делаем: стиль в теге -->\n<h1 style="color: red;">Кофейня</h1>',
        items: [['CSS', 'Язык оформления: цвета, шрифты, размеры, отступы, сетки. Один файл — на весь сайт.', 'CSS — Cascading Style Sheets'], ['link', 'Подключает файл стилей. `rel="stylesheet"` — «это стили», `href` — путь, как на уроке 4.', 'stylesheet — таблица стилей'], ['Не в тегах', 'Атрибут `style` работает, но мешает: стили размазаны по HTML, их не переиспользовать.', 'inline style — встроенный стиль']],
        notes: 'Есть ещё тег <style> в head — для одной страницы. Мы всегда пишем в отдельном style.css.' },
      { type: 'theory', tag: 'правило', section: 'Правило', title: 'Анатомия <em>правила</em>', lead: 'Кому, что и какое значение.', minutes: 4, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: 'h1 {                  /* селектор: кому */\n  color: #6b3e26;     /* свойство: значение */\n  font-size: 40px;    /* ; — конец объявления */\n}\n\np { font-size: 18px; } /* можно в строку */',
        items: [['Селектор', 'Кому применяем стиль. Сегодня — по имени тега: `h1`, `p`, `span`.', 'selector — селектор'], ['Объявление', '`свойство: значение;` — двоеточие внутри, точка с запятой в конце.', 'declaration — объявление'], ['Фигурные скобки', 'Внутри — все объявления правила. Комментарии в CSS — `/* … */`.', 'declaration block — блок объявлений']],
        notes: 'Нарисуйте на доске правило и подпишите части стрелками. Это главная схема урока.' },
      { type: 'styles', tag: 'панель styles', section: 'Правило', title: 'Как браузер <em>читает CSS</em>', lead: 'Слева style.css, справа страница и панель Styles — как в F12.', minutes: 7, steps: 7, notes: 'Покажите настоящую панель: F12 → Elements → выберите h1 → справа Styles. Шаги 6–7 — главные ошибки новичков: опечатка и забытая точка с запятой. Браузер не ругается — нужно смотреть в Styles.' },
      { type: 'theory', tag: 'свойства текста', section: 'Текст', title: 'Свойства <em>текста</em>', lead: 'Шесть свойств, которых хватит на первую красивую страницу.', minutes: 4, lang: 'css', file: 'style.css',
        code: 'body {\n  font-family: Arial, sans-serif;\n  color: #333333;\n  background-color: #fffaf3;\n}\nh1 {\n  font-size: 40px;\n  text-align: center;\n}\np {\n  line-height: 1.5;\n  font-weight: bold;\n}',
        items: [['Шрифт и размер', '`font-family` — шрифт и запасной через запятую. `font-size` — размер в px.', 'typography — типографика'], ['Цвет и фон', '`color` — цвет текста, `background-color` — цвет фона.', 'color — цвет'], ['Выравнивание и интервал', '`text-align` — left, center, right. `line-height` — между строк, число без px.', 'line height — межстрочный интервал']],
        notes: 'font-weight: bold делает жирным, но смысловую важность всё равно даёт strong (урок 1). CSS — вид, HTML — смысл.' },
      { type: 'page', demo: 'text', tag: 'текст по шагам', section: 'Текст', title: 'Свойства <em>в деле</em>', lead: 'HTML не меняется — меняется только style.css.', minutes: 4, notes: 'На каждом шаге спросите: «какое свойство добавим, чтобы…?». Подчеркните: HTML не трогали ни разу.' },
      { type: 'theory', tag: 'цвета и единицы', section: 'Текст', title: 'Цвета и <em>единицы</em>', lead: 'Как записать цвет и размер.', minutes: 3, lang: 'css', file: 'style.css',
        code: 'h1 { color: brown; }          /* имя */\nh1 { color: #6b3e26; }        /* HEX */\nh1 { color: rgb(107, 62, 38); } /* RGB */\n\nh1 { font-size: 40px; }       /* пиксели */\np  { line-height: 1.5; }      /* множитель */',
        items: [['HEX', '`#` и шесть знаков: красный, зелёный, синий. Берём из макета или пипетки.', 'hex color — шестнадцатеричный цвет'], ['Имена и RGB', '`red`, `white` — для проб. `rgb(…)` — те же три канала числами.', 'RGB — red, green, blue'], ['px', 'Размеры — с единицей: `40px`. Просто `40` браузер не поймёт.', 'pixel — пиксель']],
        notes: 'Цвет в VS Code: наведите на #6b3e26 — появится палитра-пипетка. Регистр в HEX не важен.' },
      { type: 'quiz', tag: 'проверка', section: 'Каскад', title: 'Какой <em>цвет</em>?', lead: 'Два правила для одного тега.', minutes: 2, lang: 'css', file: 'style.css',
        code: 'h1 {\n  color: brown;\n  font-size: 40px;\n}\n\nh1 {\n  color: green;\n}', question: 'Какой будет h1?', choices: ['Зелёный, 40px', 'Коричневый, 40px', 'Зелёный, обычного размера', 'Коричневый, обычного размера'], correct: 0,
        explain: 'Спорит только color — побеждает правило ниже. font-size второе правило не трогает, он остаётся из первого.', notes: 'Каскад — «сверху вниз, последний побеждает», если селекторы одинаковые. Разные селекторы — на уроке 6.' },
      { type: 'theory', tag: 'span и каскад', section: 'Каскад', title: 'span и <em>каскад</em>', lead: 'Как покрасить кусок текста и кто побеждает в споре правил.', minutes: 3, lang: 'html', file: 'index.html',
        code: '<p>Латте — <span>220 сом</span></p>\n\n<!-- style.css -->\n<!-- p    { color: #333; }     -->\n<!-- span { color: #c2531d; }  -->\n<!-- цена — оранжевая, остальное — серое -->',
        items: [['span', 'Строчная обёртка без смысла — как div, но внутри строки. Нужна, чтобы оформить часть текста.', 'span — строчный контейнер'], ['Каскад', 'Одинаковые селекторы спорят — побеждает то правило, что ниже в файле.', 'cascade — каскад'], ['Наследование', 'Шрифт и цвет текста дети берут у родителя: стиль body действует на всю страницу.', 'inheritance — наследование']],
        notes: 'span — для оформления, strong — для смысла. Если текст важный — strong, если просто «покрасить» — span.' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Заголовок не стал ни зелёным, ни крупным.', minutes: 2, lang: 'css', file: 'style.css',
        code: 'h1 {\n  color: #2f6f57\n  font-size: 40px;\n}', question: 'Почему не сработало?', choices: ['Нет ; после цвета — оба объявления сломались', 'Нельзя два свойства в одном правиле', 'HEX пишут без #', 'Нужен px у цвета'], correct: 0,
        explain: 'Без `;` браузер читает «#2f6f57 font-size: 40px» как одно значение color — непонятное. Ломаются оба.', notes: 'F12 → Styles: объявление зачёркнуто и с ⚠.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Сработает, не сработает или сработает плохо?', minutes: 4, notes: 'Главное: браузер не ругается на ошибки CSS — просто пропускает. Поэтому проверяем в F12.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему стили <em>не работают</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Первый вопрос при любой ошибке: «стили вообще подключились?» — F12 → Network или Sources: виден ли style.css.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>оформляем кофейню</em>', lead: 'HTML готов — подключаем style.css и пишем семь правил.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. VS Code: слева style.css, справа index.html; браузер — рядом.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>афиша кино</em>', lead: 'Подключить стили и оформить страницу по ТЗ.', minutes: 15, notes: 'Не подсказывайте свойство — спрашивайте: «как по-английски цвет фона?» → background-color.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают стили в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: оформить рецепт сырников, убрать style из тега. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Стили не подключились', problem: 'Подключили style.css, а страница «голая» — стилей нет.', ask: 'Чего не хватает в теге link?', task: 'Страница со стилями из style.css.', got: 'Страница «голая», стилей нет.', lang: 'html', bad: '<link href="style.css">', good: '<link rel="stylesheet" href="style.css">', why: 'Без `rel="stylesheet"` браузер не знает, что это файл стилей, и не применяет его.' },
      { title: 'Страница голая', problem: 'Файл style.css лежит в папке css. Подключили — а стилей нет.', ask: 'Почему браузер не нашёл файл?', task: 'Стили из папки css применились.', got: 'Стилей нет, F12 → Network: style.css не найден.', lang: 'html', bad: '<!-- style.css лежит в папке css -->\n<link rel="stylesheet" href="style.css">', good: '<link rel="stylesheet" href="css/style.css">', why: 'href — относительный путь, как у картинок (урок 4). Нет файла — нет стилей, страница «голая».' },
      { title: 'Цвет и размер пропали', problem: 'Хотели зелёный заголовок 40px, а не сработали ни цвет, ни размер.', ask: 'Почему сломались оба свойства?', task: 'Заголовок зелёный, 40px.', got: 'Ни цвета, ни размера — оба свойства не сработали.', file: 'style.css', bad: 'h1 {\n  color: #2f6f57\n  font-size: 40px;\n}', good: 'h1 {\n  color: #2f6f57;\n  font-size: 40px;\n}', why: 'Без `;` два объявления слились в одно неверное значение. Ломаются оба.' },
      { title: 'Размер не поменялся', problem: 'Хотели абзацы 18px, а размер прежний. Ошибок нигде не видно.', ask: 'Почему свойство не сработало?', task: 'Абзацы — 18px.', got: 'Размер прежний, ошибок нигде не видно.', file: 'style.css', bad: 'p {\n  font-sise: 18px;\n}', good: 'p {\n  font-size: 18px;\n}', why: 'Браузер не знает `font-sise` и молча пропускает. VS Code подскажет: свойство подчёркнуто.' },
      { title: 'Заголовок прежнего размера', problem: 'Хотели заголовок 40px, а размер не изменился.', ask: 'Чего не хватает в значении?', task: 'Заголовок 40px.', got: 'Размер не изменился.', file: 'style.css', bad: 'h1 {\n  font-size: 40;\n}', good: 'h1 {\n  font-size: 40px;\n}', why: 'У размеров нужна единица. Исключение — `line-height`: там число без px — множитель.' },
      { title: 'Стиль не из файла', problem: 'Цвет работает, но поменять его через style.css не получается.', ask: 'Почему так писать плохо?', task: 'Все стили — в style.css, легко менять.', got: 'Работает, но цвет зашит в HTML и перебивает файл стилей.', lang: 'html', bad: '<h3 style="color: red;">Совет</h3>', good: '<h3>Совет</h3>\n<!-- style.css: h3 { color: #2f6f57; } -->', why: 'style в теге перебивает файл стилей и размазывает оформление по HTML. Всё — в style.css.' },
    ],

    practice: {
      joint: {
        title: 'Оформляем кофейню', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов и не меняется. Шаг 1 — link в head, остальное — в <b>style.css</b> под каждым шагом.',
        tasks: [
          ['Подключить', '<link rel href>', 'урок 4: путь'],
          ['Вся страница', 'body { font-family… }', 'НОВОЕ: правило'],
          ['Заголовок', 'color · font-size', 'НОВОЕ: свойства'],
          ['Абзацы', 'line-height: 1.5', 'НОВОЕ: интервал'],
          ['Цена', 'span { font-weight }', 'НОВОЕ: span'],
          ['Подвал', 'text-align: center', 'выравнивание'],
          ['Каскад', 'второе правило h1', 'НОВОЕ: кто победил'],
        ],
      },
      solo: {
        title: 'Афиша кино на крыше', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Подключить стили и оформить по ТЗ в style.css.',
        tasks: [
          ['Подключить', '<link>', 'rel и href'],
          ['Страница', 'font-family · background', 'запасной шрифт'],
          ['Заголовок', 'color · font-size', 'px'],
          ['Абзацы', 'line-height', 'без px'],
          ['Жанр', 'span: цвет и фон', 'плашка'],
        ],
      },
    },

    glossary: [
      ['Каскадные таблицы стилей', 'CSS', '«си-эс-эс»', 'style.css'],
      ['Таблица стилей', 'stylesheet', '«стайлшит»', '<link rel="stylesheet">'],
      ['Правило', 'rule', '«правило»', 'h1 { … }'],
      ['Селектор', 'selector', '«селектор»', 'h1'],
      ['Свойство', 'property', '«проперти»', 'color'],
      ['Значение', 'value', '«значение»', '#6b3e26'],
      ['Объявление', 'declaration', '«декларация»', 'color: red;'],
      ['Каскад', 'cascade', '«каскад»', 'последнее побеждает'],
      ['Наследование', 'inheritance', '«наследование»', 'body → p'],
      ['Встроенный стиль', 'inline style', '«инлайн»', 'style="…"'],
      ['Строчный контейнер', 'span', '«спан»', '<span>'],
      ['Шестнадцатеричный цвет', 'hex color', '«хекс»', '#fffaf3'],
      ['Межстрочный интервал', 'line-height', '«лайн-хайт»', '1.5'],
      ['Панель стилей', 'Styles (DevTools)', '«стили в девтулз»', 'F12 → Styles'],
    ],

    summary: [
      ['Подключение', 'link', ['`<link rel="stylesheet" href="style.css">` в head.', 'href — относительный путь.', 'Не в атрибуте `style`.']],
      ['Правило', 'rule', ['`селектор { свойство: значение; }`.', 'Сколько угодно объявлений.', 'Каждое — с `;`.']],
      ['Текст', 'typography', ['`font-family` — шрифт + запасной.', '`font-size` — в px.', '`font-weight: bold` — жирный.']],
      ['Цвет и вид', 'color', ['`color` — текст, `background-color` — фон.', 'HEX: `#6b3e26`.', '`text-align: center`, `line-height: 1.5`.']],
      ['Каскад', 'cascade', ['Одинаковые селекторы — побеждает нижнее.', 'Спорит только одно свойство.', 'Остальные объявления живут.']],
      ['Отладка', 'DevTools', ['F12 → Elements → Styles.', 'Зачёркнуто — проиграло каскад.', '⚠ — опечатка или неверное значение.']],
    ],
    exceptions: [
      'Без `rel="stylesheet"` файл стилей не применится.',
      'Неверный путь в href — страница без стилей, ошибки на экране нет.',
      'Забыли `;` — ломается и это объявление, и следующее.',
      'Опечатка в свойстве — браузер молча пропускает строку.',
      '`font-size: 40` без px не работает; `line-height: 1.5` — работает.',
      'Из двух правил с одинаковым селектором побеждает нижнее.',
      'Второе правило перебивает только те свойства, что в нём есть.',
      '`style="…"` в теге перебивает style.css — не пишем так.',
      'span — для вида, strong — для смысла.',
      'Ctrl+S нужно жать в том файле, который правили: style.css тоже.',
    ],
  };
})();
