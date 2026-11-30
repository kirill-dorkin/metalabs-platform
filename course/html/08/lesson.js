/* HTML&CSS #8. Display: block, inline, inline-block, none и первый flex.
   Переделан 27.11 по образцу TypeScript #1 (docs/STANDARD.md §2.6.0): цели и главное для итога, две разминки голосованием по уроку 7,
   «без кода» шаблоном движка (слова в строке и строки меню), у каждой темы вопрос до объяснения и действие после.
   Свои виды «как ложатся» и «первый flex» оставлены внутри тем. Задания практики и домашнее задание прежние. */
(() => {
  // Свой вид «Как ложатся коробки»: одна разметка, меняем display у ссылок
  const MARKUP = '<h2>Меню</h2><a>Кофе</a> <a>Чай</a><p>Свежая обжарка</p><div>© Кофейня Утро</div>';
  const HEAD = '/* разметка: h2 · a a · p · div */\n';
  // row: [display у a, с новой строки, width/height, padding сверху-снизу толкает соседей]
  const STEPS = [
    { css: '', code: HEAD + '/* стилей пока нет */', row: ['inline', '✗', '✗', '✗'], say: 'h2 и p: блочные: каждый с новой строки и во всю ширину. Ссылки: строчные: стоят в строке, как слова.', term: 'block / inline — блочный / строчный' },
    { css: 'a{width:120px;height:60px}', code: HEAD + 'a {\n  width: 120px;\n  height: 60px;\n}', line: [3, 4], row: ['inline', '✗', '✗ игнор', '✗'], say: 'У строчного элемента width и height не работают: его размер: это размер текста.', term: 'inline — строчный элемент' },
    { css: 'a{padding:16px;background:#fde6c8}', code: HEAD + 'a {\n  padding: 16px;\n  background: #fde6c8;\n}', line: 3, row: ['inline', '✗', '✗', '✗ наезжает'], say: 'padding у строчного рисуется, но сверху и снизу наезжает на соседей: строка его не раздвигает.', term: 'line box — строка' },
    { css: 'a{display:inline-block;width:120px;padding:16px;background:#fde6c8}', code: HEAD + 'a {\n  display: inline-block;\n  width: 120px;\n  padding: 16px;\n  background: #fde6c8;\n}', line: 3, row: ['inline-block', '✗', '✓', '✓'], say: '`inline-block`: в строку, как слово, но внутри честная коробка: width, padding и margin работают.', term: 'inline-block — строчно-блочный' },
    { css: 'a{display:block;padding:16px;background:#fde6c8}', code: HEAD + 'a {\n  display: block;\n  padding: 16px;\n  background: #fde6c8;\n}', line: 3, row: ['block', '✓', '✓', '✓'], say: '`block`: каждая ссылка с новой строки и во всю ширину. Так делают пункты мобильного меню.', term: 'block — блочный элемент' },
    { css: 'a{display:inline-block;padding:16px;background:#fde6c8}p{display:none}', code: HEAD + 'a {\n  display: inline-block;\n  padding: 16px;\n}\np {\n  display: none;\n}', line: [6, 7], row: ['inline-block', '✗', '✓', '✓'], gone: 'p', say: '`display: none`: элемента нет: ни видно, ни места не занимает. Страница сомкнулась.', term: 'display none — убрать из потока' },
    { css: 'a{display:inline-block;padding:16px;background:#fde6c8}p{visibility:hidden}', code: HEAD + 'a {\n  display: inline-block;\n  padding: 16px;\n}\np {\n  visibility: hidden;\n}', line: [6, 7], row: ['inline-block', '✗', '✓', '✓'], hidden: 'p', say: '`visibility: hidden`: невидимый, но место осталось: пустая дыра. Нужно редко.', term: 'visibility — видимость' },
  ];
  const FLEX_HTML = '<div class="promo"><b>Скидка 10%</b><span>на вторую пачку</span><a href="#">Подробнее</a></div>';
  const FLEX_BASE = '.promo{background:#fff4e0;padding:12px;border-radius:10px}.promo>*{background:#fde6c8;padding:6px 10px;border-radius:6px;margin:4px}a{color:#6b3e26}';
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги в <b>style.css</b>, display смотрим в F12 → Computed', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 8, title: 'Display', standard: 2,
    materials: {
      joint: { title: 'Практика: меню, бейджи, скрытие', files: ['style.css', 'index.html'] },
      solo: { title: 'Дополнительно: теги статьи', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: меню и бейджи', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Меню и бейджи»

Страница кондитерской. С помощью display превращаем ссылки в кнопки, список размеров: в ряд квадратиков, логотип-span: в блок, прячем служебный пункт меню и впервые пробуем display: flex.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html: в браузере. HTML готов, все шаги: в style.css.
3. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». Значение display смотрите в F12 → Computed.

Что нужно сделать (6 шагов):
• логотип: блоком;
• меню из кнопок и скрытый пункт;
• бейдж скидки;
• размеры-квадратики в ряд;
• кнопка фиксированной ширины;
• подвал на flex.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'В строку или<br><span>с новой</span>',
      sub: 'Почему одни элементы встают в строку, а другие с новой строки. Делаем кнопку из ссылки, прячем элементы и ставим их в ряд.',
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Отличить блочный элемент от строчного', 'kinds', 'Блочный начинается с новой строки, строчный стоит в строке как слово'],
        ['Сделать кнопку из ссылки', 'ib', '`inline-block` стоит в строке, а ширина и отступы у него работают'],
        ['Спрятать элемент вместе с его местом', 'hide', '`display: none` убирает и элемент, и место, `visibility` только вид'],
        ['Поставить элементы в ряд', 'flex', '`display: flex` у родителя ставит его детей в ряд'],
      ],
    },
    end: {
      next: 'Flexbox: главная и поперечная оси, justify-content, align-items, перенос и gap. Шапка сайта за пять строк.',
    },

    page: {
      flexintro: {
        zoom: 1.6,
        sayRight: true,
        steps: [
          {
            lang: 'css',
            file: 'style.css',
            html: '<div class="promo"><b>Скидка 10%</b><span>на вторую пачку</span><a href="#">Подробнее</a></div>',
            css: '.promo{background:#fff4e0;padding:12px;border-radius:10px}.promo>*{background:#fde6c8;padding:6px 10px;border-radius:6px;margin:4px}a{color:#6b3e26}b,span{display:block}',
            code: '.promo b,\n.promo span {\n  display: block;\n}',
            sel: '.promo',
            label: 'Внутри промо: блоки: каждый с новой строки, столбиком.',
            term: 'normal flow — обычный поток',
          },
          {
            css: '.promo{background:#fff4e0;padding:12px;border-radius:10px}.promo>*{background:#fde6c8;padding:6px 10px;border-radius:6px;margin:4px}a{color:#6b3e26}b,span{display:block}.promo{display:flex}',
            code: '.promo {\n  display: flex;\n}',
            sel: '.promo',
            label: '`display: flex` у РОДИТЕЛЯ: и все его дети встают в ряд. Даже блочные.',
            term: 'flex container — флекс-контейнер',
          },
          {
            css: '.promo{background:#fff4e0;padding:12px;border-radius:10px}.promo>*{background:#fde6c8;padding:6px 10px;border-radius:6px;margin:4px}a{color:#6b3e26}b,span{display:block}.promo{display:flex;align-items:center;justify-content:space-between}',
            code: '.promo {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}',
            sel: '.promo',
            label: 'А дальше: расставить по краям и выровнять. Это урок 9.',
            term: 'flexbox — флексбокс',
          },
        ],
      },
    },
    views: {
      // Живая страница с контурами коробок + таблица свойств для ссылок
      flow(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, STEPS.length - 1)), t = STEPS[i];
        const doc = '<!doctype html><html><head><meta charset="utf-8"><style>html{zoom:1.7}body{margin:0;padding:12px 16px;font:16px/1.5 Inter,sans-serif;color:#1d1f24;background:#fff}h2,p,a,div{outline:2px dashed #9aa0ad;outline-offset:0}div{margin-top:6px;color:#6b6f7b}h2{margin:0 0 6px;font-size:22px}p{margin:6px 0 0}a{color:#6b3e26;outline-color:#c2531d}' + t.css + '</style></head><body>' + MARKUP + '</body></html>';
        const names = ['display у a', 'с новой строки', 'width и height', 'padding раздвигает строку'];
        const table = names.map((n, k) => '<div class="fw-row"><span>' + n + '</span><b class="' + (/✓/.test(t.row[k]) ? 'ok' : /✗/.test(t.row[k]) ? 'no' : '') + '">' + h.esc(t.row[k]) + '</b></div>').join('');
        return '<div class="pair fw-pair"><div class="pane left"><div class="pane-heading"><span>style.css</span><span>ШАГ ' + (i + 1) + ' / ' + STEPS.length + '</span></div>' + h.codeWindow(t.code, { lang: 'css', active: [].concat(t.line || []) }) + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>' + h.stepButtons(i, STEPS.length) + '</div>'
          + '<div class="pane right"><div class="browser fw-browser"><div class="browser-bar"><span class="dots"><i></i><i></i><i></i></span><span class="addr">пунктир — границы коробок</span></div><iframe class="pv" tabindex="-1" title="Страница" srcdoc="' + h.esc(doc) + '"></iframe></div>'
          + '<div class="fw-table">' + table + (t.gone || t.hidden ? '<div class="fw-row"><span>p на странице</span><b class="no">' + (t.gone ? 'нет и места нет' : 'невидим, место есть') + '</b></div>' : '') + '</div></div></div>';
      },
    },

    // «Без кода» (шаблон движка scene): шаги с рисунками из библиотеки движка
    scene: {
      main: {
        steps: [
          {
            art: 'cells',
            label: 'Как слова',
            title: 'В СТРОКУ',
            items: ['Латте', 'Чай', 'Какао'],
            nums: false,
            say: 'Слова в предложении стоят друг за другом в одной строке, пока хватает места.',
          },
          {
            art: 'board',
            label: 'Строки меню',
            title: 'МЕНЮ',
            rows: [['Латте', '220'], ['Чай', '120'], ['Какао', '180']],
            say: 'Строки меню на доске всегда начинаются с новой строки и тянутся во всю ширину.',
          },
          {
            art: 'editor',
            label: 'CSS',
            ok: true,
            lines: ['span { display: inline; }', 'p { display: block; }'],
            bad: [2, 4, 19],
            tip: 'с новой строки',
            say: 'В CSS за это отвечает display: строчные стоят как слова, блочные как строки меню.',
          },
        ],
        sum: 'Строчные стоят как слова в строке, блочные начинаются с новой строки.',
        term: 'display — способ отображения',
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      main: {
        prompt: 'с новой строки?',
        cols: 4,
        lang: 'html',
        items: [
          ['<div>', 'да, block', 'element', 'С новой строки?', 'div блочный: новая строка и вся ширина.'],
          ['<span>', 'нет, inline', 'string', 'С новой строки?', 'span строчный: стоит в строке, как слово.'],
          ['<a>', 'нет, inline', 'string', 'С новой строки?', 'Ссылка стоит прямо в тексте: строчная.'],
          ['<p>', 'да, block', 'element', 'С новой строки?', 'Абзац всегда с новой строки.'],
          ['<li>', 'да, block', 'element', 'С новой строки?', 'Каждый пункт списка с новой строки.'],
          ['<img>', 'нет, inline', 'string', 'С новой строки?', 'Картинка строчная! Поэтому под ней бывает щель.'],
          ['<h1>', 'да, block', 'element', 'С новой строки?', 'Заголовок блочный.'],
          ['<strong>', 'нет, inline', 'string', 'С новой строки?', 'Выделение внутри текста: строчное.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: display. Почему одни элементы встают в строку, а другие с новой строки, как сделать кнопку из ссылки и как спрятать элемент. В конце первый flex.\n\nНа обложке то, что вы сможете после урока. В конце вернётесь к этому списку и проверите себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух 4 пункта «вы сможете». Сегодня разберёмся, почему у ссылки-кнопки не работала ширина.' },
      { self: 'Разминка по уроку 7: с border-box ширина width это вся коробка вместе с padding и рамкой. margin в неё не входит.\n\nСегодня узнаем, у каких элементов width вообще работает.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>ширину</em>', lead: 'Урок 7: border-box уже стоит.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.card {\n  width: 300px;\n  padding: 20px;\n  border: 2px solid #ddd;\n  margin: 16px;\n}',
        question: 'Какая ширина коробки?', choices: ['300px', '344px', '376px', '340px'], correct: 0,
        explain: 'С border-box width это вся коробка, margin не в счёт. Сегодня узнаем, у каких элементов width вообще работает.', notes: 'Голосование.' },
      { self: 'Разминка по уроку 7: воздух между текстом и краем кнопки даёт padding.\n\nСегодня узнаем, почему у ссылки-кнопки padding работает, а ширина нет.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>padding</em>', lead: 'Урок 7: воздух в кнопке.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.button {\n  ___: 12px 24px;\n}\n/* воздух от текста до края кнопки */', question: 'Какое свойство вписать?',
        choices: ['padding', 'margin', 'border', 'gap'], correct: 0,
        explain: 'Воздух внутри это padding: 12px сверху и снизу, 24px по бокам. margin это воздух снаружи.', notes: 'Голосование.' },
      { self: 'display решает, как элемент встаёт на странице. Слова в предложении стоят в одной строке, пока хватает места. Строки меню на доске всегда начинаются с новой строки.\n\nСтрочные элементы стоят как слова, блочные как строки меню.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Display: <em>слова и строки меню</em>',
        lead: 'В строку или с новой строки.', minutes: 2,
        notes: 'Без кода. Спросите: «почему слово не начинается с новой строки, а пункт меню начинается?» Так же ведут себя span и p.' },
      { self: 'Это ещё не объясняли. Подумайте над каждой карточкой и только потом откройте её: под ответом объяснение.\n\nДля каждого тега решите: он начинается с новой строки или стоит в строке.',
        type: 'guess', demo: 'main', tag: 'как думаете', section: 'Два вида', title: 'С новой <em>строки</em>?',
        lead: 'display по умолчанию: блок или в строку?', minutes: 2,
        notes: 'img строчный! Поэтому под картинкой бывает щель: она стоит на линии текста. Лечится display: block.' },
      { self: 'У каждого тега есть display по умолчанию.\n\nБлочный (`block`) начинается с новой строки и занимает всю ширину: h1, p, div, ul, li, section. У него работают width, height, margin и padding.\n\nСтрочный (`inline`) стоит в строке, ширина по тексту: a, span, strong, img. width и height он не замечает. Свойство `display` меняет поведение.',
        id: 'kinds', focus: [[1, 2], [4, 5], [2, 2]], type: 'theory', tag: 'тема 1 из 4', section: 'Два вида', title: 'Блочные и <em>строчные</em>',
        lead: 'У каждого тега есть display по умолчанию.', minutes: 3, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<!-- блочные: с новой строки, во всю ширину -->\n<h1> <p> <div> <ul> <li> <section> <header>\n\n<!-- строчные: в строку, как слова -->\n<a> <span> <strong> <em> <img>',
        items: [['block', 'Новая строка, вся ширина. width, height, margin, padding работают.', 'block — блочный'], ['inline', 'В строке, ширина по тексту. width и height не работают.', 'inline — строчный'], ['Можно поменять', 'Свойство `display` меняет поведение: span может стать блоком.', 'display — способ отображения']],
        notes: 'Тег выбираем по смыслу (урок 4), а поведение меняем в CSS.' },
      { self: 'Посмотрите по шагам: разметка одна, меняем display у ссылок. Пунктир показывает границы коробок.\n\nПеред каждым шагом скажите сами, что изменится на странице.',
        type: 'flow', id: 'flow', tag: 'как ложатся', section: 'Два вида', title: 'Как ложатся <em>коробки</em>',
        lead: 'Одна разметка, меняем display у ссылок.', minutes: 3, steps: 7,
        notes: 'Перед каждым шагом спрашивайте: «что изменится на странице?» Шаг 3 та самая проблема кнопки-ссылки из урока 7.' },
      { self: 'Проверьте себя: цене внутри абзаца задали display: block. Что с ней будет?', type: 'quiz', vote: true, tag: 'проверка', section: 'Два вида',
        title: 'Цена <em>стала блоком</em>', lead: 'span внутри абзаца, display: block.', minutes: 2, lang: 'html', file: 'index.html',
        code: '<p>Латте <span class="price">220 сом</span> и чай</p>\n\n<!-- style.css: .price { display: block; } -->', question: 'Что станет с ценой?',
        choices: ['Уйдёт на отдельную строку', 'Останется в той же строке', 'Исчезнет со страницы', 'Станет жирной'], correct: 0,
        explain: 'Блок начинается с новой строки и занимает всю ширину: цена оторвётся от текста.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: ссылке-кнопке задали ширину 200px, а она осталась по тексту. Почему?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'inline-block', title: 'Почему <em>не работает</em>?', lead: 'Хотели кнопку шириной 200px.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.button {\n  width: 200px;\n  padding: 12px;\n  background: #6b3e26;\n}\n/* <a class="button">Купить</a> */', question: 'Почему ширина не 200px?',
        choices: ['a строчный: width у него не работает', 'Не хватает box-sizing: border-box', 'У padding нет единицы измерения', 'Фон background мешает ширине'], correct: 0,
        explain: 'У строчного элемента width и height не работают. inline-block или block, и ширина заработает.', notes: 'Голосование до объяснения.' },
      { self: '`inline-block` это гибрид: стоит в строке, как слово, но внутри честная коробка. У него работают width, height, padding и margin со всех сторон.\n\nТак делают кнопки из ссылок, бейджи и пункты меню в строку. Между такими элементами в HTML есть пробел, и он виден как небольшой зазор.',
        id: 'ib', focus: [[1, 5], [7, 10], [2, 2]], type: 'theory', tag: 'тема 2 из 4', section: 'inline-block', title: 'inline-block: <em>кнопки и бейджи</em>',
        lead: 'В строке, но внутри коробка.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.button {\n  display: inline-block;\n  padding: 12px 24px;\n  width: 200px;\n}\n\n.badge {\n  display: inline-block;\n  padding: 2px 8px;\n}',
        items: [['Где нужен', 'Кнопки из ссылок, бейджи, пункты меню в строку.', 'inline-block — строчно-блочный'], ['Что работает', 'width, height, padding и margin со всех сторон.', 'box — коробка'], ['Пробел между', 'Пробел из HTML виден как небольшой зазор. Это нормально.', 'whitespace — пробел']],
        notes: 'Список в строку: li { display: inline-block }, у ul list-style: none и padding-left: 0. Скоро то же сделаем flex, проще.' },
      { self: 'Попробуйте сами: ссылка «Купить» должна быть кнопкой шириной 200px и стоять в строке с текстом.\n\nПотом откройте решение и сравните.',
        type: 'try', tag: 'пропуски', section: 'inline-block', title: 'Кнопка <em>из ссылки</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'css', file: 'style.css',
        code: [['index.html', '<p>Латте за 220 сом <a class="button" href="#">Купить</a></p>']], task: 'Какое значение display вписать вместо ___?',
        how: '.button {\n  display: ___;\n  width: 200px;\n  padding: 12px 24px;\n}',
        answer: '.button {\n  display: inline-block;\n  width: 200px;\n  padding: 12px 24px;\n}',
        lines: [['inline-block', 'в строке с текстом, а ширина и отступы работают.']],
        notes: 'Доп. вопрос: «а если block?» Ширина заработает, но кнопка уйдёт на отдельную строку.' },
      { self: 'Проверьте себя до объяснения: распроданный товар спрятали, а на его месте пустая дыра. Как сделать, чтобы соседи сомкнулись?', type: 'quiz',
        vote: true, tag: 'как думаете', section: 'Скрыть', title: 'Дыра <em>на месте товара</em>', lead: 'Карточку спрятали, а место осталось.', minutes: 2,
        lang: 'css', file: 'style.css', code: '.card--sold-out {\n  visibility: hidden;\n}', question: 'Как убрать дыру?',
        choices: ['display: none', 'opacity: 0', 'width: 0', 'color: white'], correct: 0,
        explain: '`visibility: hidden` оставляет место. `display: none` убирает элемент вместе с местом: соседи сомкнутся.', notes: 'Голосование до объяснения.' },
      { self: 'Два способа спрятать элемент.\n\n`display: none`: элемент выпадает со страницы вместе с местом, соседи смыкаются. `visibility: hidden`: элемент невидим, но место занимает, на странице дыра.\n\nСкрытое в CSS всё равно видно в коде страницы через F12. Секреты так не прячут.',
        id: 'hide', focus: [[1, 3], [5, 7], [2, 2]], type: 'theory', tag: 'тема 3 из 4', section: 'Скрыть', title: 'none или <em>hidden</em>',
        lead: 'Два способа спрятать, разный результат.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.card--sold-out {\n  display: none;        /* нет и места нет */\n}\n\n.hint {\n  visibility: hidden;   /* не видно, место есть */\n}',
        items: [['display: none', 'Элемент выпадает со страницы, соседи смыкаются. В F12 он виден.', 'display none — скрыть'], ['visibility: hidden', 'Невидимый, но занимает место: на странице дыра.', 'visibility — видимость'], ['Не для секретов', 'Скрытое CSS видно в коде страницы. Секреты так не прячут.', 'security — безопасность']],
        notes: 'Позже с JavaScript будем показывать и прятать элементы, переключая класс с display: none.' },
      { self: 'Проверьте себя: промокод для сотрудников спрятали через display: none. Увидит ли его посетитель сайта?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Скрыть', title: 'Спрятали <em>промокод</em>', lead: 'Секрет в HTML, display: none.', minutes: 2, lang: 'html',
        file: 'index.html', code: '<p class="staff">Промокод сотрудника: STAFF50</p>\n\n<!-- style.css: .staff { display: none; } -->',
        question: 'Увидит ли посетитель промокод?',
        choices: ['Да, в коде страницы через F12', 'Нет, он спрятан надёжно', 'Только с телефона', 'Только после обновления'], correct: 0,
        explain: 'display: none прячет только вид. Весь HTML приходит в браузер, и в F12 промокод виден. Секреты на страницу не кладут.',
        notes: 'Голосование. Покажите вживую в F12.' },
      { self: 'Проверьте себя до объяснения: текст и кнопка в блоке .promo стоят друг под другом. Нужно поставить их в ряд. Кому писать display: flex?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Flex', title: 'Кому <em>flex</em>?', lead: 'Текст и кнопка внутри .promo.', minutes: 2,
        lang: 'html', file: 'index.html', code: '<div class="promo">\n  <p>Скидка 10% до пятницы</p>\n  <a class="button" href="#">Купить</a>\n</div>',
        question: 'Где написать display: flex?', choices: ['У родителя .promo', 'У p и у ссылки', 'Только у ссылки', 'У body'], correct: 0,
        explain: 'flex пишут у родителя: он ставит своих детей в ряд. Подробно на следующем слайде.', notes: 'Голосование до объяснения.' },
      { self: 'Посмотрите по шагам: `display: flex` у родителя ставит его детей в ряд. Это только знакомство: оси и выравнивание на уроке 9.', type: 'page',
        demo: 'flexintro', id: 'flex', tag: 'тема 4 из 4', section: 'Flex', title: 'Первый <em>flex</em>', lead: 'display: flex у родителя ставит детей в ряд.',
        minutes: 2, notes: 'Только знакомство: «flex у родителя, дети в ряд». Оси и выравнивание: урок 9.' },
      { self: 'Попробуйте сами: поставьте текст и кнопку в блоке .promo в ряд.\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски',
        section: 'Flex', title: 'В ряд <em>одной строкой</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2, lang: 'css',
        file: 'style.css', code: [['index.html', '<div class="promo">\n  <p>Скидка 10% до пятницы</p>\n  <a class="button" href="#">Купить</a>\n</div>']],
        task: 'Что вписать вместо каждого ___?', how: '.___ {\n  display: ___;\n}', answer: '.promo {\n  display: flex;\n}',
        lines: [['.promo', 'родитель: flex пишут ему.'], ['flex', 'дети родителя встают в ряд.']],
        notes: 'Доп. вопрос: «а если написать flex у p?» В ряд встанут дети абзаца, а их там нет.' },
      { self: 'Типичные ошибки с display. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs',
        tag: 'отладка', section: 'Ошибки', title: 'Почему элемент <em>не там</em>?', lead: 'Сначала причина словами, потом исправление.', minutes: 3,
        notes: 'Каждый раз спрашивайте: «этот элемент блочный или строчный?» Ответ в F12 → Computed → display.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code, а `index.html` в браузере. Задание написано в комментариях, код пишите под каждым шагом.\n\nПосле каждого шага: Ctrl+S → F5 → сделайте то, что написано в строке «Проверьте:». Не совпало: перечитайте шаг и слайды урока.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>меню, бейджи, скрытие</em>',
        lead: 'Меню в строку, бейджи, кнопка и спрятанный товар.', minutes: 30,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «элемент блочный или строчный? что нужно поменять?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока: так преподаватель увидит, что тема закрыта. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Пусть каждый про себя ответит на 4 пункта. Потом тест урока. Домашка: меню и бейджи.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: теги статьи. Бейджи в строку, кнопка из ссылки и спрятанный блок.\n\nПосле каждого шага проверяйте в F12 → Computed, какой у элемента display.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>теги статьи</em>',
        lead: 'Бейджи, кнопка и спрятанный блок.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Не подсказывайте, спрашивайте: «блок или строчный?», «нужно ли место после скрытия?» Не успели: по желанию дома.' },
    ],

    bugs: [
      {
        title: 'Ширина не меняется',
        problem: 'Хотели кнопку-ссылку шириной 200px, а ширина по тексту.',
        ask: 'Почему width не работает у ссылки?',
        task: 'Кнопка-ссылка шириной 200px.',
        got: 'Ширина по тексту, width не работает.',
        file: 'style.css',
        bad: '.button {\n  width: 200px;\n}\n/* a — ширина по тексту */',
        good: '.button {\n  display: inline-block;\n  width: 200px;\n}',
        why: 'a: строчный, width ему не важен. inline-block: и ширина работает.',
      },
      {
        title: 'Кнопки наезжают',
        problem: 'Хотели пункты меню с отступами, ровно в строку, а фон кнопок налезает на строку выше.',
        ask: 'Почему отступ не раздвигает строки?',
        task: 'Пункты меню-кнопки с отступами, ровно в строку.',
        got: 'Фон кнопок налезает на строку выше.',
        file: 'style.css',
        bad: '.menu__link {\n  padding: 16px;\n}\n/* фон налезает на строку выше */',
        good: '.menu__link {\n  display: inline-block;\n  padding: 16px;\n}',
        why: 'У строчного padding сверху-снизу не раздвигает строку. inline-block: честная коробка.',
      },
      {
        title: 'Дыра вместо товара',
        problem: 'Проданный товар убрали, а на его месте осталась пустая дыра.',
        ask: 'Как убрать и товар, и место под ним?',
        task: 'Проданный товар убран, соседи сдвинулись.',
        got: 'Товар пропал, а на его месте пустая дыра.',
        file: 'style.css',
        bad: '.card--sold-out {\n  visibility: hidden;\n}',
        good: '.card--sold-out {\n  display: none;\n}',
        why: 'visibility оставляет место. display: none убирает и элемент, и место.',
      },
      {
        title: 'Щель под картинкой',
        problem: 'Хотели картинку вплотную к низу карточки, а под ней полоска 4px.',
        ask: 'Откуда взялась щель?',
        task: 'Картинка вплотную к низу карточки.',
        got: 'Под картинкой полоска 4px.',
        file: 'style.css',
        bad: '.card__image {\n  width: 200px;\n}\n/* снизу полоска 4px */',
        good: '.card__image {\n  display: block;\n  width: 200px;\n}',
        why: 'img строчный и стоит на линии текста: снизу место под «хвосты» букв. Блок: щели нет.',
      },
      {
        title: 'Точки у меню',
        problem: 'Фильтры встали в ряд, но точки и отступ слева остались.',
        ask: 'У какого элемента их надо убрать?',
        task: 'Фильтры в ряд, без точек и отступа слева.',
        got: 'В ряд встали, но точки и отступ слева остались.',
        file: 'style.css',
        bad: '.filters__item {\n  display: inline-block;\n}\n/* точки и отступ слева остались */',
        good: '.filters {\n  list-style: none;\n  padding-left: 0;\n}\n.filters__item {\n  display: inline-block;\n}',
        why: 'Маркеры и отступ: у самого списка ul. Убираем их у ul, а не у li.',
      },
      {
        title: 'Не встали в ряд',
        problem: 'Хотели текст и ссылку промо в один ряд, а всё равно столбиком.',
        ask: 'Кому нужно ставить display: flex?',
        task: 'Текст и ссылка промо: в один ряд.',
        got: 'Всё равно столбиком.',
        file: 'style.css',
        bad: '.promo__text,\n.promo__link {\n  display: flex;\n}\n/* всё равно столбиком */',
        good: '.promo {\n  display: flex;\n}',
        why: 'flex ставят РОДИТЕЛЮ: тогда его дети встают в ряд.',
      },
    ],

    practice: {
      joint: {
        title: 'Меню, бейджи, скрытие',
        files: 'index.html · style.css',
        flow: [
          'Распаковать ZIP, открыть папку в <b>VS Code</b>',
          'Все шаги в <b>style.css</b>, display смотрим в F12 → Computed',
          'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»',
        ],
        tip: 'HTML готов, классы по БЭМ стоят. Все шаги: в <b>style.css</b>.',
        tasks: [
          ['Кнопки меню', 'display: inline-block', 'урок 7: padding'],
          ['Фильтры в строку', 'li inline-block', 'НОВОЕ: список в ряд'],
          ['Бейдж', '.badge inline-block', 'НОВОЕ: таблетка'],
          ['Картинка', 'img display: block', 'НОВОЕ: щель снизу'],
          ['Скрыть', 'display: none', 'НОВОЕ: none'],
          ['Первый flex', '.promo { display: flex }', 'НОВОЕ: flex'],
        ],
      },
      solo: {
        title: 'Теги статьи',
        files: 'index.html · style.css',
        flow: [
          'Распаковать ZIP, открыть папку в <b>VS Code</b>',
          'Все шаги в <b>style.css</b>, display смотрим в F12 → Computed',
          'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»',
        ],
        tip: 'HTML готов. Все шаги: в style.css.',
        tasks: [
          ['Теги в строку', 'inline-block', 'без маркеров'],
          ['Черновик', 'display: none', 'спрятать'],
          ['Кнопка', 'inline-block + margin', 'отступ сверху'],
        ],
      },
    },

    glossary: [
      ['Способ отображения', 'display', '«дисплей»', 'display: block'],
      ['Блочный элемент', 'block', '«блочный»', '<div>'],
      ['Строчный элемент', 'inline', '«инлайн»', '<span>'],
      ['Строчно-блочный', 'inline-block', '«инлайн-блок»', '.button'],
      ['Скрыть', 'display: none', '«дисплей нон»', '.hidden'],
      ['Видимость', 'visibility', '«визибилити»', 'hidden'],
      ['Поток документа', 'normal flow', '«поток»', 'сверху вниз'],
      ['Строка', 'line box', '«строка»', 'inline в ряд'],
      ['Маркер списка', 'list-style', '«лист-стайл»', 'none'],
      ['Флекс-контейнер', 'flex container', '«флекс»', 'display: flex'],
      ['Флекс-элемент', 'flex item', '«элемент флекса»', 'ребёнок'],
      ['Бейдж', 'badge', '«бейдж»', '.badge'],
      ['Таблетка', 'pill', '«пилюля»', 'radius 999px'],
      ['Значение по умолчанию', 'default value', '«по умолчанию»', 'a → inline'],
    ],

    summary: [
      ['block', 'блочный', ['С новой строки, во всю ширину.', 'width, height, margin, padding работают.', 'div, p, h1, ul, li, section.']],
      ['inline', 'строчный', ['В строку, ширина по тексту.', 'width и height не работают.', 'a, span, strong, em, img.']],
      ['inline-block', 'гибрид', ['В строку, но коробка честная.', 'Кнопки, бейджи, меню в строку.', 'Между ними: маленький пробел.']],
      [
        'Скрыть',
        'none · hidden',
        ['`display: none`: нет и места.', '`visibility: hidden`: место осталось.', 'Скрытое видно в коде: не для секретов.'],
      ],
      ['Список в строку', 'list', ['ul: `list-style: none; padding-left: 0`.', 'li: `display: inline-block`.', 'Или flex у ul: урок 9.']],
      ['flex', 'знакомство', ['`display: flex` у родителя.', 'Дети встают в ряд.', 'Оси и выравнивание: урок 9.']],
    ],
    exceptions: [
      'Тег выбираем по смыслу, поведение меняем через display.',
      'У inline (a, span) width и height не работают.',
      'padding сверху-снизу у inline наезжает на соседние строки.',
      'inline-block: в строку, но с работающей коробкой.',
      'img: строчный: под картинкой бывает щель → display: block.',
      'display: none убирает и элемент, и место; visibility: только видимость.',
      'Маркеры убирают у ul (list-style: none), а не у li.',
      'flex ставят родителю, а не детям.',
      'Скрытое через CSS видно в F12: секреты так не прячут.',
      'Не берите div вместо span ради блока: поменяйте display.',
    ],
  };
})();
