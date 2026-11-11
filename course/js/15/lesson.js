/* JavaScript #15. DOM: изменение страницы */
(() => {
  const SHOP = '<h1>Витрина «Утро»</h1>\n<p>В корзине: <span id="count">0</span></p>\n<main class="catalog">\n  <article class="card" data-price="180">\n    <h2>Чай</h2>\n    <span class="price">180</span>\n    <button>Купить</button>\n  </article>\n  <article class="card" data-price="250">\n    <h2>Кофе</h2>\n    <span class="price">250</span>\n    <button>Купить</button>\n  </article>\n  <article class="card sale" data-price="220">\n    <h2>Какао</h2>\n    <span class="price">220</span>\n    <button>Купить</button>\n  </article>\n</main>';
  const CSS = 'h1{margin:0 0 4px;font-size:30px;letter-spacing:-.02em}p{margin:0 0 16px;color:#555}#count{display:inline-block;min-width:22px;padding:0 6px;border-radius:6px;background:#f1efe8;text-align:center;font-weight:700}'
    + '.catalog{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.card{position:relative;border:1px solid #e4e2da;border-radius:14px;padding:14px;background:#fffdf8;transition:all .3s}.card h2{margin:0 0 6px;font-size:20px}'
    + '.price{display:block;font-weight:800;font-size:18px;margin-bottom:10px}.card button{border:0;border-radius:9px;padding:7px 12px;background:#1d1f24;color:#fff;font:600 13px Inter,sans-serif}.card button:disabled{background:#c9c6bd;color:#666}'
    + '.sale{background:#fff4e6;border-color:#f3c99a}.sale h2::after{content:" −10%";color:#c2531d;font-size:14px}'
    + '.hit{box-shadow:0 0 0 3px #7b45d6}.hit::before{content:"ХИТ";position:absolute;top:-10px;right:10px;background:#7b45d6;color:#fff;font:700 11px/20px Inter;padding:0 8px;border-radius:10px}.sold{opacity:.45}';

  window.LESSON = {
    track: 'js', n: 15, title: 'DOM: изменение страницы',
    methods: ['setAttribute', 'getAttribute', 'disabled', 'hidden', 'src', 'alt', 'href', 'backgroundColor', 'fontSize', 'color'],
    materials: {
      joint: { title: 'Вместе: распродажа на витрине', files: ['script.js', 'index.html', 'style.css'] },
      solo: { title: 'Самостоятельно: профиль игрока', files: ['script.js', 'index.html', 'style.css'] },
      homework: { title: 'Домашнее задание: карточка товара оживает', files: ['script.js', 'index.html', 'style.css'] },
    },
    platform: {
      homework: `«Карточка товара оживает»

Страница товара уже свёрстана, но «мёртвая»: старые данные, нет скидки, кнопка не учитывает склад. С помощью JavaScript обновите карточку: текст, картинку, классы, атрибуты и цену из data-атрибутов.

Как делать:
1. Скачайте homework.zip и распакуйте.
2. Откройте папку в VS Code, а index.html — в браузере. Консоль: F12 → Console.
3. HTML и CSS не трогаем. Весь код — в script.js, под каждым шагом ТЗ.
4. После каждого шага: Ctrl+S → F5 → смотрите и на страницу, и в консоль.

Что нужно сделать (9 шагов):
• поменять текст через textContent;
• вставить разметку через innerHTML;
• добавить, убрать и переключить классы через classList;
• поменять картинку и ссылку (src, alt, href);
• прочитать цену из data-атрибутов (dataset) и посчитать скидку;
• выключить кнопку, если товара нет на складе.

В конце файла письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Страница<br><span>оживает</span>',
      sub: 'Меняем текст, классы, стили и атрибуты найденных элементов — и страница меняется сразу, без перезагрузки.',
      pills: ['textContent =', 'innerHTML', 'classList', 'add · remove · toggle', 'style', 'src · href · alt', 'dataset'],
      console: [['h1.textContent = "Вечер"', '"Вечер"', 'string'], ['card.classList.toggle("hit")', 'true', 'boolean'], ['card.dataset.price', '"180"', 'string'], ['btn.disabled = true', 'true', 'boolean']],
      input: 'document.querySelector("h1").textContent = "Новый заголовок";',
    },
    end: {
      h1: 'Нашли элемент —<br><em>можем менять всё.</em>',
      p: 'textContent меняет текст, classList — внешний вид через классы, атрибуты — картинки, ссылки и кнопки. data-атрибуты хранят данные прямо в HTML.',
      tags: ['el.textContent = "…"', 'el.classList.toggle("hit")', 'el.style.color', 'img.src = "…"', 'card.dataset.price', 'btn.disabled = true'],
      next: 'события — страница будет меняться не сразу, а по клику, вводу и наведению.',
    },

    dom: {
      change: {
        html: SHOP, css: CSS,
        code: 'const title = document.querySelector("h1");\ntitle.textContent = "Витрина «Вечер»";\n\nconst count = document.querySelector("#count");\ncount.textContent = 3;\n\nconst cocoa = document.querySelector(".card.sale");\ncocoa.classList.add("hit");\ncocoa.classList.remove("sale");\n\nconst btn = document.querySelector(".card button");\nbtn.textContent = "В корзине ✓";\nbtn.disabled = true;',
        steps: [
          { line: 1, sel: 'h1', logs: [], label: 'Сначала находим элемент — как на прошлом уроке.' },
          { line: 2, sel: 'h1', apply: 'document.querySelector("h1").textContent = "Витрина «Вечер»"', logs: [], label: '`textContent =` — записываем новый текст. Страница поменялась сразу, без перезагрузки.', term: 'textContent — текст элемента' },
          { line: 5, sel: '#count', apply: 'document.querySelector("#count").textContent = 3', logs: [], label: 'Можно записать и число — на странице оно станет текстом «3».' },
          { line: 7, sel: '.card.sale', logs: [], label: 'Нашли карточку «Какао».' },
          { line: 8, sel: '.card.hit', apply: 'document.querySelector(".card.sale").classList.add("hit")', logs: [], label: '`classList.add` — добавили класс `hit`. Внешний вид описан в CSS: рамка и значок «ХИТ».', term: 'classList — список классов' },
          { line: 9, sel: '.card.hit', apply: 'document.querySelector(".card.hit").classList.remove("sale")', logs: [], label: '`classList.remove` — убрали класс `sale`: скидка пропала, остальные классы на месте.' },
          { line: 11, sel: '.card button', logs: [], label: 'Первая кнопка «Купить».' },
          { line: 12, sel: '.card button', apply: 'document.querySelector(".card button").textContent = "В корзине ✓"', logs: [], label: 'Поменяли текст кнопки.' },
          { line: 13, sel: '.card button', apply: 'document.querySelector(".card button").disabled = true', logs: [], label: '`disabled = true` — кнопка выключена. Это свойство-атрибут, оно есть у кнопок и полей.', term: 'disabled — выключенный элемент' },
        ],
      },
      style: {
        html: SHOP, css: CSS,
        code: 'const title = document.querySelector("h1");\n\ntitle.style.color = "tomato";\ntitle.style.backgroundColor = "#fff4e6";\ntitle.style.fontSize = "40px";\n\nconsole.log(title.style.color);\n\n// лучше — класс, описанный в CSS\ndocument.querySelector(".card").classList.add("sold");',
        steps: [
          { line: 3, sel: 'h1', apply: 'document.querySelector("h1").style.color = "tomato"', logs: [], label: '`style.color` — как CSS-свойство `color`, только в JS.', term: 'inline style — стиль в атрибуте style' },
          { line: 4, sel: 'h1', apply: 'document.querySelector("h1").style.backgroundColor = "#fff4e6"', logs: [], label: 'CSS `background-color` в JS пишется слитно: `backgroundColor`. Дефис означал бы минус.', term: 'camelCase — верблюжий регистр' },
          { line: 5, sel: 'h1', apply: 'document.querySelector("h1").style.fontSize = "40px"', logs: [], label: 'Значение — строка с единицами: `"40px"`. Просто `40` не сработает.' },
          { line: 7, sel: 'h1', logs: [['tomato', 'string']], label: '`style` читает только то, что записали через JS или атрибут `style`.' },
          { line: 10, sel: '.card.sold', apply: 'document.querySelector(".card").classList.add("sold")', logs: [['tomato', 'string']], label: 'Правило команды: внешний вид — в CSS-классах, а JS только включает и выключает классы. Так проще поддерживать.', term: 'separation of concerns — разделение ответственности' },
        ],
      },
      data: {
        html: SHOP, css: CSS,
        code: 'const cards = document.querySelectorAll(".card");\n\ncards.forEach((card) => {\n  const price = Number(card.dataset.price);\n  const newPrice = price * 0.9;\n  card.querySelector(".price").textContent = newPrice;\n  card.classList.add("sale");\n});\n\nconsole.log(cards[0].dataset.price);',
        steps: [
          { line: 1, sel: '.card', all: true, logs: [], label: 'Все карточки. У каждой в HTML есть атрибут `data-price`.' },
          { line: 4, sel: '.card', all: true, logs: [], label: '`card.dataset.price` читает `data-price`. Как и всё в DOM — строка, поэтому `Number()`.', term: 'dataset — data-атрибуты' },
          { line: 6, sel: '.price', all: true, apply: 'document.querySelectorAll(".card").forEach(function(c){ c.querySelector(".price").textContent = Number(c.dataset.price) * 0.9; })', logs: [], label: '`card.querySelector` ищет ВНУТРИ карточки — у каждой своя цена. Скидка 10% на все.' },
          { line: 7, sel: '.card.sale', all: true, apply: 'document.querySelectorAll(".card").forEach(function(c){ c.classList.add("sale"); })', logs: [], label: 'Всем — класс `sale`. Если класс уже есть, `add` ничего не ломает.' },
          { line: 10, sel: '.card', logs: [['180', 'string']], label: 'Исходная цена осталась в `data-price` — текст поменяли, а данные целы.' },
        ],
      },
    },

    views: {
      // textContent или innerHTML: одна строка — два результата
      html(s, st, h) {
        const picks = s.picks, i = st.pick ?? 1, v = picks[i];
        return '<div class="hv-wrap"><div class="conv-picks"><span class="caps">строка =</span>' + picks.map((p, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.esc(p) + '</button>').join('') + '</div>'
          + '<div class="hv-grid"><div class="hv-col"><div class="hv-code">' + h.inlineCode('el.textContent = ' + JSON.stringify(v)) + '</div><div class="hv-box text">' + h.esc(v) + '</div><p>Теги показаны как обычный текст. Безопасно всегда.</p></div>'
          + '<div class="hv-col"><div class="hv-code">' + h.inlineCode('el.innerHTML = ' + JSON.stringify(v)) + '</div><div class="hv-box">' + v + '</div><p>Строка разобрана как HTML — теги работают. Только для своего, проверенного текста.</p></div></div></div>';
      },
      // Пульт классов
      classes(s, st, h) {
        const cls = st.cls || ['card'];
        const btn = (act, name) => '<button class="cl-btn" data-action="cl" data-value="' + act + ':' + name + '">' + h.hlJS('classList.' + act + '("' + name + '")') + '</button>';
        const last = st.last ? '<div class="cl-last">' + h.inlineCode(st.last[0]) + ' <b>→</b> ' + h.inlineCode(String(st.last[1])) + '</div>' : '<div class="cl-last empty">Нажмите кнопку слева</div>';
        return '<div class="cl-wrap"><div class="cl-buttons"><div class="caps">Методы classList</div>' + btn('add', 'sale') + btn('remove', 'sale') + btn('toggle', 'hit') + btn('toggle', 'sold') + btn('contains', 'hit') + '<button class="secondary" data-action="cl-reset">↺ Сначала</button></div>'
          + '<div class="cl-stage"><div class="cl-card ' + cls.join(' ') + '"><b>Какао</b><span>220 сом</span><i>Купить</i></div>'
          + '<div class="cl-name"><span class="caps">card.className</span>' + h.inlineCode('"' + cls.join(' ') + '"') + '</div>' + last + '</div></div>';
      },
    },
    actions: {
      cl: (st, v) => {
        const [act, name] = v.split(':');
        st.cls = st.cls || ['card'];
        let res;
        if (act === 'add') { if (!st.cls.includes(name)) st.cls.push(name); res = 'undefined'; }
        if (act === 'remove') { st.cls = st.cls.filter((c) => c !== name); res = 'undefined'; }
        if (act === 'toggle') { if (st.cls.includes(name)) { st.cls = st.cls.filter((c) => c !== name); res = false; } else { st.cls.push(name); res = true; } }
        if (act === 'contains') res = st.cls.includes(name);
        st.last = ['card.classList.' + act + '("' + name + '")', res];
      },
      'cl-reset': (st) => { st.cls = ['card']; st.last = null; },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['el.textContent = 5 + 5', 'текст «10»', 'string'], ['el.textContent = "<b>Hi</b>"', 'видно <b>Hi</b> с тегами', 'string'], ['el.innerHTML = "<b>Hi</b>"', 'жирное Hi', 'element'], ['toggle("hit") — класс был', 'false: класс убран', 'boolean'],
          ['el.style.fontSize = 20', 'ничего: нужно "20px"', 'error'], ['el.className = "new"', 'ВСЕ классы заменены', 'string'], ['card.dataset.price', '"180" — строка', 'string'], ['btn.disabled = true', 'кнопка выключена', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'Урок 15. На прошлом уроке нашли элементы — сегодня меняем их. Всё происходит при загрузке страницы; по клику — на следующем уроке (события). План: 5 — разминка, 40 — теория с демо, 25 — вместе, 15 — сами, 5 — шпаргалка.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>поиск</em>', lead: 'Прошлый урок: что вернёт поиск, если ничего нет?', minutes: 2,
        code: 'const a = document.querySelector(".nope");\nconst b = document.querySelectorAll(".nope");\nconsole.log(a, b.length);', question: 'Что выведется?', choices: ['null 0', 'null null', 'undefined 0', 'Ошибка'], correct: 0,
        explain: '`querySelector` без совпадений → `null`, `querySelectorAll` → пустой список с `length` 0.', notes: '' },
      { type: 'theory', tag: 'идея', section: 'Идея', title: 'Элемент — это <em>ссылка</em>', lead: 'В переменной не копия, а ссылка на объект на странице. Меняем свойство — меняется страница.', minutes: 3,
        code: 'const title = document.querySelector("h1");\n\n// читаем (урок 14)\nconsole.log(title.textContent);\n\n// записываем (сегодня)\ntitle.textContent = "Витрина «Вечер»";\n\n// страница поменялась сразу —\n// перезагрузка не нужна',
        items: [['Ссылка на элемент', 'Как в уроке 13: две «стрелки» на один объект. Меняем через переменную — меняется сам элемент.', 'reference — ссылка'], ['Чтение и запись', 'Слева от `=` — записываем, справа — читаем.', 'getter / setter — чтение / запись'], ['Без перезагрузки', 'Браузер сразу перерисовывает страницу. Так работают все современные сайты.', 'DOM manipulation — изменение DOM']],
        notes: 'Свяжите с уроком 13 (ссылки и копии): элемент в переменной — ссылка, как объект в памяти.' },
      { type: 'dom', demo: 'change', tag: 'по шагам', section: 'textContent и classList', title: 'Меняем <em>витрину</em>', lead: 'Слева код, справа — живая страница. Каждый шаг — изменение.', minutes: 5, notes: 'Перед каждым шагом спрашивайте: «что изменится на странице?». Особенно — шаг с remove("sale"): у карточки остались классы card и hit.' },
      { type: 'theory', tag: 'innerHTML', section: 'textContent и innerHTML', title: '<em>textContent</em> или <em>innerHTML</em>', lead: 'Оба меняют содержимое. Разница — что делать с тегами внутри строки.', minutes: 3,
        code: 'el.textContent = "<b>Чай</b>";\n// на странице: <b>Чай</b> — теги видны\n\nel.innerHTML = "<b>Чай</b>";\n// на странице: жирное Чай\n\n// ⚠ текст от пользователя — только textContent\nel.textContent = userInput;',
        items: [['textContent', 'Всё — просто текст. Безопасно для любых данных.', 'textContent — текст'], ['innerHTML', 'Строка разбирается как HTML: теги становятся элементами.', 'innerHTML — HTML внутри'], ['Безопасность', 'В innerHTML нельзя вставлять ввод пользователя: туда могут подсунуть вредный код.', 'XSS — межсайтовый скриптинг']],
        notes: 'XSS — главная уязвимость фронтенда. Правило простое: чужой текст — только через textContent.' },
      { type: 'html', tag: 'сравнение', section: 'textContent и innerHTML', title: 'Одна строка — <em>два результата</em>', lead: 'Выберите строку и сравните, что покажет страница.', minutes: 3, picks: ['Чай', '<b>Чай</b>', '<i>скидка</i> 10%', '<ul><li>Чай</li><li>Кофе</li></ul>', '5 < 10'],
        notes: 'Последний пример «5 < 10» — знак < в innerHTML может «съесть» текст в некоторых случаях. textContent показывает как есть.' },
      { type: 'quiz', tag: 'проверка', section: 'textContent и innerHTML', title: 'Что увидит <em>пользователь</em>?', lead: 'Вставили строку с тегами.', minutes: 1,
        code: 'const box = document.querySelector("#box");\nbox.textContent = "<b>Скидка</b>";', question: 'Что будет на странице?', choices: ['жирное «Скидка»', 'текст <b>Скидка</b> вместе с тегами', 'пусто', 'ошибка'], correct: 1,
        explain: '`textContent` ничего не разбирает — теги покажутся как текст. Жирным было бы через `innerHTML`.', notes: '' },
      { type: 'theory', tag: 'classList', section: 'Классы', title: '<em>classList</em> — пульт классов', lead: 'Внешний вид описан в CSS. JS только включает и выключает классы.', minutes: 3,
        code: 'card.classList.add("hit");        // добавить\ncard.classList.remove("sale");    // убрать\ncard.classList.toggle("sold");    // есть → убрать,\n                                  // нет → добавить\ncard.classList.contains("hit");   // true / false\n\ncard.className = "card";  // ⚠ заменит ВСЕ классы',
        items: [['add и remove', 'Добавить или убрать один класс. Остальные классы не трогаются.', 'classList — список классов'], ['toggle', 'Переключатель: был — убрать, не было — добавить. Вернёт `true`, если класс теперь есть.', 'toggle — переключить'], ['contains', 'Проверка: есть ли класс. Удобно в условиях `if`.', 'contains — содержит']],
        notes: 'toggle — основа всех «избранное», «тёмная тема», «открыть меню». Это будет на уроке про события.' },
      { type: 'classes', tag: 'пульт', section: 'Классы', title: 'Пульт <em>классов</em>', lead: 'Нажимайте методы — смотрите на карточку и её className.', minutes: 3, notes: 'Нажмите toggle("hit") два раза — покажите, что второй раз он вернул false. contains — ничего не меняет, только отвечает.' },
      { type: 'quiz', tag: 'проверка', section: 'Классы', title: 'Дважды <em>toggle</em>', lead: 'У карточки сначала нет класса hit.', minutes: 1,
        code: 'card.classList.toggle("hit");\ncard.classList.toggle("hit");\nconsole.log(card.classList.contains("hit"));', question: 'Что выведется?', choices: ['true', 'false', '"hit"', 'Ошибка'], correct: 1,
        explain: 'Первый `toggle` добавил класс, второй — убрал. `contains` → `false`.', notes: '' },
      { type: 'theory', tag: 'style', section: 'Стили', title: 'Свойство <em>style</em>', lead: 'Можно задать CSS прямо из JS. Но лучше — классом.', minutes: 2,
        code: 'title.style.color = "tomato";\ntitle.style.backgroundColor = "#fff4e6"; // не background-color\ntitle.style.fontSize = "40px";            // с единицами!\n\ntitle.style.fontSize = 40;   // ✗ ничего не будет\n\n// правило: стиль — в CSS-класс,\n// JS — classList.add("big")',
        items: [['camelCase', '`background-color` → `backgroundColor`, `font-size` → `fontSize`.', 'camelCase — верблюжий регистр'], ['Строка с единицами', 'Значение — как в CSS: `"40px"`, `"2rem"`, `"#fff"`.', 'CSS units — единицы'], ['Лучше классом', 'Стили в CSS легче менять и переиспользовать. `style` — для значений, которые считает JS.', 'inline style — встроенный стиль']],
        notes: 'Когда style оправдан: ширина полоски прогресса в процентах, позиция при перетаскивании — значения, которые вычисляются.' },
      { type: 'dom', demo: 'style', tag: 'по шагам', section: 'Стили', title: 'Стиль из <em>JavaScript</em>', lead: 'Меняем цвет, фон и размер заголовка.', minutes: 3, notes: 'Покажите, что fontSize = 40 без "px" не работает — в демо это ловушка на слайде теории.' },
      { type: 'theory', tag: 'атрибуты', section: 'Атрибуты', title: 'Картинки, ссылки, <em>data-</em>', lead: 'У многих атрибутов есть одноимённое свойство.', minutes: 3, lang: 'js',
        code: 'img.src = "img/tea.png";\nimg.alt = "Чашка чая";\nlink.href = "https://instagram.com/utro";\nbtn.disabled = true;\nblock.hidden = true;     // спрятать\n\n// <article data-price="180" data-old-price="200">\ncard.dataset.price       // "180"\ncard.dataset.oldPrice    // "200" — camelCase',
        items: [['Свойства-атрибуты', '`src`, `alt`, `href`, `disabled`, `hidden` — меняем напрямую.', 'attribute — атрибут'], ['data-атрибуты', 'Свои данные в HTML: `data-price="180"`. Читаем через `dataset`.', 'dataset — data-атрибуты'], ['Имя через дефис', '`data-old-price` → `dataset.oldPrice`. Значение — всегда строка.', 'camelCase — верблюжий регистр']],
        notes: 'getAttribute / setAttribute тоже есть — для редких атрибутов. Для основных удобнее свойства.' },
      { type: 'dom', demo: 'data', tag: 'по шагам', section: 'Атрибуты', title: 'Скидка из <em>data-price</em>', lead: 'Цены лежат в атрибутах — пересчитываем все карточки сразу.', minutes: 4, notes: 'Свяжите с уроками 11–12: forEach по списку. card.querySelector — поиск внутри элемента, а не во всём документе.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке, чтобы проверить.', minutes: 4, notes: 'Самые важные: style без px, className заменяет всё, dataset — строка.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не меняется</em>?', lead: 'Сначала группа объясняет причину. Потом откройте исправление.', minutes: 4, notes: 'Требуйте называть причину словами.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>распродажа</em>', lead: 'Страница готова. По ТЗ меняем витрину и проверяем результат на странице и в консоли.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md. После каждого шага смотрим И на страницу, И в консоль.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>профиль игрока</em>', lead: 'Те же приёмы на другой странице.', minutes: 15, notes: 'Спрашивайте: «текст или классом?», «где лежит число?».' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: карточка товара оживает. Страница готова, ТЗ в script.js.' },
    ],

    bugs: [
      { title: 'Размер не изменился', problem: 'Хотели заголовок размером 40px, а размер не изменился.', ask: 'Как CSS-значение пишется в JS?', task: 'Заголовок 40px.', got: 'Размер прежний.', bad: 'title.style.fontSize = 40;\n// размер не изменился', good: 'title.style.fontSize = "40px";', why: 'Значения CSS пишутся как в CSS — строкой с единицами.' },
      { title: 'Код не запускается', problem: 'Хотели красный фон заголовка, а код не запустился: SyntaxError.', ask: 'Как в JS пишутся CSS-свойства с дефисом?', task: 'Красный фон заголовка.', got: 'SyntaxError.', bad: 'title.style.background-color = "red";\n// SyntaxError', good: 'title.style.backgroundColor = "red";', why: 'Дефис в JS — это минус. Свойства CSS в JS — camelCase.' },
      { title: 'Пропали классы', problem: 'Хотели добавить карточке класс hit, а классы card и sale пропали.', ask: 'Что сделал className =?', task: 'Добавить карточке класс hit.', got: 'Классы card и sale пропали.', bad: 'card.className = "hit";\n// было "card sale" → стало "hit"', good: 'card.classList.add("hit");\n// "card sale hit"', why: '`className =` заменяет ВСЕ классы. Для одного класса — `classList`.' },
      { title: 'Цены не поменялись', problem: 'Хотели поставить 0 во всех ценах, а ничего не изменилось.', ask: 'У кого есть textContent — у списка или у элемента?', task: 'Все цены — 0.', got: 'Ничего не изменилось.', bad: 'const prices = document.querySelectorAll(".price");\nprices.textContent = "0";\n// ничего не поменялось', good: 'const prices = document.querySelectorAll(".price");\nprices.forEach((p) => {\n  p.textContent = "0";\n});', why: 'У NodeList нет `textContent`. Меняем каждый элемент через `forEach`.' },
      { title: 'Старая цена — undefined', problem: 'Хотели прочитать старую цену из data-old-price, а получили undefined.', ask: 'Как dataset называет ключ с дефисом?', task: 'Прочитать старую цену из data-атрибута.', got: 'undefined.', bad: '// <div data-old-price="200">\ncard.dataset["old-price"];\n// undefined', good: 'card.dataset.oldPrice;\n// "200"', why: '`data-old-price` в `dataset` превращается в camelCase: `oldPrice`.' },
      { title: 'Опасный комментарий', problem: 'Комментарий пользователя показывается, но пользователь может вставить на страницу свой код.', ask: 'Чем безопасно выводить текст пользователя?', task: 'Показать комментарий пользователя.', got: 'Пользователь может вставить свой код на страницу.', bad: 'comment.innerHTML = userText;\n// пользователь может вставить код', good: 'comment.textContent = userText;', why: 'Текст от пользователя — только `textContent`. innerHTML разбирает теги — это дыра в безопасности (XSS).' },
    ],

    practice: {
      joint: {
        title: 'Распродажа на витрине', files: 'index.html · style.css · script.js', tip: 'Страница уже свёрстана — HTML и CSS не трогаем. В <b>script.js</b> только ТЗ. После шага смотрим и на страницу, и в консоль.',
        tasks: [
          ['Заголовок', 'title.textContent = …', 'НОВОЕ: запись текста'],
          ['Корзина', 'count.textContent = 2', 'НОВОЕ'],
          ['Хит продаж', 'classList.add("hit")', 'НОВОЕ: classList'],
          ['Снять скидку', 'classList.remove("sale")', 'НОВОЕ'],
          ['Переключатель', 'classList.toggle("sold")', 'НОВОЕ: toggle'],
          ['Кнопка', 'btn.disabled = true', 'НОВОЕ: атрибуты'],
          ['Скидка всем', 'dataset.price * 0.8', 'урок 3 + forEach'],
          ['Баннер', 'innerHTML = "<b>…</b>"', 'НОВОЕ: innerHTML'],
        ],
      },
      solo: {
        title: 'Профиль игрока', files: 'index.html · style.css · script.js', tip: 'Страница уже свёрстана — HTML и CSS не трогаем. В <b>script.js</b> только ТЗ.',
        tasks: [
          ['Ник', 'textContent', 'запись'],
          ['Уровень', 'dataset.level + 1', 'dataset'],
          ['Статус онлайн', 'classList.add', 'класс'],
          ['Аватар', 'img.src, img.alt', 'атрибуты'],
          ['Ссылка', 'link.href', 'атрибут'],
          ['Значки', 'forEach + toggle', 'все сразу'],
          ['Цвет ника', 'style.color', 'style'],
          ['Бан-кнопка', 'disabled', 'кнопка'],
        ],
      },
    },

    glossary: [
      ['Изменение DOM', 'DOM manipulation', '«манипуляция с домом»', 'el.textContent = "…"'],
      ['Текст элемента', 'textContent', '«текст контент»', 'h1.textContent'],
      ['HTML внутри', 'innerHTML', '«иннер эйчтиэмэль»', 'box.innerHTML'],
      ['Список классов', 'classList', '«класс лист»', 'card.classList'],
      ['Добавить · убрать', 'add · remove', '«эдд», «ремув»', 'classList.add("hit")'],
      ['Переключить', 'toggle', '«тогл»', 'classList.toggle("sold")'],
      ['Встроенный стиль', 'inline style', '«инлайн-стиль»', 'el.style.color'],
      ['Верблюжий регистр', 'camelCase', '«кэмел кейс»', 'backgroundColor'],
      ['Атрибут', 'attribute', '«атрибут»', 'img.src'],
      ['Data-атрибуты', 'dataset', '«датасет»', 'card.dataset.price'],
      ['Выключенный', 'disabled', '«дизейблд»', 'btn.disabled = true'],
      ['Скрытый', 'hidden', '«хидден»', 'box.hidden = true'],
      ['Межсайтовый скриптинг', 'XSS', '«икс-эс-эс»', 'innerHTML = userText'],
      ['Разделение ответственности', 'separation of concerns', '«каждому своё»', 'CSS + classList'],
    ],

    summary: [
      ['Текст', 'textContent', ['`el.textContent = "…"` — заменить текст.', 'Теги в строке показываются как текст.', 'Для любого ввода пользователя.']],
      ['HTML', 'innerHTML', ['`el.innerHTML = "<b>…</b>"` — вставить разметку.', 'Строка разбирается как HTML.', 'Только свой текст — иначе XSS.']],
      ['Классы', 'classList', ['`add` / `remove` — добавить / убрать.', '`toggle` — переключить, `contains` — проверить.', '`className =` заменяет ВСЕ классы.']],
      ['Стили', 'style', ['`el.style.color = "tomato"`.', 'camelCase: `backgroundColor`, `fontSize`.', 'Значение — строка с единицами: `"40px"`.']],
      ['Атрибуты', 'attributes', ['`img.src`, `img.alt`, `link.href`.', '`btn.disabled = true`, `box.hidden = true`.', 'Редкие — `setAttribute(имя, значение)`.']],
      ['Данные в HTML', 'dataset', ['`data-price="180"` → `card.dataset.price`.', '`data-old-price` → `dataset.oldPrice`.', 'Значение — строка → `Number()`.']],
    ],
    exceptions: [
      '`style.fontSize = 40` не работает — нужно `"40px"`.',
      '`style.background-color` — синтаксическая ошибка. Пишем `backgroundColor`.',
      '`className = "hit"` стирает все остальные классы.',
      '`classList.toggle` возвращает `true`, если класс ПОЯВИЛСЯ, и `false`, если исчез.',
      '`style.color` читает только встроенный стиль, а не цвет из CSS-файла.',
      'У NodeList нет `textContent` и `classList` — меняем каждый через `forEach`.',
      '`dataset` всегда отдаёт строку: `"180" + 20` → `"18020"`.',
      '`card.querySelector(".price")` ищет только внутри карточки.',
      'Текст от пользователя — только через `textContent`, не `innerHTML`.',
      'Изменения в DOM не сохраняются в файле — после F5 страница снова исходная.',
    ],
  };
})();
