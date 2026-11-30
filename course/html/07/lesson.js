/* HTML&CSS #7. Box Model: содержимое, padding, border, margin, сокращения, box-sizing и центрирование.
   Переделан 27.11 по образцу TypeScript #1 (docs/STANDARD.md §2.6.0): цели и главное для итога, две разминки голосованием по уроку 6,
   «без кода» шаблоном движка (книги в коробке), у каждой темы вопрос до объяснения и действие после.
   Свои виды «отступы по шагам» и «схема коробки» оставлены внутри тем. Задания практики и домашнее задание прежние. */
(() => {
  // Свой вид «Схема коробки»: как в F12 → Computed, со счётом итоговой ширины
  const STEPS = [
    { code: '.card {\n  width: 200px;\n}', line: 2, w: 200, pad: [0, 0, 0, 0], bor: 0, mar: 0, total: '200px', formula: '200', say: '`width`: ширина СОДЕРЖИМОГО. Пока коробка: только оно: текст прижат к краям.', term: 'content box — область содержимого' },
    { code: '.card {\n  width: 200px;\n  padding: 20px;\n}', line: 3, w: 200, pad: [20, 20, 20, 20], bor: 0, mar: 0, total: '240px', formula: '200 + 20 + 20', say: '`padding`: внутренний отступ, между текстом и краем. Фон его заливает. Коробка выросла до 240.', term: 'padding — внутренний отступ' },
    { code: '.card {\n  width: 200px;\n  padding: 20px;\n  border: 4px solid #333;\n}', line: 4, w: 200, pad: [20, 20, 20, 20], bor: 4, mar: 0, total: '248px', formula: '200 + 20·2 + 4·2', say: '`border`: рамка: толщина, стиль, цвет. Она тоже прибавляется к ширине.', term: 'border — рамка' },
    { code: '.card {\n  width: 200px;\n  padding: 20px;\n  border: 4px solid #333;\n  margin: 16px;\n}', line: 5, w: 200, pad: [20, 20, 20, 20], bor: 4, mar: 16, total: '248px', formula: '200 + 20·2 + 4·2', say: '`margin`: внешний отступ, расстояние до соседей. Он прозрачный и в ширину коробки не входит.', term: 'margin — внешний отступ' },
    { code: '.card {\n  box-sizing: border-box;\n  width: 200px;\n  padding: 20px;\n  border: 4px solid #333;\n}', line: 2, w: 152, pad: [20, 20, 20, 20], bor: 4, mar: 0, total: '200px', formula: 'width = вся коробка', bs: true, say: '`box-sizing: border-box`: width теперь вся коробка с padding и рамкой. Содержимое ужалось до 152, итог ровно 200.', term: 'box-sizing — способ считать размер' },
    { code: '.card {\n  box-sizing: border-box;\n  width: 200px;\n  padding: 10px 30px;\n  border: 4px solid #333;\n}', line: 4, w: 132, pad: [10, 30, 10, 30], bor: 4, mar: 0, total: '200px', formula: 'width = вся коробка', bs: true, say: 'Два значения: сверху-снизу 10, слева-справа 30. Четыре: по часовой стрелке: верх, право, низ, лево.', term: 'shorthand — сокращённая запись' },
    { collapse: true, code: '.a {\n  margin-bottom: 20px;\n}\n.b {\n  margin-top: 30px;\n}', line: [2, 5], say: 'Вертикальные margin соседей не складываются: между блоками 30, а не 50. Побеждает больший.', term: 'margin collapse — схлопывание отступов' },
  ];
  const DEMO_HTML = '<div class="card"><b>Кофе «Утро»</b><br>Эфиопия, светлая обжарка.</div><div class="card">Колумбия, средняя обжарка.</div>';
  const DEMO_BASE = 'body{background:#f6f3ee}.card{background:#fff;font-size:15px}';
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги в <b>style.css</b>, размеры смотрим в F12 → Computed', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 7, title: 'Box Model', standard: 2,
    materials: {
      joint: { title: 'Практика: карточка товара', files: ['style.css', 'index.html'] },
      solo: { title: 'Дополнительно: блоки-объявления', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: три карточки', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Три карточки»

Три карточки десертов с текстом разной длины. Задача: одинаковые аккуратные отступы внутри и между карточками: box-sizing, width, padding, border, margin, кнопка-контур и модификатор «скидка». И посчитать, сколько места остаётся под текст.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html: в браузере. HTML готов, все шаги: в style.css.
3. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». Размеры смотрите в F12 → Elements → Computed.

Что нужно сделать (5 шагов):
• box-sizing: border-box для всех элементов;
• коробка карточки: ширина, padding, рамка, скругление, отступы;
• отступы заголовка и текста;
• кнопка-контур;
• модификатор со скидкой.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Всё это<br><span>коробки</span>',
      sub: 'Любой элемент это коробка: содержимое, внутренний отступ, рамка и внешний отступ. Учимся давать блокам воздух и считать их размер.',
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Добавить блоку отступы и рамку', 'layers', 'Внутри `padding`, потом рамка `border`, снаружи `margin`'],
        ['Записать отступы сокращённо', 'short', 'Два значения это верх-низ и бока, четыре идут по часовой с верха'],
        ['Посчитать ширину блока', 'sizing', 'С `box-sizing: border-box` значение `width` это вся коробка'],
        ['Поставить блок по центру страницы', 'margin', '`margin: 0 auto` ставит по центру блок, у которого задана ширина'],
      ],
    },
    end: {
      next: 'Display: block, inline, inline-block и none. Почему одни элементы встают в строку, а другие с новой строки.',
    },

    page: {
      spacing: {
        zoom: 1.4,
        sayRight: true,
        steps: [
          {
            lang: 'css',
            file: 'style.css',
            html: '<div class="card"><b>Кофе «Утро»</b><br>Эфиопия, светлая обжарка.</div><div class="card">Колумбия, средняя обжарка.</div>',
            code: '.card {\n  width: 260px;\n}',
            css: 'body{background:#f6f3ee}.card{background:#fff;font-size:15px}.card{width:260px}',
            line: 2,
            sel: '.card',
            label: 'Две карточки без отступов: текст прилип к краям, карточки слиплись.',
            term: 'width — ширина',
          },
          {
            code: '.card {\n  width: 260px;\n  padding: 16px;\n}',
            css: 'body{background:#f6f3ee}.card{background:#fff;font-size:15px}.card{width:260px;padding:16px}',
            line: 3,
            sel: '.card',
            label: '`padding`: воздух ВНУТРИ. Белый фон расширился вместе с ним.',
            term: 'padding — внутренний отступ',
          },
          {
            code: '.card {\n  width: 260px;\n  padding: 16px;\n  border: 2px solid #e4e2da;\n}',
            css: 'body{background:#f6f3ee}.card{background:#fff;font-size:15px}.card{width:260px;padding:16px;border:2px solid #e4e2da}',
            line: 4,
            sel: '.card',
            label: '`border`: рамка по краю padding.',
            term: 'border — рамка',
          },
          {
            code: '.card {\n  width: 260px;\n  padding: 16px;\n  border: 2px solid #e4e2da;\n  margin-bottom: 16px;\n}',
            css: 'body{background:#f6f3ee}.card{background:#fff;font-size:15px}.card{width:260px;padding:16px;border:2px solid #e4e2da;margin-bottom:16px}',
            line: 5,
            label: '`margin`: воздух СНАРУЖИ: карточки раздвинулись, а фон между ними: от страницы.',
            term: 'margin — внешний отступ',
          },
          {
            code: '.card {\n  width: 260px;\n  padding: 16px;\n  border: 2px solid #e4e2da;\n  margin-bottom: 16px;\n  border-radius: 14px;\n}',
            css: 'body{background:#f6f3ee}.card{background:#fff;font-size:15px}.card{width:260px;padding:16px;border:2px solid #e4e2da;margin-bottom:16px;border-radius:14px}',
            line: 6,
            sel: '.card',
            label: '`border-radius`: скругление углов. Работает и с рамкой, и без неё.',
            term: 'border radius — скругление',
          },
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

    // «Без кода» (шаблон движка scene): шаги с рисунками из библиотеки движка
    scene: {
      main: {
        steps: [
          {
            art: 'box',
            label: 'Содержимое',
            alone: true,
            tag: 'КНИГИ',
            say: 'В коробке книги: это содержимое. Если положить их вплотную к стенке, углы помнутся.',
          },
          {
            art: 'box',
            label: 'Прокладка и стенка',
            sealed: true,
            alone: true,
            tag: 'КНИГИ',
            say: 'Между книгами и стенкой кладут мягкую прокладку, это padding. Стенка коробки это border.',
          },
          {
            art: 'editor',
            label: 'CSS',
            ok: true,
            lines: ['.card {', '  padding: 20px;', '  border: 1px solid;', '  margin: 24px; }'],
            bad: [4, 2, 15],
            tip: 'место до соседей',
            say: 'Между коробками на полке оставляют место, это margin. Так устроен любой блок на странице.',
          },
        ],
        sum: 'Блок как коробка: внутри padding, стенка border, снаружи margin.',
        term: 'box model — блочная модель',
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      short: {
        prompt: 'что значит?',
        cols: 3,
        lang: 'css',
        items: [
          ['padding: 20px;', 'со всех сторон', 'number', 'Что значит?', 'Одно значение: одинаково со всех четырёх сторон.'],
          ['padding: 10px 30px;', 'верх-низ 10, бока 30', 'string', 'Что значит?', 'Два значения: первое сверху и снизу, второе слева и справа.'],
          [
            'margin: 5px 10px 15px 20px;',
            'слева 20',
            'string',
            'Чему равен отступ слева?',
            'Четыре значения по часовой с верха: верх, право, низ, лево.',
          ],
          ['margin: 0 auto;', 'по центру', 'string', 'Что значит?', 'Сверху и снизу 0, по бокам поровну: блок встаёт по центру.'],
          ['padding: -10px;', 'не работает', 'error', 'Что значит?', 'padding не бывает отрицательным: браузер пропустит объявление.'],
          ['margin-top: 16px;', 'только сверху', 'number', 'Что значит?', 'Полная запись для одной стороны.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: Box Model. Любой элемент на странице это коробка: содержимое, внутренний отступ, рамка и внешний отступ. Сегодня карточки получат воздух, рамки и скругления.\n\nНа обложке то, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух 4 пункта «вы сможете». После урока страница перестанет быть «слипшейся».' },
      { self: 'Разминка по уроку 6: вес селектора важнее порядка. Два класса сильнее одного, даже если правило выше.\n\nСегодня тоже работаем с классами по БЭМ, но уже с размерами и отступами.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>вес</em>', lead: 'Урок 6: цена внутри карточки.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.card .card__price {\n  color: orange;\n}\n.card__price {\n  color: green;\n}', question: 'Какого цвета цена?',
        choices: ['Оранжевая: два класса сильнее', 'Зелёная: правило ниже', 'Чёрная', 'Половина на половину'], correct: 0,
        explain: 'Вес важнее порядка. Сегодня тоже классы по БЭМ, но уже с размерами и отступами.', notes: 'Голосование.' },
      { self: 'Разминка по уроку 6: элемент блока называют через два подчёркивания.\n\nСегодня у карточки появятся отступы, рамка и скругление.', type: 'quiz',
        vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>БЭМ</em>', lead: 'Урок 6: картинка внутри карточки.', minutes: 2, lang: 'html',
        file: 'index.html', code: '<article class="card">\n  <img class="___" src="latte.svg" alt="Латте">\n</article>',
        question: 'Какой класс у картинки по БЭМ?', choices: ['card__image', 'card-image', 'card--image', 'image'], correct: 0,
        explain: 'Элемент блока: имя блока и два подчёркивания. card--image был бы вариантом карточки, а не её частью.', notes: 'Голосование.' },
      { self: 'Box Model похожа на книги в коробке. Книги это содержимое. Между книгами и стенкой кладут прокладку, это padding. Стенка коробки это border. Между коробками на полке оставляют место, это margin.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Box Model: <em>книги в коробке</em>',
        lead: 'Содержимое, прокладка, стенка и место до соседей.', minutes: 2,
        notes: 'Без кода. Спросите: «зачем прокладка, если коробка и так закрыта?» Чтобы книги не прилипали к стенке. Так padding отодвигает текст от рамки.' },
      { self: 'Проверьте себя до объяснения: у белой карточки отступ 20px, но текст всё равно прилип к её краю. Что поправить?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Коробка', title: 'Текст <em>прилип</em>', lead: 'Хотели воздух между текстом и краем карточки.', minutes: 2, lang: 'css',
        file: 'style.css', code: '.card {\n  background: #ffffff;\n  margin: 20px;\n}\n/* текст всё равно прилип к краю */', question: 'Что поправить?',
        choices: ['Заменить margin на padding', 'Увеличить margin до 40px', 'Добавить рамку border', 'Убрать белый фон'], correct: 0,
        explain: 'margin снаружи: он отодвигает соседей. Расстояние от текста до края карточки даёт padding.', notes: 'Голосование до объяснения.' },
      { self: 'Каждый элемент это коробка из четырёх слоёв от центра наружу.\n\nСодержимое: текст и картинки, его размер задают `width` и `height`. `padding`: воздух от содержимого до рамки, фон его заливает. `border`: сама рамка, `border-radius` скругляет углы. `margin`: воздух снаружи до соседей, он всегда прозрачный.',
        id: 'layers', focus: [[2, 2], [3, 4], [5, 5]], type: 'theory', tag: 'тема 1 из 4', section: 'Коробка', title: 'Каждый элемент <em>это коробка</em>',
        lead: 'Четыре слоя от центра наружу.', minutes: 3, lang: 'css', file: 'style.css', codeTitle: 'CSS',
        code: '.card {\n  width: 300px;        /* содержимое */\n  padding: 20px;       /* воздух внутри */\n  border: 1px solid #ddd; /* рамка */\n  margin: 24px;        /* воздух снаружи */\n  border-radius: 12px; /* скругление */\n}',
        items: [['Содержимое', 'Текст, картинки, другие элементы. Размер задают width и height.', 'content — содержимое'], ['padding и border', 'padding от содержимого до рамки, фон его заливает. border сама рамка.', 'padding · border'], ['margin', 'Снаружи рамки, до соседних элементов. Всегда прозрачный.', 'margin — внешний отступ']],
        notes: 'У рамки три значения: толщина, стиль (solid, dashed) и цвет. Без стиля рамки не будет. border-radius: 50% у квадрата даёт круг.' },
      { self: 'Посмотрите по шагам: внутри padding, снаружи margin. Следите, куда доходит фон карточки.', type: 'page', demo: 'spacing', id: 'spacing',
        tag: 'отступы по шагам', section: 'Коробка', title: 'padding или <em>margin</em>?', lead: 'Внутри padding, снаружи margin. Смотрим, где фон.',
        minutes: 2, notes: 'Главный вопрос шага 4: «почему между карточками не белое?» margin прозрачный.' },
      { self: 'Попробуйте сами: карточка с воздухом внутри, тонкой рамкой, скруглёнными углами и местом до соседей.\n\nПотом откройте решение и сравните.',
        type: 'try', tag: 'пропуски', section: 'Коробка', title: 'Соберите <em>коробку</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.',
        minutes: 2, lang: 'css', file: 'style.css',
        code: [['задача', '/* карточка:\n   воздух внутри 20px,\n   рамка 1px серая,\n   до соседей 24px,\n   углы скруглены на 12px */']],
        task: 'Какое свойство вписать вместо каждого ___?', how: '.card {\n  ___: 20px;\n  ___: 1px solid #ddd;\n  ___: 24px;\n  border-___: 12px;\n}',
        answer: '.card {\n  padding: 20px;\n  border: 1px solid #ddd;\n  margin: 24px;\n  border-radius: 12px;\n}',
        lines: [['padding', 'воздух внутри: от текста до рамки.'], ['border', 'рамка: толщина, стиль, цвет.'], ['margin', 'воздух снаружи: до соседей.'], ['border-radius', 'скругление углов.']],
        notes: 'Доп. вопрос: «а если убрать solid?» Рамки не будет: без стиля она не рисуется.' },
      { self: 'Это ещё не объясняли. Подумайте над каждой карточкой и только потом откройте её: под ответом объяснение.\n\nДля каждой записи скажите, какие получатся отступы.',
        type: 'guess', demo: 'short', tag: 'как думаете', section: 'Сокращения', title: 'Что значит <em>запись</em>?',
        lead: 'Одно, два или четыре значения. Сначала свой ответ.', minutes: 2, notes: 'На карточке с четырьмя значениями покажите на часах: 12, 3, 6, 9 часов.' },
      { self: 'У padding и margin есть короткая запись.\n\nОдно значение: одинаково со всех сторон. Два: первое сверху и снизу, второе слева и справа. Четыре: по часовой стрелке с 12 часов, верх, право, низ, лево.\n\nЕсли нужна одна сторона, пишут полное имя: `padding-left`, `margin-bottom`.',
        id: 'short', focus: [[1, 1], [2, 3], [5, 5]], type: 'theory', tag: 'тема 2 из 4', section: 'Сокращения', title: 'padding и margin: <em>сокращения</em>',
        lead: 'Одно, два или четыре значения.', minutes: 2, lang: 'css', file: 'style.css',
        code: 'padding: 20px;             /* со всех сторон */\npadding: 10px 20px;        /* верх-низ | бока */\npadding: 10px 20px 30px 0; /* верх право низ лево */\n\nmargin-top: 16px;          /* одна сторона */',
        items: [['Два значения', 'Первое сверху и снизу, второе слева и справа.', 'shorthand — сокращение'], ['Четыре', 'По часовой стрелке с 12 часов: верх, право, низ, лево.', 'clockwise — по часовой'], ['Одна сторона', '`padding-left`, `margin-bottom`: когда нужна только одна.', 'longhand — полная запись']],
        notes: 'В F12 → Computed видно, как браузер разложил сокращение на четыре стороны.' },
      { self: 'Попробуйте сами: у кнопки воздух сверху и снизу 10px, по бокам 30px. Запишите одним свойством.\n\nПотом откройте решение и сравните.',
        type: 'try', tag: 'пропуски', section: 'Сокращения', title: 'Отступы <em>кнопки</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.',
        minutes: 2, lang: 'css', file: 'style.css', code: [['задача', '/* кнопка:\n   сверху и снизу 10px,\n   слева и справа 30px */']],
        task: 'Какие значения вписать вместо ___?', how: '.button {\n  padding: ___ ___;\n}', answer: '.button {\n  padding: 10px 30px;\n}',
        lines: [['10px 30px', 'первое значение верх и низ, второе бока.']],
        notes: 'Доп. вопрос: «как добавить только 8px сверху?» margin-top или padding-top, смотря что нужно.' },
      { self: 'Проверьте себя до объяснения: у карточки ширина 300px, а ещё отступы и рамка. Какой ширины она будет на экране?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Ширина', title: 'Посчитайте <em>ширину</em>', lead: 'box-sizing не задан.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card {\n  width: 300px;\n  padding: 20px;\n  border: 2px solid #ddd;\n  margin: 30px;\n}', question: 'Какая ширина у коробки на экране?',
        choices: ['344px', '300px', '404px', '340px'], correct: 0,
        explain: '300 + 20·2 + 2·2 = 344. margin в ширину коробки не входит: это расстояние до соседей.',
        notes: 'Голосование до объяснения. С border-box ответ был бы 300.' },
      { self: 'Пройдите схему по шагам, как в F12 → Computed: добавляем слои и считаем ширину.\n\nНа каждом шаге сначала скажите сами, какая теперь ширина.',
        type: 'box', id: 'sizing', tag: 'схема коробки', section: 'Ширина', title: 'Из чего складывается <em>ширина</em>', lead: 'Схема как в F12 → Computed.',
        minutes: 4, steps: 7,
        notes: 'Перед шагами 2–3 спросите: «какая теперь ширина?» Шаг 5 главный: с border-box считать не нужно. Откройте F12 → Computed на любом сайте и найдите такую же схему.' },
      { self: 'По умолчанию `width` это только содержимое, а padding и рамка прибавляются сверху. Поэтому приходится считать.\n\n`box-sizing: border-box` меняет правило: width это вся коробка вместе с padding и рамкой, содержимое ужимается само.\n\nСелектор `*` выбирает все элементы. Это правило пишут первой строкой style.css в каждом проекте.',
        id: 'boxsizing', focus: [[1, 3], [5, 7], [1, 1]], type: 'theory', tag: 'box-sizing', section: 'Ширина', title: 'box-sizing: <em>border-box</em>',
        lead: 'Одна строка вместо арифметики.', minutes: 2, lang: 'css', file: 'style.css',
        code: '* {\n  box-sizing: border-box;\n}\n\n.card {\n  width: 300px;    /* вся коробка: 300 */\n  padding: 20px;   /* внутрь, не наружу */\n  border: 1px solid #ddd;\n}',
        items: [['По умолчанию', '`content-box`: width только содержимое, padding и рамка прибавляются.', 'content-box'], ['border-box', 'width это вся коробка с padding и рамкой.', 'border-box'], ['Для всех', '`*` выбирает все элементы. Первая строка style.css.', 'universal selector — универсальный селектор']],
        notes: 'Это правило есть почти в каждом настоящем проекте. Пусть с сегодняшнего дня пишут его автоматически.' },
      { self: 'Проверьте себя: та же карточка, но теперь с border-box. Какой она ширины?', type: 'quiz', vote: true, tag: 'проверка', section: 'Ширина',
        title: 'Теперь <em>border-box</em>', lead: 'Та же карточка, одна строка сверху.', minutes: 2, lang: 'css', file: 'style.css',
        code: '* { box-sizing: border-box; }\n\n.card {\n  width: 300px;\n  padding: 20px;\n  border: 2px solid #ddd;\n}', question: 'Какая ширина у коробки?',
        choices: ['300px', '344px', '340px', '256px'], correct: 0,
        explain: 'С border-box width это вся коробка: 300px. Содержимому остаётся 300 − 40 − 4 = 256px.',
        notes: 'Голосование. 256 это ширина содержимого: хороший повод поговорить.' },
      { self: 'Проверьте себя до объяснения: у заголовка отступ снизу 20px, у абзаца под ним отступ сверху 30px. Какое расстояние будет между ними?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Центр', title: 'Сколько <em>между ними</em>?', lead: 'Отступ снизу у h2 и сверху у p.',
        minutes: 2, lang: 'css', file: 'style.css', code: 'h2 { margin-bottom: 20px; }\np  { margin-top: 30px; }', question: 'Расстояние между h2 и p?',
        choices: ['30px', '50px', '20px', '10px'], correct: 0,
        explain: 'Вертикальные margin соседей не складываются: берётся больший, 30px. Это называется схлопывание.',
        notes: 'Голосование до объяснения. Почти все скажут 50.' },
      { self: 'Две особенности внешних отступов.\n\n`margin: 40px auto` у блока с заданной шириной ставит его по центру: свободное место по бокам делится поровну. Текст внутри так не центрируют, для него `text-align: center`.\n\nВертикальные margin соседей не складываются, берётся больший. Это схлопывание.',
        id: 'margin', focus: [[2, 3], [6, 7], [8, 8]], type: 'theory', tag: 'тема 4 из 4', section: 'Центр', title: 'margin: <em>auto и схлопывание</em>',
        lead: 'Две особенности внешних отступов.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.card {\n  width: 300px;\n  margin: 40px auto;  /* по центру */\n}\n\nh2 { margin-bottom: 20px; }\np  { margin-top: 30px; }\n/* между h2 и p 30px, не 50 */',
        items: [['auto по бокам', 'Блок с заданной шириной встаёт по центру.', 'margin auto — автоотступ'], ['Схлопывание', 'Вертикальные margin соседей не складываются: берётся больший.', 'margin collapse — схлопывание'], ['Не для текста', '`margin: auto` центрирует блок. Текст: `text-align: center`.', 'centering — центрирование']],
        notes: 'Схлопывание частая загадка: «почему отступ меньше, чем я написал?» Только по вертикали.' },
      { self: 'Попробуйте сами: карточка шириной 300px по центру страницы, сверху и снизу отступ 40px.\n\nПотом откройте решение и сравните.', type: 'try',
        tag: 'пропуски', section: 'Центр', title: 'Карточка <em>по центру</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        lang: 'css', file: 'style.css', code: [['задача', '/* карточка 300px по центру,\n   сверху и снизу 40px */']], task: 'Что вписать вместо ___?',
        how: '.card {\n  width: 300px;\n  margin: 40px ___;\n}', answer: '.card {\n  width: 300px;\n  margin: 40px auto;\n}',
        lines: [['auto', 'по бокам поровну: блок встаёт по центру.']],
        notes: 'Доп. вопрос: «а без width сработает?» Нет: блок и так во всю ширину, делить нечего.' },
      { self: 'Типичные ошибки с отступами и размерами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.',
        type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему блок <em>не такой</em>?', lead: 'Сначала причина словами, потом исправление.',
        minutes: 3, notes: 'Открывайте F12 → Computed: схема коробки сразу показывает, где лишний отступ.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` в браузере. Задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Не совпало: перечитайте шаг и слайды урока.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>карточка товара</em>',
        lead: 'Отступы, рамка, скругление и карточка по центру.', minutes: 28,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Первой строкой style.css: * { box-sizing: border-box; }.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока: так преподаватель увидит, что тема закрыта. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3,
        notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока. Домашка: три карточки с одинаковыми отступами.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: блоки-объявления. Отступы, рамки, скругления и одинаковая ширина.\n\nПосле каждого шага проверяйте размеры в F12 → Computed.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>блоки-объявления</em>',
        lead: 'Отступы, рамки, скругления.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Не подсказывайте, спрашивайте: «это воздух внутри или снаружи?», «что показывает Computed?» Не успели: по желанию дома.' },
    ],

    bugs: [
      {
        title: 'Текст прилип к краю',
        problem: 'Хотели белую карточку с отступом текста от края 20px, а текст прилип к краю фона, и карточка отодвинулась от соседей.',
        ask: 'Какое свойство здесь перепутали?',
        task: 'Белая карточка, текст отступает от её края на 20px.',
        got: 'Текст прилип к краю белого фона, а карточка отодвинулась от соседей.',
        file: 'style.css',
        bad: '.card {\n  background: #fff;\n  margin: 20px;\n}',
        good: '.card {\n  background: #fff;\n  padding: 20px;\n}',
        why: 'Воздух внутри, между текстом и краем фона, это padding. margin отодвигает соседей.',
      },
      {
        title: 'Карточка шире',
        problem: 'Хотели карточку шириной ровно 300px, а на экране она 340px.',
        ask: 'Откуда лишние 40px?',
        task: 'Карточка шириной ровно 300px.',
        got: 'На экране карточка 340px.',
        file: 'style.css',
        bad: '.card {\n  width: 300px;\n  padding: 20px;\n}\n/* на экране 340px */',
        good: '* { box-sizing: border-box; }\n.card {\n  width: 300px;\n  padding: 20px;\n}',
        why: 'По умолчанию padding прибавляется к width. С border-box width: вся коробка.',
      },
      {
        title: 'Рамки не видно',
        problem: 'Хотели серую рамку 2px вокруг карточки, а рамки нет.',
        ask: 'Чего не хватает в border?',
        task: 'Серая рамка 2px вокруг карточки.',
        got: 'Рамки нет.',
        file: 'style.css',
        bad: '.card {\n  border: 2px #e4e2da;\n}',
        good: '.card {\n  border: 2px solid #e4e2da;\n}',
        why: 'Без стиля (solid, dashed…) рамка не рисуется: стиль по умолчанию none.',
      },
      {
        title: 'Кнопка не той формы',
        problem: 'Хотели кнопку: по бокам 24px, сверху и снизу 12px, а кнопка получилась высокой и узкой.',
        ask: 'Что не так с порядком значений?',
        task: 'Кнопка: по бокам 24px, сверху и снизу 12px.',
        got: 'Кнопка высокая и узкая.',
        file: 'style.css',
        bad: '/* хотели: бока 24, верх-низ 12 */\n.btn {\n  padding: 24px 12px;\n}',
        good: '.btn {\n  padding: 12px 24px;\n}',
        why: 'Два значения: сначала верх-низ, потом бока.',
      },
      {
        title: 'Не по центру',
        problem: 'Хотели карточку по центру страницы, а она во всю ширину.',
        ask: 'Почему margin: 0 auto не сработал?',
        task: 'Карточка по центру страницы.',
        got: 'Карточка во всю ширину, центра не видно.',
        file: 'style.css',
        bad: '.card {\n  margin: 0 auto;\n}\n/* не по центру */',
        good: '.card {\n  width: 300px;\n  margin: 0 auto;\n}',
        why: 'Блок без width и так во всю ширину: делить нечего. auto центрирует блок с заданной шириной.',
      },
      {
        title: 'Отступ вдвое меньше',
        problem: 'Хотели 40px между заголовком и абзацем, а между ними только 20px.',
        ask: 'Куда делись ещё 20px?',
        task: 'Между заголовком и абзацем 40px.',
        got: 'Между ними только 20px.',
        file: 'style.css',
        bad: 'h2 { margin-bottom: 20px; }\np  { margin-top: 20px; }\n/* между — 20, а не 40 */',
        good: 'h2 { margin-bottom: 40px; }\np  { margin-top: 0; }',
        why: 'Вертикальные margin соседей схлопываются: берётся больший. Задаём отступ с одной стороны.',
      },
    ],

    practice: {
      joint: {
        title: 'Карточка товара',
        files: 'index.html · style.css · beans.svg',
        flow: [
          'Распаковать ZIP, открыть папку в <b>VS Code</b>',
          'Все шаги в <b>style.css</b>, размеры смотрим в F12 → Computed',
          'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»',
        ],
        tip: 'HTML готов, классы по БЭМ стоят. Все шаги: в <b>style.css</b>.',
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
        title: 'Блоки-объявления',
        files: 'index.html · style.css',
        flow: [
          'Распаковать ZIP, открыть папку в <b>VS Code</b>',
          'Все шаги в <b>style.css</b>, размеры смотрим в F12 → Computed',
          'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»',
        ],
        tip: 'HTML готов. Все шаги: в style.css.',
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
      ['padding', 'inner space', ['Воздух между текстом и рамкой.', '1 значение: все стороны.', '2: верх-низ и бока, 4: по часовой.']],
      ['border', 'frame', ['Толщина, стиль, цвет: `1px solid #ddd`.', 'Одна сторона: `border-left`.', 'Скругление: `border-radius`.']],
      ['margin', 'outer space', ['Расстояние до соседей.', '`margin: 0 auto`: блок по центру.', 'Вертикальные соседние схлопываются.']],
      ['Ширина', 'width', ['content-box: width + padding + border.', 'border-box: width: вся коробка.', '`* { box-sizing: border-box; }` всегда.']],
      ['Отладка', 'Computed', ['F12 → Elements → Computed.', 'Схема коробки с числами.', 'Наведите: подсветит слой на странице.']],
    ],
    exceptions: [
      'Воздух внутри: padding, снаружи: margin.',
      'margin прозрачный: фон элемента его не заливает.',
      'Без border-box padding и рамка прибавляются к width.',
      'margin в ширину коробки не входит.',
      'Рамка без стиля (`2px #ddd`) не рисуется.',
      '`padding: 12px 24px`: сначала верх-низ, потом бока.',
      'Четыре значения: по часовой: верх, право, низ, лево.',
      '`margin: 0 auto` центрирует только блок с заданной шириной.',
      'Вертикальные margin соседей не складываются: берётся больший.',
      'Отрицательный padding не бывает; отрицательный margin: бывает, но пока не нужен.',
    ],
  };
})();
