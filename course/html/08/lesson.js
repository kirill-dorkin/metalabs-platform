/* HTML&CSS #8. Display — block, inline, inline-block, none и знакомство с flex. */
(() => {
  // Свой вид «Как ложатся коробки»: одна разметка, меняем display у ссылок
  const MARKUP = '<h2>Меню</h2><a>Кофе</a> <a>Чай</a><p>Свежая обжарка</p><div>© Кофейня Утро</div>';
  const HEAD = '/* разметка: h2 · a a · p · div */\n';
  // row: [display у a, с новой строки, width/height, padding сверху-снизу толкает соседей]
  const STEPS = [
    { css: '', code: HEAD + '/* стилей пока нет */', row: ['inline', '✗', '✗', '✗'], say: 'h2 и p — блочные: каждый с новой строки и во всю ширину. Ссылки — строчные: стоят в строке, как слова.', term: 'block / inline — блочный / строчный' },
    { css: 'a{width:120px;height:60px}', code: HEAD + 'a {\n  width: 120px;\n  height: 60px;\n}', line: [3, 4], row: ['inline', '✗', '✗ игнор', '✗'], say: 'У строчного элемента width и height не работают: его размер — это размер текста.', term: 'inline — строчный элемент' },
    { css: 'a{padding:16px;background:#fde6c8}', code: HEAD + 'a {\n  padding: 16px;\n  background: #fde6c8;\n}', line: 3, row: ['inline', '✗', '✗', '✗ наезжает'], say: 'padding у строчного рисуется, но сверху и снизу наезжает на соседей — строка его не раздвигает.', term: 'line box — строка' },
    { css: 'a{display:inline-block;width:120px;padding:16px;background:#fde6c8}', code: HEAD + 'a {\n  display: inline-block;\n  width: 120px;\n  padding: 16px;\n  background: #fde6c8;\n}', line: 3, row: ['inline-block', '✗', '✓', '✓'], say: '`inline-block` — в строку, как слово, но внутри честная коробка: width, padding и margin работают.', term: 'inline-block — строчно-блочный' },
    { css: 'a{display:block;padding:16px;background:#fde6c8}', code: HEAD + 'a {\n  display: block;\n  padding: 16px;\n  background: #fde6c8;\n}', line: 3, row: ['block', '✓', '✓', '✓'], say: '`block` — каждая ссылка с новой строки и во всю ширину. Так делают пункты мобильного меню.', term: 'block — блочный элемент' },
    { css: 'a{display:inline-block;padding:16px;background:#fde6c8}p{display:none}', code: HEAD + 'a {\n  display: inline-block;\n  padding: 16px;\n}\np {\n  display: none;\n}', line: [6, 7], row: ['inline-block', '✗', '✓', '✓'], gone: 'p', say: '`display: none` — элемента нет: ни видно, ни места не занимает. Страница сомкнулась.', term: 'display none — убрать из потока' },
    { css: 'a{display:inline-block;padding:16px;background:#fde6c8}p{visibility:hidden}', code: HEAD + 'a {\n  display: inline-block;\n  padding: 16px;\n}\np {\n  visibility: hidden;\n}', line: [6, 7], row: ['inline-block', '✗', '✓', '✓'], hidden: 'p', say: '`visibility: hidden` — невидимый, но место осталось: пустая дыра. Нужно редко.', term: 'visibility — видимость' },
  ];
  const FLEX_HTML = '<div class="promo"><b>Скидка 10%</b><span>на вторую пачку</span><a href="#">Подробнее</a></div>';
  const FLEX_BASE = '.promo{background:#fff4e0;padding:12px;border-radius:10px}.promo>*{background:#fde6c8;padding:6px 10px;border-radius:6px;margin:4px}a{color:#6b3e26}';
  const FLOW = ['Распаковать ZIP, открыть папку в <b>VS Code</b>', 'Все шаги — в <b>style.css</b>, display — в F12 → Computed', 'Шаг ТЗ → код → <b>Ctrl+S</b> → <b>F5</b> → сверить по «Проверьте:»'];

  window.LESSON = {
    track: 'html', n: 8, title: 'Display',
    materials: {
      joint: { title: 'Вместе: меню, бейджи, скрытие', files: ['style.css', 'index.html'] },
      solo: { title: 'Самостоятельно: теги статьи', files: ['style.css', 'index.html'] },
      homework: { title: 'Домашнее задание: меню и бейджи', files: ['style.css', 'index.html'] },
    },
    platform: {
      homework: `«Меню и бейджи»

Страница кондитерской. С помощью display превращаем ссылки в кнопки, список размеров — в ряд квадратиков, логотип-span — в блок, прячем служебный пункт меню и впервые пробуем display: flex.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, index.html — в браузере. HTML готов, все шаги — в style.css.
3. После каждого шага: Ctrl+S → F5 → сверьте по «Проверьте:». Значение display смотрите в F12 → Computed.

Что нужно сделать (6 шагов):
• логотип — блоком;
• меню из кнопок и скрытый пункт;
• бейдж скидки;
• размеры-квадратики в ряд;
• кнопка фиксированной ширины;
• подвал на flex.

В конце style.css письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'В строку или<br><span>с новой</span>',
      sub: 'Почему заголовок занимает всю ширину, а ссылка встаёт рядом со словами? Свойство display решает, как коробка ложится на страницу.',
      pills: ['block', 'inline', 'inline-block', 'none', 'visibility', 'flex'],
      caption: 'display',
      html: '<div class="fw-cover"><div class="fw-c-block">block — вся строка</div><div><span class="fw-c-inl">inline</span> <span class="fw-c-inl">inline</span> <span class="fw-c-ib">inline-block</span></div><div class="fw-c-flex"><span>flex</span><span>в</span><span>ряд</span></div></div>',
    },
    end: {
      h1: 'block — строка.<br><em>inline — слово.</em>',
      p: 'Блочные встают с новой строки и во всю ширину, строчные — в строку и игнорируют width и height. inline-block — в строку, но с честной коробкой. none убирает элемент вместе с местом. flex ставит детей в ряд.',
      tags: ['display: block', 'inline', 'inline-block', 'display: none', 'display: flex'],
      next: 'Flexbox: главная и поперечная оси, justify-content, align-items, перенос и gap. Шапка сайта за пять строк.',
    },

    page: {
      flexintro: {
        zoom: 1.6, sayRight: true,
        steps: [
          { lang: 'css', file: 'style.css', html: FLEX_HTML, css: FLEX_BASE + 'b,span{display:block}', code: '.promo b,\n.promo span {\n  display: block;\n}', sel: '.promo', label: 'Внутри промо — блоки: каждый с новой строки, столбиком.', term: 'normal flow — обычный поток' },
          { css: FLEX_BASE + 'b,span{display:block}.promo{display:flex}', code: '.promo {\n  display: flex;\n}', sel: '.promo', label: '`display: flex` у РОДИТЕЛЯ — и все его дети встают в ряд. Даже блочные.', term: 'flex container — флекс-контейнер' },
          { css: FLEX_BASE + 'b,span{display:block}.promo{display:flex;align-items:center;justify-content:space-between}', code: '.promo {\n  display: flex;\n  justify-content: space-between;\n  align-items: center;\n}', sel: '.promo', label: 'А дальше — расставить по краям и выровнять. Это урок 9.', term: 'flexbox — флексбокс' },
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

    guess: {
      main: {
        prompt: 'новая строка?', cols: 4,
        items: [['<div>', 'да — block', 'element'], ['<span>', 'нет — inline', 'string'], ['<a>', 'нет — inline', 'string'], ['<p>', 'да — block', 'element'],
          ['<li>', 'да — block', 'element'], ['<img>', 'нет — inline', 'string'], ['<h1>', 'да — block', 'element'], ['<strong>', 'нет — inline', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 2, notes: 'Урок отвечает на вопрос, который мучил с урока 7: почему у ссылки-кнопки не работает width. План: 5 — разминка, 35 — теория с демо, 35 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>урок 7</em>', lead: 'box-sizing: border-box уже стоит.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card {\n  width: 300px;\n  padding: 20px;\n  border: 2px solid #ddd;\n  margin: 16px;\n}', question: 'Какая ширина коробки?', choices: ['300px', '344px', '376px', '340px'], correct: 0,
        explain: 'С border-box width — вся коробка, margin не в счёт. Сегодня узнаем, у каких элементов width вообще работает.', notes: '' },
      { type: 'theory', tag: 'block и inline', section: 'Два вида', title: 'Блочные и <em>строчные</em>', lead: 'У каждого тега есть display по умолчанию.', minutes: 4, lang: 'html', file: 'index.html', codeTitle: 'HTML',
        code: '<!-- блочные: с новой строки, во всю ширину -->\n<h1> <p> <div> <ul> <li> <section> <header>\n\n<!-- строчные: в строку, как слова -->\n<a> <span> <strong> <em> <img>',
        items: [['block', 'Начинается с новой строки, занимает всю ширину. width, height, margin, padding — работают.', 'block — блочный'], ['inline', 'Стоит в строке, ширина — по тексту. width и height игнорирует, margin и padding сверху-снизу не раздвигают строку.', 'inline — строчный'], ['Можно поменять', 'Свойство `display` меняет поведение: span может стать блоком, li — строчным.', 'display — способ отображения']],
        notes: 'Тег выбираем по СМЫСЛУ (урок 4), а поведение меняем CSS. Не берите div вместо span «потому что нужен блок».' },
      { type: 'flow', tag: 'как ложатся', section: 'Два вида', title: 'Как ложатся <em>коробки</em>', lead: 'Одна разметка — меняем display у ссылок. Пунктир — границы коробок.', minutes: 7, steps: 7, notes: 'Перед каждым шагом спрашивайте: «что изменится на странице?». Шаг 3 — та самая проблема кнопки-ссылки из урока 7.' },
      { type: 'theory', tag: 'inline-block', section: 'inline-block', title: 'inline-block — <em>кнопки и бейджи</em>', lead: 'Стоит в строке, но внутри — честная коробка.', minutes: 4, lang: 'css', file: 'style.css',
        code: '.button {\n  display: inline-block;\n  padding: 12px 24px;\n  width: 200px;\n}\n\n.badge {\n  display: inline-block;\n  padding: 2px 8px;\n}',
        items: [['Где нужен', 'Кнопки из ссылок, бейджи, теги-«таблетки», пункты меню в строку.', 'inline-block — строчно-блочный'], ['Что работает', 'width, height, padding и margin со всех сторон — как у блока.', 'box — коробка'], ['Пробел между', 'Между inline-block в HTML есть пробел — он виден как небольшой зазор. Это нормально.', 'whitespace — пробел']],
        notes: 'Список в строку: li { display: inline-block } и у ul list-style: none; padding-left: 0. Завтра то же самое сделаем flex — проще.' },
      { type: 'cards', tag: 'пять значений', section: 'inline-block', title: 'Пять значений <em>display</em>', lead: 'Почти всё, что нужно в работе.', minutes: 3,
        cards: [['block', 'блок', 'div · p · h1', 'Новая строка, вся ширина.', 'по умолчанию у блочных', '#3f8a12'], ['inline', 'строчный', 'a · span', 'В строку, без width/height.', 'по умолчанию у строчных', '#1d7fb8'], ['inline-block', 'гибрид', 'кнопка · бейдж', 'В строку + коробка.', 'для кнопок', '#7b45d6'], ['none', 'нет', 'скрыть', 'Нет ни элемента, ни места.', 'прятать', '#c8364a'], ['flex', 'флекс', 'шапка · меню', 'Дети в ряд.', 'урок 9', '#c2531d']],
        notes: 'grid — ещё одно значение, урок 10.' },
      { type: 'theory', tag: 'none', section: 'Скрыть', title: 'none или <em>hidden</em>', lead: 'Два способа спрятать — с разным результатом.', minutes: 3, lang: 'css', file: 'style.css',
        code: '.card--sold-out {\n  display: none;        /* нет и места нет */\n}\n\n.hint {\n  visibility: hidden;   /* не видно, место есть */\n}',
        items: [['display: none', 'Элемент выпадает из страницы: соседи смыкаются. В HTML он остался — в F12 виден.', 'display none — скрыть'], ['visibility: hidden', 'Невидимый, но занимает место — на странице «дыра».', 'visibility — видимость'], ['Не для секретов', 'Скрытое CSS видно в коде страницы. Пароли и чужие данные так не прячут.', 'security — безопасность']],
        notes: 'Позже с JavaScript будем показывать и прятать элементы, переключая класс с display: none.' },
      { type: 'page', demo: 'flexintro', tag: 'первый flex', section: 'Flex', title: 'Первый <em>flex</em>', lead: 'display: flex у родителя ставит детей в ряд.', minutes: 3, notes: 'Только знакомство: «flex — у родителя, дети — в ряд». Оси и выравнивание — урок 9.' },
      { type: 'quiz', tag: 'проверка', section: 'Закрепление', title: 'Почему <em>не работает</em>?', lead: 'Хотели кнопку шириной 200px.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.button {\n  width: 200px;\n  padding: 12px;\n  background: #6b3e26;\n}\n/* <a class="button">Купить</a> */', question: 'Почему ширина не 200px?', choices: ['a — строчный: width не работает. Нужен display: inline-block', 'Нужен box-sizing', 'Нужен px у padding', 'background мешает ширине'], correct: 0,
        explain: 'У строчного элемента width и height игнорируются. inline-block (или block) — и ширина заработает.', notes: '' },
      { type: 'quiz', tag: 'что не так', section: 'Закрепление', title: 'Что <em>не так</em>?', lead: 'Распроданный товар спрятали, а на его месте — пустая дыра.', minutes: 2, lang: 'css', file: 'style.css',
        code: '.card--sold-out {\n  visibility: hidden;\n}', question: 'Как убрать дыру?', choices: ['display: none — элемент уйдёт вместе с местом', 'opacity: 0', 'width: 0', 'Удалить класс'], correct: 0,
        explain: '`visibility: hidden` оставляет место. `display: none` убирает элемент из потока — соседи сомкнутся.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'С новой <em>строки</em>?', lead: 'display по умолчанию у тега: block или inline?', minutes: 3, notes: 'img — строчный! Поэтому под картинкой бывает щель: она стоит на линии текста. Лечится display: block.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему коробка <em>ведёт себя не так</em>?', lead: 'Сначала группа объясняет причину. Потом открываем исправление.', minutes: 5, notes: 'Первый вопрос: «какой display у элемента?» — F12 → Computed → display.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>меню и бейджи</em>', lead: 'Кнопки меню, фильтры в строку, бейдж, картинка-блок, скрытие и первый flex.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md. Все шаги — в style.css.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>теги статьи</em>', lead: 'Теги-таблетки, скрытый черновик, кнопка из ссылки.', minutes: 15, notes: 'Подсказка: «элемент должен стоять в строке или с новой? нужна ли ему ширина?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи ломают вёрстку в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: меню и бейджи кондитерской. Напомните про тест урока в ml-quiz.' },
    ],

    bugs: [
      { title: 'Ширина не меняется', problem: 'Хотели кнопку-ссылку шириной 200px, а ширина по тексту.', ask: 'Почему width не работает у ссылки?', task: 'Кнопка-ссылка шириной 200px.', got: 'Ширина по тексту, width не работает.', file: 'style.css', bad: '.button {\n  width: 200px;\n}\n/* a — ширина по тексту */', good: '.button {\n  display: inline-block;\n  width: 200px;\n}', why: 'a — строчный, width ему не важен. inline-block — и ширина работает.' },
      { title: 'Кнопки наезжают', problem: 'Хотели пункты меню с отступами, ровно в строку, а фон кнопок налезает на строку выше.', ask: 'Почему отступ не раздвигает строки?', task: 'Пункты меню-кнопки с отступами, ровно в строку.', got: 'Фон кнопок налезает на строку выше.', file: 'style.css', bad: '.menu__link {\n  padding: 16px;\n}\n/* фон налезает на строку выше */', good: '.menu__link {\n  display: inline-block;\n  padding: 16px;\n}', why: 'У строчного padding сверху-снизу не раздвигает строку. inline-block — честная коробка.' },
      { title: 'Дыра вместо товара', problem: 'Проданный товар убрали, а на его месте осталась пустая дыра.', ask: 'Как убрать и товар, и место под ним?', task: 'Проданный товар убран, соседи сдвинулись.', got: 'Товар пропал, а на его месте пустая дыра.', file: 'style.css', bad: '.card--sold-out {\n  visibility: hidden;\n}', good: '.card--sold-out {\n  display: none;\n}', why: 'visibility оставляет место. display: none убирает и элемент, и место.' },
      { title: 'Щель под картинкой', problem: 'Хотели картинку вплотную к низу карточки, а под ней полоска 4px.', ask: 'Откуда взялась щель?', task: 'Картинка вплотную к низу карточки.', got: 'Под картинкой полоска 4px.', file: 'style.css', bad: '.card__image {\n  width: 200px;\n}\n/* снизу полоска 4px */', good: '.card__image {\n  display: block;\n  width: 200px;\n}', why: 'img строчный и стоит на линии текста — снизу место под «хвосты» букв. Блок — щели нет.' },
      { title: 'Точки у меню', problem: 'Фильтры встали в ряд, но точки и отступ слева остались.', ask: 'У какого элемента их надо убрать?', task: 'Фильтры в ряд, без точек и отступа слева.', got: 'В ряд встали, но точки и отступ слева остались.', file: 'style.css', bad: '.filters__item {\n  display: inline-block;\n}\n/* точки и отступ слева остались */', good: '.filters {\n  list-style: none;\n  padding-left: 0;\n}\n.filters__item {\n  display: inline-block;\n}', why: 'Маркеры и отступ — у самого списка ul. Убираем их у ul, а не у li.' },
      { title: 'Не встали в ряд', problem: 'Хотели текст и ссылку промо в один ряд, а всё равно столбиком.', ask: 'Кому нужно ставить display: flex?', task: 'Текст и ссылка промо — в один ряд.', got: 'Всё равно столбиком.', file: 'style.css', bad: '.promo__text,\n.promo__link {\n  display: flex;\n}\n/* всё равно столбиком */', good: '.promo {\n  display: flex;\n}', why: 'flex ставят РОДИТЕЛЮ — тогда его дети встают в ряд.' },
    ],

    practice: {
      joint: {
        title: 'Меню, бейджи, скрытие', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов, классы по БЭМ стоят. Все шаги — в <b>style.css</b>.',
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
        title: 'Теги статьи', files: 'index.html · style.css', flow: FLOW, tip: 'HTML готов. Все шаги — в style.css.',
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
      ['inline-block', 'гибрид', ['В строку, но коробка честная.', 'Кнопки, бейджи, меню в строку.', 'Между ними — маленький пробел.']],
      ['Скрыть', 'none · hidden', ['`display: none` — нет и места.', '`visibility: hidden` — место осталось.', 'Скрытое видно в коде — не для секретов.']],
      ['Список в строку', 'list', ['ul: `list-style: none; padding-left: 0`.', 'li: `display: inline-block`.', 'Или flex у ul — урок 9.']],
      ['flex', 'знакомство', ['`display: flex` у родителя.', 'Дети встают в ряд.', 'Оси и выравнивание — урок 9.']],
    ],
    exceptions: [
      'Тег выбираем по смыслу, поведение меняем через display.',
      'У inline (a, span) width и height не работают.',
      'padding сверху-снизу у inline наезжает на соседние строки.',
      'inline-block — в строку, но с работающей коробкой.',
      'img — строчный: под картинкой бывает щель → display: block.',
      'display: none убирает и элемент, и место; visibility — только видимость.',
      'Маркеры убирают у ul (list-style: none), а не у li.',
      'flex ставят родителю, а не детям.',
      'Скрытое через CSS видно в F12 — секреты так не прячут.',
      'Не берите div вместо span ради блока — поменяйте display.',
    ],
  };
})();
