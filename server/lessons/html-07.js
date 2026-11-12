/* HTML&CSS #7. Box Model — содержимое, padding, border, margin, box-sizing. */
(() => {
  // Свой вид «Схема коробки»: как в F12 → Computed, со счётом итоговой ширины
  const STEPS = [
    { code: '.card {\n  width: 200px;\n}', line: 2, w: 200, pad: [0, 0, 0, 0], bor: 0, mar: 0, total: '200px', formula: '200', say: '`width` — ширина СОДЕРЖИМОГО. Пока коробка — только оно: текст прижат к краям.', term: 'content box — область содержимого' },
    { code: '.card {\n  width: 200px;\n  padding: 20px;\n}', line: 3, w: 200, pad: [20, 20, 20, 20], bor: 0, mar: 0, total: '240px', formula: '200 + 20 + 20', say: '`padding` — внутренний отступ, между текстом и краем. Фон его заливает. Коробка выросла до 240.', term: 'padding — внутренний отступ' },
    { code: '.card {\n  width: 200px;\n  padding: 20px;\n  border: 4px solid #333;\n}', line: 4, w: 200, pad: [20, 20, 20, 20], bor: 4, mar: 0, total: '248px', formula: '200 + 20·2 + 4·2', say: '`border` — рамка: толщина, стиль, цвет. Она тоже прибавляется к ширине.', term: 'border — рамка' },
    { code: '.card {\n  width: 200px;\n  padding: 20px;\n  border: 4px solid #333;\n  margin: 16px;\n}', line: 5, w: 200, pad: [20, 20, 20, 20], bor: 4, mar: 16, total: '248px', formula: '200 + 20·2 + 4·2', say: '`margin` — внешний отступ, расстояние до соседей. Он прозрачный и в ширину коробки не входит.', term: 'margin — внешний отступ' },
    { code: '.card {\n  box-sizing: border-box;\n  width: 200px;\n  padding: 20px;\n  border: 4px solid #333;\n}', line: 2, w: 152, pad: [20, 20, 20, 20], bor: 4, mar: 0, total: '200px', formula: 'width = вся коробка', bs: true, say: '`box-sizing: border-box` — width теперь вся коробка с padding и рамкой. Содержимое ужалось до 152, итог ровно 200.', term: 'box-sizing — способ считать размер' },
    { code: '.card {\n  box-sizing: border-box;\n  width: 200px;\n  padding: 10px 30px;\n  border: 4px solid #333;\n}', line: 4, w: 132, pad: [10, 30, 10, 30], bor: 4, mar: 0, total: '200px', formula: 'width = вся коробка', bs: true, say: 'Два значения: сверху-снизу 10, слева-справа 30. Четыре — по часовой стрелке: верх, право, низ, лево.', term: 'shorthand — сокращённая запись' },
    { collapse: true, code: '.a {\n  margin-bottom: 20px;\n}\n.b {\n  margin-top: 30px;\n}', line: [2, 5], say: 'Вертикальные margin соседей не складываются: между блоками 30, а не 50. Побеждает больший.', term: 'margin collapse — схлопывание отступов' },
  ];
  const DEMO_HTML = '<div class="card"><b>Кофе «Утро»</b><br>Эфиопия, светлая обжарка.</div><div class="card">Колумбия, средняя обжарка.</div>';
  const DEMO_BASE = 'body{background:#f6f3ee}.card{background:#fff;font-size:15px}';
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги — в <b>style.css</b>, размеры — в F12 → Computed', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 7, title: 'Box Model',
    materials: {
      joint: { title: 'Вместе: карточка товара', files: ['style.css', 'index.html'] },
      solo: { title: 'Самостоятельно: блоки-объявления', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: три карточки', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Три карточки»

Три карточки десертов с текстом разной длины. Задача — одинаковые аккуратные отступы внутри и между карточками: box-sizing, width, padding, border, margin, кнопка-контур и модификатор «скидка». И посчитать, сколько места остаётся под текст.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере. HTML готов, все шаги — в style.css.
3. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». Размеры смотрите в F12 → Elements → Computed.

Что нужно сделать (5 шагов):
• box-sizing: border-box для всех элементов;
• коробка карточки: ширина, padding, рамка, скругление, отступы;
• отступы заголовка и текста;
• кнопка-контур;
• модификатор со скидкой.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Всё —<br><span>коробки</span>',
      sub: 'Любой элемент на странице — прямоугольная коробка: содержимое, внутренний отступ, рамка и внешний отступ. Разбираемся, из чего складывается размер.',
      pills: ['content', 'padding', 'border', 'margin', 'width', 'box-sizing', 'border-radius'],
      caption: 'box model',
      html: '<div class="bx-cover"><div class="bx-m"><i>margin</i><div class="bx-b"><i>border</i><div class="bx-p"><i>padding</i><div class="bx-c">content</div></div></div></div></div>',
    },
    end: {
      h1: 'Внутри — padding.<br><em>Снаружи — margin.</em>',
      p: 'Коробка: содержимое, padding (фон его заливает), border, margin (прозрачный, до соседей). С box-sizing: border-box ширина — вся коробка. Сокращения: два значения — верх-низ и бока, четыре — по часовой.',
      tags: ['padding: 20px', 'border: 1px solid', 'margin: 0 auto', 'box-sizing: border-box', 'border-radius'],
      next: 'Display: block, inline, inline-block и none — почему одни элементы встают в строку, а другие с новой строки.',
    },

    page: {
      spacing: {
        zoom: 1.4, sayRight: true,
        steps: [
          { lang: 'css', file: 'style.css', html: DEMO_HTML, code: '.card {\n  width: 260px;\n}', css: DEMO_BASE + '.card{width:260px}', line: 2, sel: '.card', label: 'Две карточки без отступов: текст прилип к краям, карточки слиплись.', term: 'width — ширина' },
          { code: '.card {\n  width: 260px;\n  padding: 16px;\n}', css: DEMO_BASE + '.card{width:260px;padding:16px}', line: 3, sel: '.card', label: '`padding` — воздух ВНУТРИ. Белый фон расширился вместе с ним.', term: 'padding — внутренний отступ' },
          { code: '.card {\n  width: 260px;\n  padding: 16px;\n  border: 2px solid #e4e2da;\n}', css: DEMO_BASE + '.card{width:260px;padding:16px;border:2px solid #e4e2da}', line: 4, sel: '.card', label: '`border` — рамка по краю padding.', term: 'border — рамка' },
          { code: '.card {\n  width: 260px;\n  padding: 16px;\n  border: 2px solid #e4e2da;\n  margin-bottom: 16px;\n}', css: DEMO_BASE + '.card{width:260px;padding:16px;border:2px solid #e4e2da;margin-bottom:16px}', line: 5, label: '`margin` — воздух СНАРУЖИ: карточки раздвинулись, а фон между ними — от страницы.', term: 'margin — внешний отступ' },
          { code: '.card {\n  width: 260px;\n  padding: 16px;\n  border: 2px solid #e4e2da;\n  margin-bottom: 16px;\n  border-radius: 14px;\n}', css: DEMO_BASE + '.card{width:260px;padding:16px;border:2px solid #e4e2da;margin-bottom:16px;border-radius:14px}', line: 6, sel: '.card', label: '`border-radius` — скругление углов. Работает и с рамкой, и без неё.', term: 'border radius — скругление' },
        ],
      },
    },

    views: {
      // Вложенные слои margin → border → padding → content с числами и итоговой шириной
      box(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        let right;
        if (t.collapse) {
          right = '<div class="bx-collapse"><div class="bx-blk">.a<i>margin-bottom: 20px</i></div><div class="bx-gap"><span>30px, а не 50</span></div><div class="bx-blk">.b<i>margin-top: 30px</i></div></div>';
        } else {
          const side = (v) => '<em>' + (v || '–') + '</em>';
          const layer = (cls, name, v, inner) => '<div class="bx-l ' + cls + ([].concat(v).some(Boolean) ? '' : ' zero') + '"><span class="bx-name">' + name + '</span>' + side(v[0] ?? v) + '<div class="bx-row">' + side(v[3] ?? v) + inner + side(v[1] ?? v) + '</div>' + side(v[2] ?? v) + '</div>';
          const content = '<div class="bx-l bx-content"><b>' + t.w + ' × auto</b></div>';
          const diagram = layer('bx-margin', 'margin', t.mar ? [t.mar, t.mar, t.mar, t.mar] : [0, 0, 0, 0], layer('bx-border', 'border', t.bor ? [t.bor, t.bor, t.bor, t.bor] : [0, 0, 0, 0], layer('bx-padding', 'padding', t.pad, content)));
          right = '<div class="bx-diagram">' + diagram + '</div><div class="bx-total"><span class="caps">' + (t.bs ? 'border-box' : 'content-box') + ' · ширина коробки</span><code>' + h.esc(t.formula) + '</code><b>' + t.total + '</b></div>';
        }
        return '<div class="pair bx-pair"><div class="pane left"><div class="pane-heading"><span>style.css</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.code, { lang: 'css', active: [].concat(t.line) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right">' + right + '</div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'ширина коробки?', cols: 4,
        items: [['w200 p10', '220px', 'number'], ['w200 p10 b5', '230px', 'number'], ['w200 p10 m30', '220px — margin не в счёт', 'number'], ['bb w200 p10', '200px', 'number'],
          ['p: 5px 10px', 'верх-низ 5, бока 10', 'string'], ['margin: 0 auto', 'по центру', 'string'], ['mb20 + mt10', 'между — 20px', 'number'], ['padding: -10px', 'не работает', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'Box Model — фундамент всей вёрстки: дальше display, flex и grid работают с этими коробками. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 6</em>', lead: 'Два правила для цены внутри карточки.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card .card__price {\n  color: orange;\n}\n.card__price {\n  color: green;\n}', question: 'Какого цвета цена?', choices: ['Оранжевая — два класса сильнее одного', 'Зелёная — правило ниже', 'Чёрная', 'Половина на половину'], correct: 0,
        explain: 'Вес важнее порядка. Сегодня тоже работаем с классами по БЭМ — но уже с размерами и отступами.', notes: '' },
      { type: 'theory', tag: 'коробка', section: 'Коробка', title: 'Каждый элемент — <em>коробка</em>', lead: 'Четыре слоя от центра наружу.', minutes: 4, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.card {\n  width: 300px;        /* содержимое */\n  padding: 20px;       /* воздух внутри */\n  border: 1px solid #ddd; /* рамка */\n  margin: 24px;        /* воздух снаружи */\n}',
        items: [['Содержимое', 'Текст, картинки, другие элементы. Его размер — width и height.', 'content — содержимое'], ['padding и border', 'padding — от содержимого до рамки, фон его заливает. border — сама рамка.', 'padding · border'], ['margin', 'Снаружи рамки, до соседних элементов. Всегда прозрачный.', 'margin — внешний отступ']],
        notes: 'Аналогия — картина в раме на стене: картина — content, паспарту — padding, рама — border, расстояние до соседней картины — margin.' },
      { type: 'box', tag: 'схема коробки', section: 'Коробка', title: 'Из чего складывается <em>ширина</em>', lead: 'Схема — как в F12 → Computed. Добавляем слои и считаем.', minutes: 7, steps: 7, notes: 'Перед шагами 2–3 спросите: «какая теперь ширина?». Шаг 5 — главный: с border-box считать не нужно. Откройте F12 → Computed на любом сайте и найдите такую же схему.' },
      { type: 'theory', tag: 'сокращения', section: 'Отступы', title: 'padding и margin: <em>сокращения</em>', lead: 'Одно, два или четыре значения.', minutes: 4, lang: 'css', file: 'style.css',
        code: 'padding: 20px;             /* со всех сторон */\npadding: 10px 20px;        /* верх-низ | бока */\npadding: 10px 20px 30px 0; /* верх право низ лево */\n\nmargin-top: 16px;          /* одна сторона */\nmargin: 0 auto;            /* по центру */',
        items: [['Два значения', 'Первое — сверху и снизу, второе — слева и справа.', 'shorthand — сокращение'], ['Четыре', 'По часовой стрелке с 12 часов: верх, право, низ, лево.', 'clockwise — по часовой'], ['Одна сторона', '`padding-left`, `margin-bottom` — когда нужна только одна.', 'longhand — полная запись']],
        notes: 'Мнемоника «TRouBLe»: Top, Right, Bottom, Left. В F12 → Computed видно, как браузер разложил сокращение.' },
      { type: 'page', demo: 'spacing', tag: 'отступы по шагам', section: 'Отступы', title: 'padding или <em>margin</em>?', lead: 'Внутри — padding, снаружи — margin. Смотрим, где фон.', minutes: 4, notes: 'Главный вопрос шага 4: «почему между карточками не белое?» — margin прозрачный.' },
      { type: 'theory', tag: 'box-sizing', section: 'box-sizing', title: 'box-sizing: <em>border-box</em>', lead: 'Одна строка, которая избавляет от арифметики.', minutes: 3, lang: 'css', file: 'style.css',
        code: '* {\n  box-sizing: border-box;\n}\n\n.card {\n  width: 300px;    /* вся коробка — 300 */\n  padding: 20px;   /* внутрь, не наружу */\n  border: 1px solid #ddd;\n}',
        items: [['По умолчанию', '`content-box`: width — только содержимое, padding и border прибавляются.', 'content-box'], ['border-box', 'width — вся коробка вместе с padding и рамкой. Содержимое ужимается само.', 'border-box'], ['Для всех', '`*` — селектор «все элементы». Ставим первой строкой style.css в каждом проекте.', 'universal selector — универсальный селектор']],
        notes: 'Это правило есть почти в каждом настоящем проекте. Пусть с сегодняшнего дня пишут его автоматически.' },
      { type: 'theory', tag: 'рамки', section: 'box-sizing', title: 'Рамки и <em>скругления</em>', lead: 'border — три значения, border-radius — углы.', minutes: 3, lang: 'css', file: 'style.css',
        code: 'border: 2px solid #e4e2da;  /* толщина стиль цвет */\nborder-left: 6px solid green;  /* одна сторона */\nborder: none;               /* без рамки */\n\nborder-radius: 12px;        /* все углы */\nborder-radius: 50%;         /* круг */',
        items: [['Три значения', 'Толщина, стиль (solid, dashed, dotted) и цвет. Без стиля рамки не будет.', 'border style — стиль рамки'], ['Одна сторона', '`border-left`, `border-bottom` — полоски, подчёркивания.', 'border side — сторона рамки'], ['Скругление', '`border-radius` скругляет углы и фон. 50% у квадрата — круг.', 'border radius — скругление']],
        notes: 'У кнопки-ссылки обычно убирают подчёркивание text-decoration: none и добавляют padding — получается кнопка.' },
      { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Посчитайте <em>ширину</em>', lead: 'box-sizing не задан — значит content-box.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card {\n  width: 300px;\n  padding: 20px;\n  border: 2px solid #ddd;\n  margin: 30px;\n}', question: 'Какая ширина у коробки на экране?', choices: ['344px', '300px', '404px', '340px'], correct: 0,
        explain: '300 + 20·2 + 2·2 = 344. margin в ширину коробки не входит — это расстояние до соседей.', notes: 'С border-box ответ был бы 300.' },
      { type: 'theory', tag: 'центр и схлопывание', section: 'Закрепление', title: 'margin: <em>auto и схлопывание</em>', lead: 'Две особенности внешних отступов.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.card {\n  width: 300px;\n  margin: 40px auto;  /* по центру */\n}\n\nh2 { margin-bottom: 20px; }\np  { margin-top: 30px; }\n/* между h2 и p — 30px, не 50 */',
        items: [['auto по бокам', 'Блок с заданной шириной встаёт по центру: свободное место делится поровну.', 'margin auto — автоотступ'], ['Схлопывание', 'Вертикальные margin соседей не складываются — берётся больший.', 'margin collapse — схлопывание'], ['Не для текста', '`margin: auto` центрирует блок. Текст внутри — `text-align: center` (урок 5).', 'centering — центрирование']],
        notes: 'Схлопывание — частая загадка: «почему отступ меньше, чем я написал?». Только по вертикали и только у блоков.' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Хотели воздух между текстом и краем белой карточки.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card {\n  background: #ffffff;\n  margin: 20px;\n}\n/* текст всё равно прилип к краю */', question: 'Что поправить?', choices: ['margin → padding: воздух внутри даёт padding', 'Увеличить margin до 40px', 'Добавить border', 'Убрать background'], correct: 0,
        explain: 'margin — снаружи, он отодвигает соседей. Расстояние от текста до края — padding.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Сколько <em>пикселей</em>?', lead: 'w — width, p — padding, b — border, m — margin, bb — border-box. mb / mt — margin снизу / сверху.', minutes: 4, notes: 'Считаем вслух: «двести плюс десять плюс десять…».' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему коробка <em>не такая</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Каждый раз — F12 → Computed: схема коробки показывает реальные числа.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>карточка товара</em>', lead: 'Фото, заголовок, описание, кнопка — с идеальными отступами.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Все шаги — в style.css.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>объявления</em>', lead: 'Блоки с отступами, полоской слева и вариантом-предупреждением.', minutes: 15, notes: 'Подсказка: «отступ внутри или снаружи?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают отступы в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: три карточки с разным текстом. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Текст прилип к краю', problem: 'Хотели белую карточку с отступом текста от края 20px, а текст прилип к краю фона, и карточка отодвинулась от соседей.', ask: 'Какое свойство здесь перепутали?', task: 'Белая карточка, текст отступает от её края на 20px.', got: 'Текст прилип к краю белого фона, а карточка отодвинулась от соседей.', file: 'style.css', bad: '.card {\n  background: #fff;\n  margin: 20px;\n}', good: '.card {\n  background: #fff;\n  padding: 20px;\n}', why: 'Воздух внутри, между текстом и краем фона, — это padding. margin отодвигает соседей.' },
      { title: 'Карточка шире', problem: 'Хотели карточку шириной ровно 300px, а на экране она 340px.', ask: 'Откуда лишние 40px?', task: 'Карточка шириной ровно 300px.', got: 'На экране карточка 340px.', file: 'style.css', bad: '.card {\n  width: 300px;\n  padding: 20px;\n}\n/* на экране 340px */', good: '* { box-sizing: border-box; }\n.card {\n  width: 300px;\n  padding: 20px;\n}', why: 'По умолчанию padding прибавляется к width. С border-box width — вся коробка.' },
      { title: 'Рамки не видно', problem: 'Хотели серую рамку 2px вокруг карточки, а рамки нет.', ask: 'Чего не хватает в border?', task: 'Серая рамка 2px вокруг карточки.', got: 'Рамки нет.', file: 'style.css', bad: '.card {\n  border: 2px #e4e2da;\n}', good: '.card {\n  border: 2px solid #e4e2da;\n}', why: 'Без стиля (solid, dashed…) рамка не рисуется — стиль по умолчанию none.' },
      { title: 'Кнопка не той формы', problem: 'Хотели кнопку: по бокам 24px, сверху и снизу 12px, а кнопка получилась высокой и узкой.', ask: 'Что не так с порядком значений?', task: 'Кнопка: по бокам 24px, сверху и снизу 12px.', got: 'Кнопка высокая и узкая.', file: 'style.css', bad: '/* хотели: бока 24, верх-низ 12 */\n.btn {\n  padding: 24px 12px;\n}', good: '.btn {\n  padding: 12px 24px;\n}', why: 'Два значения: сначала верх-низ, потом бока.' },
      { title: 'Не по центру', problem: 'Хотели карточку по центру страницы, а она во всю ширину.', ask: 'Почему margin: 0 auto не сработал?', task: 'Карточка по центру страницы.', got: 'Карточка во всю ширину, центра не видно.', file: 'style.css', bad: '.card {\n  margin: 0 auto;\n}\n/* не по центру */', good: '.card {\n  width: 300px;\n  margin: 0 auto;\n}', why: 'Блок без width и так во всю ширину — делить нечего. auto центрирует блок с заданной шириной.' },
      { title: 'Отступ вдвое меньше', problem: 'Хотели 40px между заголовком и абзацем, а между ними только 20px.', ask: 'Куда делись ещё 20px?', task: 'Между заголовком и абзацем 40px.', got: 'Между ними только 20px.', file: 'style.css', bad: 'h2 { margin-bottom: 20px; }\np  { margin-top: 20px; }\n/* между — 20, а не 40 */', good: 'h2 { margin-bottom: 40px; }\np  { margin-top: 0; }', why: 'Вертикальные margin соседей схлопываются: берётся больший. Задаём отступ с одной стороны.' },
    ],

    practice: {
      joint: {
        title: 'Карточка товара', files: 'index.html · style.css · beans.svg', flow: FLOW, tip: 'HTML готов, классы по БЭМ стоят. Все шаги — в <b>style.css</b>.',
        tasks: [
          ['Честная ширина', '* { box-sizing }', 'НОВОЕ: border-box'],
          ['Коробка', 'width · padding · border', 'НОВОЕ: слои'],
          ['Картинка', 'width: 100%', 'НОВОЕ: проценты'],
          ['Заголовок', 'margin: 16px 0 8px', 'НОВОЕ: сокращение'],
          ['Кнопка', 'padding: 12px 24px', 'урок 5: цвета'],
          ['По центру', 'margin: 40px auto', 'НОВОЕ: auto'],
        ],
      },
      solo: {
        title: 'Блоки-объявления', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Все шаги — в style.css.',
        tasks: [
          ['Честная ширина', 'box-sizing', 'как на уроке'],
          ['Блок', 'padding · border-left', 'полоска слева'],
          ['Текст', 'margin: 0 0 6px', 'убрать лишнее'],
          ['Предупреждение', '.notice--warning', 'модификатор'],
        ],
      },
    },

    glossary: [
      ['Блочная модель', 'box model', '«бокс модел»', 'content → margin'],
      ['Содержимое', 'content', '«контент»', 'width × height'],
      ['Внутренний отступ', 'padding', '«паддинг»', 'padding: 20px'],
      ['Рамка', 'border', '«бордер»', '1px solid #ddd'],
      ['Внешний отступ', 'margin', '«марджин»', 'margin: 24px'],
      ['Скругление', 'border-radius', '«бордер-радиус»', '12px'],
      ['Способ счёта размера', 'box-sizing', '«бокс-сайзинг»', 'border-box'],
      ['Универсальный селектор', 'universal selector', '«звёздочка»', '*'],
      ['Сокращённая запись', 'shorthand', '«шортхенд»', '10px 20px'],
      ['Автоотступ', 'margin: auto', '«авто»', '0 auto'],
      ['Схлопывание отступов', 'margin collapse', '«коллапс»', '20 + 30 → 30'],
      ['Ширина', 'width', '«видс»', '300px'],
      ['Высота', 'height', '«хайт»', 'auto'],
      ['Вычисленные стили', 'Computed', '«компьютед»', 'F12 → Computed'],
    ],

    summary: [
      ['Коробка', 'box model', ['content → padding → border → margin.', 'Фон заливает content и padding.', 'margin прозрачный.']],
      ['padding', 'inner space', ['Воздух между текстом и рамкой.', '1 значение — все стороны.', '2 — верх-низ и бока, 4 — по часовой.']],
      ['border', 'frame', ['Толщина, стиль, цвет: `1px solid #ddd`.', 'Одна сторона: `border-left`.', 'Скругление — `border-radius`.']],
      ['margin', 'outer space', ['Расстояние до соседей.', '`margin: 0 auto` — блок по центру.', 'Вертикальные соседние схлопываются.']],
      ['Ширина', 'width', ['content-box: width + padding + border.', 'border-box: width — вся коробка.', '`* { box-sizing: border-box; }` всегда.']],
      ['Отладка', 'Computed', ['F12 → Elements → Computed.', 'Схема коробки с числами.', 'Наведите — подсветит слой на странице.']],
    ],
    exceptions: [
      'Воздух внутри — padding, снаружи — margin.',
      'margin прозрачный: фон элемента его не заливает.',
      'Без border-box padding и рамка прибавляются к width.',
      'margin в ширину коробки не входит.',
      'Рамка без стиля (`2px #ddd`) не рисуется.',
      '`padding: 12px 24px` — сначала верх-низ, потом бока.',
      'Четыре значения — по часовой: верх, право, низ, лево.',
      '`margin: 0 auto` центрирует только блок с заданной шириной.',
      'Вертикальные margin соседей не складываются — берётся больший.',
      'Отрицательный padding не бывает; отрицательный margin — бывает, но пока не нужен.',
    ],
  };
})();
