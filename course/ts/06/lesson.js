/* TypeScript #6. TypeScript в браузере: DOM и fetch
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка, у каждой темы вопрос до объяснения и действие после. «Живой каталог» (свой вид play)
   оставлен финалом. Задания практики и домашнее задание прежние.
   23.12 (Кирилл: «Курс по typescript допустим вообще непонятный»): темы на коде из практики. Помощник $ из шага 1, поиск
   и список из шага 7 практики, loadProducts из шага 2, Product описан на слайде. У каждой темы «раньше в JS → теперь» и 3 минуты.
   Тема 5 показывает команды и настоящий вывод npm run check. «Без кода»: надпись на коробке и что внутри. Каталог необязательный.
   01.01: вместо «Печатаем код» проект урока «Ваше созвездие», домашнее теперь «Прокат велосипедов», 7 шагов и бонус (docs/PRACTICE.md). */
(() => {
  const CSS = 'h1{margin:0 0 8px;font-size:22px}form{display:flex;gap:6px;margin-bottom:8px}input{flex:1;padding:6px 10px;border:1px solid #d9d7cf;border-radius:9px;font:14px Inter}button{border:0;border-radius:9px;padding:6px 12px;background:#3178c6;color:#fff;font:700 13px Inter;cursor:pointer}'
    + '.wrap{display:grid;grid-template-columns:1.4fr 1fr;gap:10px}#catalog{display:grid;grid-template-columns:1fr 1fr;gap:8px}.card{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fffdf8}.card b{display:block;font:700 15px Inter}.card span{font:800 13px Inter;color:#555}.card button{margin-top:6px}'
    + '.cart{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fff}.cart h2{margin:0 0 6px;font-size:16px}ul{list-style:none;padding:0;margin:0}li{font:600 13px Inter;padding:3px 0}#total{font:800 15px Inter;margin-top:6px}';
  window.LESSON = {
    track: 'ts', n: 6, title: 'TypeScript в браузере: DOM и fetch', standard: 2,
    methods: ['querySelector', 'HTMLInputElement', 'SubmitEvent', 'MouseEvent', 'Promise'],
    materials: {
      joint: { title: 'Практика: каталог на TypeScript', files: ['src/main.ts', 'src/types.ts', 'index.html', 'public/products.json', 'package.json'] },
      solo: { title: 'Дополнительно: форма заявки', files: ['src/main.ts', 'index.html', 'package.json'] },
      homework: { title: 'Домашнее задание: прокат велосипедов', files: ['src/main.ts', 'src/types.ts', 'src/api.ts', 'index.html', 'public/bikes.json', 'package.json'] },
    },
    platform: {
      homework: `«Прокат велосипедов»

Соберите страницу проката: человек выбирает велосипед, берёт его и узнаёт цену поездки. Список приходит с сервера, и часть записей в нём битая: функция-страж пропускает на страницу только настоящие велосипеды.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev, потом откройте адрес из терминала (обычно http://localhost:5173). Консоль: F12 → Console.
4. Задание в src/main.ts, в комментариях. Код пишите под каждым шагом, типы в types.ts, загрузку в api.ts.
   «Что:» говорит, какой нужен результат, а чем его сделать, выбираете вы;
   «Действия:» что нажать на странице;
   «Проверка:» что должно появиться в консоли.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• описать тип велосипеда и найти элемент страницы с точным типом;
• написать функцию-страж для данных с сервера;
• загрузить список и отбросить битые записи;
• показать карточки с кнопкой «Взять»;
• взять и вернуть велосипед;
• показать только нужный вид;
• посчитать цену поездки: от 3 часов скидка 10%.

После шага 7 письменно ответьте на 3 вопроса. В конце файла бонус по желанию: добавить свой велосипед через форму.
Если что-то забыли, откройте презентацию урока или шпаргалку SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Получить элемент страницы с точным типом', 'dom', '`querySelector<HTMLInputElement>` даёт тип, а `null` надо проверить'],
        ['Описать тип события в обработчике', 'events', 'Отправка формы `SubmitEvent`, клик `MouseEvent`, `e.target` без `value`'],
        ['Загрузить данные с сервера с типом', 'fetch', 'Тип ответа пишем сами: `Promise<Product[]>`, сервер он не проверяет'],
        ['Проверить данные с сервера функцией-стражем', 'guard', '`value is Product`: после true TypeScript считает value товаром'],
        ['Запустить проект на Vite', 'vite', '`npm run dev` запускает проект, `npm run check` проверяет типы'],
      ],
    },
    end: {
      next: 'React #1: Vite, JSX и компоненты. Сразу на TypeScript.',
    },

    // «Без кода» (шаблон движка scene): надпись на коробке это тип, что внутри это данные. Надпись ничего не проверяет:
    // открыли и посмотрели. Книги ставим на полку, кирпич не принимаем. Так функция-страж пропускает целые товары и отбрасывает битые
    scene: {
      main: {
        steps: [
          { art: 'box', label: 'Надпись на коробке', tag: 'КНИГИ', sealed: true, alone: true, say: 'Курьер принёс коробку с надписью «Книги». Надпись обещает, что внутри, но сама ничего не проверяет.' },
          { art: 'box', label: 'Открыли: книги', tag: 'КНИГИ', inside: 'tallbooks', verdict: 'ok', say: 'Открыли и посмотрели: внутри книги, как обещано. Теперь их можно ставить на полку.' },
          { art: 'box', label: 'Открыли: кирпич', tag: 'КНИГИ', inside: 'brick', verdict: 'no', say: 'Надпись та же, а внутри кирпич. Такую коробку не принимаем: на полку попадает только проверенное.' },
        ],
        sum: 'Тип как надпись: данные из сети сначала проверяют, потом показывают.',
        term: 'type guard — функция-проверка данных',
      },
    },

    play: {
      catalog: {
        html: '<h1>Магазин на TypeScript</h1>\n<form id="search"><input id="query" placeholder="Поиск"><button>Найти</button></form>\n<div class="wrap"><div id="catalog"></div><div class="cart"><h2>Корзина</h2><ul id="cart"></ul><div id="total">Итого: 0 сом</div></div></div>',
        css: CSS,
        code: 'const catalog = $<HTMLDivElement>("#catalog");\nconst query = $<HTMLInputElement>("#query");\nlet cart: Product[] = [];\n\nsearch.addEventListener("submit", (e: SubmitEvent) => {\n  e.preventDefault();\n  const q = query.value.toLowerCase();\n  const found = products.filter((p) =>\n    p.title.toLowerCase().includes(q));\n  render(found);\n  console.log("Найдено:", found.length);\n});\n\nconst addToCart = (p: Product): void => {\n  cart = [...cart, p];\n  renderCart();\n  console.log("+", p.title);\n};',
        realCode: 'var products=[{id:1,title:"Uno",price:450},{id:2,title:"Шахматы",price:1800},{id:3,title:"Дюна",price:900},{id:4,title:"Блокнот",price:250}];var cart=[];var catalog=document.querySelector("#catalog"),query=document.querySelector("#query"),list=document.querySelector("#cart"),total=document.querySelector("#total");'
          + 'function makeCard(p){var c=document.createElement("div");c.className="card";c.innerHTML="<b>"+p.title+"</b><span>"+p.price+" сом</span><br>";var b=document.createElement("button");b.textContent="В корзину";b.onclick=function(){addToCart(p)};c.append(b);return c}'
          + 'function render(l){catalog.innerHTML="";l.forEach(function(p){catalog.append(makeCard(p))})}function renderCart(){list.innerHTML="";var s=0;cart.forEach(function(p){var li=document.createElement("li");li.textContent=p.title+" — "+p.price;list.append(li);s+=p.price});total.textContent="Итого: "+s+" сом"}'
          + 'function addToCart(p){cart=cart.concat([p]);renderCart();console.log("+",p.title)}document.querySelector("#search").addEventListener("submit",function(e){e.preventDefault();var q=query.value.toLowerCase();var f=products.filter(function(p){return p.title.toLowerCase().indexOf(q)>=0});render(f);console.log("Найдено:",f.length)});render(products);',
        flash: { 'Найдено': [5, 12], '+': [14, 18] }, hint: 'Ищите товары и добавляйте в корзину', zoom: 1.05,
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      dom: {
        prompt: 'какой тип вернёт?', cols: 2,
        items: [
          ['document.querySelector("#price")', 'Element | null', 'undefined', 'Какой тип?', 'По id TypeScript не знает, что за тег: только общий Element.'],
          ['document.querySelector("input")', 'HTMLInputElement | null', 'array', 'Какой тип?', 'По имени тега TypeScript знает точный тип.'],
          ['document.querySelector<HTMLInputElement>("#q")', 'HTMLInputElement | null', 'array', 'Какой тип?', 'Тип в угловых скобках подсказали сами.'],
          ['input.value', 'string', 'string', 'Какой тип?', 'value у поля всегда строка, даже у числового.'],
        ],
      },
      fetch: {
        prompt: 'какой тип?', cols: 2,
        items: [
          ['await res.json()', 'any ⚠', 'undefined', 'Какой тип?', 'TypeScript не видит сервер: результат `any`, что угодно.'],
          ['const list: Product[] =\n  await res.json();', 'ошибки нет', 'string', 'Будет ошибка?', '`any` кладётся в любой тип: TypeScript верит на слово.'],
          ['async function count() {\n  return 4;\n}\ncount();', 'Promise<number>', 'array', 'Какой тип?', 'async-функция всегда отдаёт обещание: число будет потом.'],
          ['res.ok', 'boolean', 'boolean', 'Какой тип?', 'true, если сервер ответил кодом 200–299.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: TypeScript в браузере. Элементы страницы, события, загрузка данных с сервера и проверка этих данных. В конце переносим каталог из курса JS на TypeScript.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.', type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Финал TypeScript: всё, что делали в JS #14–24, теперь с типами. Дальше React, сразу на TypeScript.' },
      { self: 'Разминка по уроку JS #14: элемента #buy на странице нет, querySelector вернул null. У null нет addEventListener, и программа падает.\n\nСегодня TypeScript предупредит об этом заранее.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>querySelector</em>', lead: 'Урок JS #14: элемента нет на странице.', minutes: 2,
        code: 'const btn = document.querySelector("#buy");\n// на странице нет элемента #buy\nbtn.addEventListener("click", buy);', question: 'Что случится?', choices: ['Ничего', 'TypeError: Cannot read properties of null', 'Кнопка создастся сама', 'undefined'], correct: 1,
        explain: 'querySelector вернул null, а у null нет addEventListener. Сегодня TypeScript скажет об этом до запуска.', notes: 'Голосование. Это частая ошибка в практиках JS.' },
      { self: 'Разминка по уроку JS #23: `res.json()` разбирает JSON из ответа сервера.\n\nJavaScript не знает, какие там поля. Сегодня скажем TypeScript, какой тип ожидаем, и научимся проверять данные.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>fetch</em>', lead: 'Урок JS #23: данные с сервера.', minutes: 2,
        code: 'const res = await fetch("/products.json");\nconst data = await res.json();', question: 'Что лежит в data?', choices: ['Данные из файла, разобранные из JSON', 'Строка с JSON', 'Объект Response', 'Ошибка'], correct: 0,
        explain: 'res.json() разбирает текст в объект или массив. Но JS не знает, какие там поля. Сегодня скажем TypeScript, какой тип ожидаем.', notes: 'Голосование.' },

      // ── без кода
      { self: 'Данные с сервера похожи на посылку. Надпись на коробке это тип в коде: она обещает, что внутри, но ничего не проверяет.\n\nЧто внутри на самом деле, видно, только когда откроешь. Книги ставим на полку, кирпич не принимаем. С данными из сети так же: сначала проверяют, потом показывают на странице.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Данные из fetch сначала <em>проверяют</em>', lead: 'TypeScript видит надпись, а не то, что пришло из сети.', minutes: 2,
        notes: 'Без кода. На первом шаге спросите: «вы примете коробку не глядя?» На третьем: «что делать с кирпичом?» Вернуть курьеру, на полку не ставить. Скажите: надпись это тип `Product[]`, открыть и посмотреть это функция-страж, тема 4.' },

      // ── тема 1: типы DOM
      { self: 'Это новая запись, её ещё не объясняли. Какой тип вернёт каждый вызов? Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'dom', tag: 'как думаете', section: 'DOM', title: 'Какой тип <em>вернёт</em>?', lead: 'querySelector по тегу, по id и с подсказкой типа.', minutes: 2,
        notes: 'Главное: по id TypeScript не знает, что за тег. Спросите: «откуда TypeScript знать, что #price это поле? Он видит только main.ts, а не index.html».' },
      { self: 'Раньше в JavaScript писали `document.querySelector("#query").value`. Если элемента не было, страница падала уже в браузере.\n\nTypeScript не видит index.html. По id он не знает, какой это тег, и даёт общий тип `Element`, у которого нет `value`. Точный тип подсказывают в угловых скобках: `querySelector<HTMLInputElement>("#query")`. Элемента может не быть, поэтому в типе всегда `| null`, и до проверки `value` читать нельзя.\n\nВ практике пишем помощника `$`: он ищет элемент, а если его нет, останавливает программу с понятной ошибкой «Нет элемента #catalog». После него тип уже без `null`. `T` это дженерик из TS #4: тип подставляют при вызове, `$<HTMLDivElement>`. Запись `T extends Element` разрешает подставить только элемент страницы.', id: 'dom', focus: [[1, 2], [4, 7], [9, 14]], type: 'theory', tag: 'тема 1 из 5', section: 'DOM', title: 'Элементы <em>с типами</em>', lead: 'TypeScript не видит HTML.', minutes: 3,
        file: 'main.ts', code: "// по id TypeScript не знает, какой это тег\nconst el = document.querySelector(\"#query\");   // Element | null\n\n// тип подсказываем в угловых скобках\nconst query = document.querySelector<HTMLInputElement>(\"#query\");\nquery.value;               // ✗ query может быть null\nif (query) query.value;    // ✓ string\n\nfunction $<T extends Element>(selector: string): T {\n  const el = document.querySelector<T>(selector);\n  if (!el) throw new Error(\"Нет элемента \" + selector);\n  return el;               // T, уже без null\n}\nconst catalog = $<HTMLDivElement>(\"#catalog\");",
        items: [['По id', 'Тег неизвестен: тип `Element`, без `value`.', 'Element — любой элемент'], ['В угловых скобках', 'Подсказали: у поля есть `value`.', 'HTMLInputElement — поле ввода'], ['Проверка на null', '`if (!el) throw`: дальше элемент есть.', 'null — ничего']],
        notes: 'Покажите вживую в VS Code: наведите мышь на el и на query, прочитайте тип вслух. Сотрите `if (query)` и покажите красное. Про $: это шаг 1 практики, T extends Element из TS #4. Спросите: «что увидим в консоли, если в HTML нет #catalog?»' },
      { self: 'Проверьте себя: в index.html нет поля с id="email". Что будет, когда программа дойдёт до этой строки?', type: 'quiz', vote: true, tag: 'проверка', section: 'DOM', title: 'Элемента <em>нет</em> на странице', lead: 'Помощник $ из прошлого слайда.', minutes: 2,
        code: 'const email = $<HTMLInputElement>("#email");\n// в index.html нет элемента с id="email"', question: 'Что произойдёт при запуске?', choices: ['Ошибка «Нет элемента #email» в консоли', 'В email окажется null', 'На странице появится пустое поле', 'TypeScript подчеркнёт строку заранее'], correct: 0,
        explain: 'TypeScript не видит index.html, поэтому заранее не подчеркнёт. $ проверяет при запуске и сразу называет, какого элемента нет.', notes: 'Голосование. Кто выбрал «подчеркнёт заранее»: TypeScript проверяет только .ts-файлы, HTML он не читает.' },

      // ── тема 2: события
      { self: 'Проверьте себя до объяснения: в обработчике выбора в списке берём `e.target.value`. Что скажет TypeScript?', type: 'quiz', vote: true, tag: 'как думаете', section: 'События', title: 'Знает ли TS, <em>что выбрали</em>?', lead: 'e.target в обработчике списка.', minutes: 2,
        code: 'const filter = $<HTMLSelectElement>("#filter");\n\nfilter.addEventListener("change", (e) => {\n  console.log(e.target.value);\n});', question: 'Что скажет TypeScript?', choices: ['Ошибка: он не знает, что e.target это список', 'Всё хорошо, выведет выбранное', 'value будет undefined', 'Ошибка только при запуске'], correct: 0,
        explain: 'Тип e.target это EventTarget | null: событие могло прийти от любого элемента, и у EventTarget нет value.', notes: 'Голосование до объяснения. Многие выберут «всё хорошо»: в JS так и писали.' },
      { self: 'Раньше в JavaScript обработчик получал событие `e`, и что в нём, никто не проверял. В TypeScript у события есть тип: отправка формы `SubmitEvent`, клик `MouseEvent`, выбор в списке `Event`. Для известного события TypeScript выводит тип сам. Подпись `(e: SubmitEvent)` показывает тип прямо в коде, наводить мышь не нужно.\n\n`e.target` имеет тип `EventTarget | null`: событие могло прийти от любого элемента, и `value` у него нет. Поэтому в обработчике берут уже найденный элемент: `filter.value`, его тип известен.', id: 'events', focus: [[5, 8], [10, 11], [12, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'События', title: 'Типы <em>событий</em>', lead: 'Форма поиска и список из практики.', minutes: 3,
        file: 'main.ts', code: "const form = $<HTMLFormElement>(\"#search\");\nconst query = $<HTMLInputElement>(\"#query\");\nconst filter = $<HTMLSelectElement>(\"#filter\");\n\nform.addEventListener(\"submit\", (e: SubmitEvent) => {\n  e.preventDefault();               // страница не перезагрузится\n  console.log(\"Ищем:\", query.value);\n});\n\nfilter.addEventListener(\"change\", (e: Event) => {\n  console.log(e.target.value);   // ✗ e.target: EventTarget | null\n  console.log(filter.value);     // ✓ найденный элемент\n});",
        items: [['Тип события', 'Отправка формы `SubmitEvent`, клик `MouseEvent`.', 'event type — тип события'], ['e.target', 'Тип `EventTarget | null`, у него нет `value`.', 'EventTarget — источник события'], ['Найденный элемент', 'Видим `filter` снаружи: тип известен.', 'closure — замыкание']],
        notes: 'Связь с JS #16–17: те же события, теперь с типами. Покажите в VS Code: наведите на e без подписи, TypeScript сам пишет SubmitEvent. Спросите: «зачем preventDefault?» Без него форма перезагрузит страницу.' },
      { self: 'Попробуйте сами: подпишите тип события у клика по кнопке «В корзину» и у отправки формы.', type: 'try', tag: 'пропуски', section: 'События', title: 'Подпишите <em>событие</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// клик по «В корзину» и поиск без перезагрузки']], file: 'main.ts', task: 'Какой тип у события click и у события submit?',
        how: 'addButton.addEventListener("click", (e: ___) => {\n  console.log("Клик в точке", e.clientX, e.clientY);\n});\n\nform.addEventListener("submit", (e: ___) => {\n  e.preventDefault();\n});',
        answer: 'addButton.addEventListener("click", (e: MouseEvent) => {\n  console.log("Клик в точке", e.clientX, e.clientY);\n});\n\nform.addEventListener("submit", (e: SubmitEvent) => {\n  e.preventDefault();\n});',
        lines: [['MouseEvent', 'клик мышью: в нём есть координаты clientX и clientY.'], ['SubmitEvent', 'отправка формы.']],
        notes: 'Доп. вопрос: «а у выбора в списке?» Event. «Что будет, если написать e: SubmitEvent у клика?» TypeScript подчеркнёт: типы не совпадают.' },

      // ── тема 3: fetch
      { self: 'Новая запись: загрузка с сервера в TypeScript. Какой тип или будет ли ошибка у каждой карточки? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'fetch', tag: 'как думаете', section: 'fetch', title: 'Какой <em>тип</em>?', lead: 'res.json(), async-функция и res.ok.', minutes: 2,
        notes: 'Первые две карточки главные: res.json() даёт any, и any молча кладётся в Product[].' },
      { self: 'Раньше в JavaScript (урок JS #23) писали `const data = await res.json()`, и что лежит в `data`, знал только сервер.\n\n`res.json()` возвращает `any`: TypeScript не видит, что пришлёт сервер. Поэтому тип ответа пишем сами, в подписи функции: `Promise<Product[]>`. `Promise` это обещание: массив товаров будет, когда ответ придёт. После этого редактор подсказывает поля товара и подчёркивает опечатки.\n\nНо это обещание на слово: если сервер пришлёт не то, TypeScript не заметит. Как проверить данные, следующая тема.\n\nВ уроке JS #22 `await` писали только внутри `async`-функции. В модуле (`<script type="module">`, как в нашем проекте) его можно писать и вне функции. В практике и домашнем мы собираем загрузку в функцию `init`.', id: 'fetch', focus: [[1, 3], [4, 7], [9, 11]], type: 'theory', tag: 'тема 3 из 5', section: 'fetch', title: 'fetch <em>с типами</em>', lead: 'Тип ответа сервера пишем сами.', minutes: 3,
        file: 'api.ts', code: "interface Product { id: number; title: string; price: number; }\n\nasync function loadProducts(): Promise<Product[]> {\n  const res = await fetch(\"/products.json\");\n  if (!res.ok) throw new Error(\"HTTP \" + res.status);\n  return res.json();   // any: TypeScript верит подписи\n}\n\nconst products = await loadProducts();  // в модуле можно без async\nproducts[0].title;   // ✓ string: редактор подсказывает\nproducts[0].prise;   // ✗ опечатку видно до запуска",
        items: [['Promise<Product[]>', 'Ответ придёт позже: массив товаров.', 'Promise — обещание'], ['res.json(): any', 'TypeScript верит подписи на слово.', 'any — без проверки'], ['Подсказки', 'Видны поля товара и опечатки.', 'autocomplete — подсказка']],
        notes: 'Связь с JS #23: тот же fetch, теперь с типом. Это шаг 2 практики. Спросите: «что будет, если сервер ответит 404?» res.ok ложь, бросаем ошибку с кодом. Спросят про await вне функции: в модуле так можно, в практике собираем загрузку в init.' },
      { self: 'Попробуйте сами: сделайте из loadProducts загрузку любых данных с дженериком из TS #4. Что вписать вместо ___?', type: 'try', tag: 'пропуски', section: 'fetch', title: 'Загрузка <em>любых данных</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// одна функция для товаров, категорий, отзывов']], file: 'api.ts', task: 'Какой тип вернёт функция и что подставить при вызове?',
        how: 'async function loadJSON<T>(url: string): Promise<___> {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return res.json();\n}\n\nconst products = await loadJSON<___>("/products.json");',
        answer: 'async function loadJSON<T>(url: string): Promise<T> {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return res.json();\n}\n\nconst products = await loadJSON<Product[]>("/products.json");',
        lines: [['Promise<T>', 'T это тип, который подставят при вызове.'], ['loadJSON<Product[]>', 'подставили массив товаров: products имеет тип Product[].']],
        notes: 'Это шаг 4 практики. Доп. вопрос: «как загрузить список категорий-строк?» loadJSON<string[]>("/categories.json").' },
      { optional: true, self: 'Проверьте себя: что TypeScript проверил в данных, когда `loadProducts` вернула `res.json()`?', type: 'quiz', vote: true, tag: 'проверка', section: 'fetch', title: 'Что <em>проверено</em>?', lead: 'loadProducts(): Promise<Product[]>', minutes: 2,
        question: 'Что TypeScript проверил в ответе сервера?', choices: ['Ничего: он поверил подписи на слово', 'Что сервер прислал массив товаров', 'Что у каждого товара есть price', 'Что запрос прошёл успешно'], correct: 0,
        explain: 'Типы есть только в редакторе. В браузер уходит JavaScript без типов, и ответ сервера никто не проверял.', notes: 'Голосование. Подведите к теме 4: как проверить.' },

      // ── тема 4: type guard
      { self: 'Проверьте себя до объяснения: сервер прислал товар без цены, а мы поверили на слово. Что будет на странице?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Функция-страж', title: 'Сервер прислал <em>не то</em>', lead: 'Тип Product[] сказали на слово.', minutes: 2,
        code: '// сервер прислал: [{ id: 1, title: "Uno" }]\nconst list = await loadProducts();\ntotal += list[0].price * 2;', question: 'Что будет?', choices: ['В сумме NaN: цены нет, undefined * 2', 'TypeScript подчеркнёт заранее', 'Товар без цены пропустится сам', 'Цена станет 0'], correct: 0,
        explain: 'TypeScript поверил подписи, а цены нет: undefined * 2 даёт NaN, и «Итого: NaN сом» видно на странице. Нужна проверка данных.', notes: 'Голосование до объяснения. Свяжите с «без кода»: на коробке «Книги», а внутри кирпич.' },
      { self: 'Функция-страж проверяет данные при запуске и сообщает результат TypeScript. Запись `value is Product` значит: если функция вернула true, value это товар.\n\nСначала проверяем, что пришёл объект. `typeof null` тоже даёт `"object"`, поэтому null отсекаем отдельно. Запись `value as Partial<Product>` говорит TypeScript: смотри на value как на товар, у которого любое поле может отсутствовать (`Partial` из TS #4). Потом проверяем типы id, title и price.\n\nВ loadProducts ответ сервера кладём в `unknown` и пропускаем через `filter(isProduct)`: битые объекты отбрасываются и не ломают страницу. Пришёл не массив: отдаём пустой список. Это сужение из TS #3, только проверку пишем сами.', id: 'guard', focus: [[1, 1], [2, 6], [12, 13]], type: 'theory', tag: 'тема 4 из 5', section: 'Функция-страж', title: 'Функция-страж: <em>проверка данных</em>', lead: 'Проверяем сами и сообщаем TypeScript.', minutes: 3,
        file: 'api.ts', code: "function isProduct(value: unknown): value is Product {\n  if (typeof value !== \"object\" || value === null) return false;\n  const p = value as Partial<Product>;\n  return typeof p.id === \"number\"\n    && typeof p.title === \"string\"\n    && typeof p.price === \"number\";\n}\n\nasync function loadProducts(): Promise<Product[]> {\n  const res = await fetch(\"/products.json\");\n  if (!res.ok) throw new Error(\"HTTP \" + res.status);\n  const raw: unknown = await res.json();\n  return Array.isArray(raw) ? raw.filter(isProduct) : [];\n}",
        items: [['value is Product', 'true: дальше value это товар.', 'type predicate — предикат типа'], ['Partial<Product>', 'Поля не проверены: любое может отсутствовать.', 'Partial — поля необязательные'], ['filter(isProduct)', 'В список попадут только целые.', 'validation — проверка']],
        notes: 'Такую же функцию ученик напишет в домашнем (шаг 2). Покажите вживую: в products.json уберите price у одного товара, товаров станет на один меньше, страница не сломалась. В больших проектах для этого берут библиотеки (zod), принцип тот же.' },
      { self: 'Попробуйте сами: допишите функцию-страж и отбор товаров. Что вписать вместо каждого ___?', type: 'try', tag: 'пропуски', section: 'Функция-страж', title: 'Сделайте <em>стража</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// пропустить только целые товары']], file: 'api.ts', task: 'Какое слово в типе результата, какой тип у цены и что передать в filter?',
        how: 'function isProduct(value: unknown): value ___ Product {\n  if (typeof value !== "object" || value === null) return false;\n  const p = value as Partial<Product>;\n  return typeof p.id === "number"\n    && typeof p.title === "string"\n    && typeof p.price === ___;\n}\n\nconst products = Array.isArray(raw) ? raw.filter(___) : [];',
        answer: 'function isProduct(value: unknown): value is Product {\n  if (typeof value !== "object" || value === null) return false;\n  const p = value as Partial<Product>;\n  return typeof p.id === "number"\n    && typeof p.title === "string"\n    && typeof p.price === "number";\n}\n\nconst products = Array.isArray(raw) ? raw.filter(isProduct) : [];',
        lines: [['value is Product', 'вернула true: TypeScript считает value товаром.'], ['"number"', 'typeof даёт строку с именем типа: цена это число.'], ['filter(isProduct)', 'передаём саму функцию, без скобок: filter вызовет её для каждого объекта.']],
        notes: 'Доп. вопрос: «почему filter(isProduct), а не filter(isProduct())?» Передаём функцию, вызывает её filter (JS #10).' },

      // ── тема 5: проект на Vite
      { self: 'Проверьте себя до объяснения: проект на TypeScript с несколькими файлами. Как открыть страницу?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Проект', title: 'Как <em>запустить</em>?', lead: 'Проект на Vite: index.html и src/main.ts.', minutes: 2,
        question: 'Как открыть страницу проекта на Vite?', choices: ['npm run dev и открыть адрес из терминала', 'Двойной клик по index.html', 'npm run check', 'tsc main.ts'], correct: 0,
        explain: 'Vite запускает сервер разработки и сам переводит TypeScript в JavaScript. Двойной клик не сработает: браузер не понимает .ts.', notes: 'Голосование до объяснения.' },
      { focus: [[1, 1], [2, 3], [4, 6]], self: 'Проект практики собран на Vite. `npm install` один раз скачивает Vite и TypeScript в папку проекта. `npm run dev` запускает страницу по адресу из терминала, сам переводит `.ts` в JavaScript и обновляет страницу при сохранении.\n\nОшибки типов Vite не показывает: страница работает, а в коде ошибка. Перед сдачей `npm run check`: когда ошибок нет, команда ничего не выводит. На слайде настоящий вывод с ошибкой: в строке 5 файла main.ts строку положили в число.\n\nДанные лежат в `public/products.json`, код берёт их через `fetch("/products.json")`. index.html подключает код строкой `<script type="module" src="/src/main.ts">`.', id: 'vite', type: 'theory', tag: 'тема 5 из 5', section: 'Проект', title: 'Проект <em>на Vite</em>', lead: 'Команды из практики.', minutes: 3, lang: 'sh', file: 'Terminal',
        code: "$ npm install      # один раз в папке проекта\n$ npm run dev      # страница на сервере разработки\n  ➜  Local:   http://localhost:5173/\n$ npm run check    # проверка типов всего проекта\nsrc/main.ts:5:7 - error TS2322: Type 'string' is not assignable to type 'number'.\nFound 1 error in src/main.ts:5",
        items: [['npm install', 'Скачивает Vite и TypeScript.', 'dependencies — зависимости'], ['npm run dev', 'Страница по адресу из терминала.', 'dev server — сервер разработки'], ['npm run check', 'Проверяет типы: Vite этого не делает.', 'tsc — проверка типов']],
        notes: 'Перед практикой: у всех ли Node.js 18+? npm install один раз в папке проекта. Прочитайте ошибку вслух по-русски: «строку нельзя положить в число», строка 5, столбец 7.' },
      { optional: true, self: 'Живой каталог на TypeScript: ищите товары и добавляйте в корзину. Слева код, справа работающая страница.', type: 'play', demo: 'catalog', tag: 'живой каталог', section: 'Проект', title: 'Каталог: <em>попробуйте</em>', lead: 'Слева TypeScript, справа работающая страница.', minutes: 3,
        notes: 'Если осталось время. Пусть ученик найдёт «ш» и добавит пару товаров. Код почти как в JS #19, плюс типы.' },

      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки, потом исправляем.', minutes: 3,
        notes: 'Каждый раз: «а элемент точно есть?», «а данные точно такие?»' },
      { type: 'type', project: 'Ваше созвездие', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Ваше созвездие»</em>', lead: 'Печатаете код, и небо оживает: звёзды приходят с сервера.', minutes: 16, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать, назвать созвездие своим именем и показать друзьям.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После шага «Звёзды с сервера» спросите: «почему TypeScript не заметил самолёт среди звёзд?» Он поверил подписи Star[], а данные никто не проверял. Кто закончил, пусть заменит winter на summer: откроется летнее небо.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.\n\nВ классе шаги 1–4. Шаги 5–8 кто успел, остальные дома по желанию.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>каталог на TS</em>', lead: 'Переносим каталог из курса JS на TypeScript.', minutes: 19,
        notes: 'Скажите сразу: в классе шаги 1–4, дальше кто успел. Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. TypeScript пройден, дальше React.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: форма заявки. Поля с типами, событие submit и проверка ввода.\n\nПосле каждого шага запускайте npm run check: 0 ошибок.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>форма заявки</em>', lead: 'Поля с типами, submit и проверка ввода.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Восклицательный знак', problem: 'TypeScript писал «possibly null», поставили ! в конце. Красное пропало, а в браузере страница упала.', ask: 'Что делает ! после querySelector?', bad: 'const btn = document.querySelector("#buy")!;\nbtn.addEventListener("click", buy);\n// в браузере: Cannot read properties of null', good: 'const btn = document.querySelector("#buy");\nif (!btn) throw new Error("Нет #buy");\nbtn.addEventListener("click", buy);', why: '! говорит TypeScript «элемент точно есть» и выключает проверку. Ошибка не исчезла, она переехала в браузер.' },
      { title: 'value у Element', problem: 'Хотели прочитать value поля, а TS пишет: «value does not exist on type \'Element\'».', ask: 'Как сказать TS, что это поле ввода?', bad: 'const q = document.querySelector("#query");\nq?.value;\n// Property \'value\' does not exist on type \'Element\'', good: 'const q = document.querySelector<HTMLInputElement>("#query");\nq?.value;', why: 'По id TypeScript не знает тип элемента. Подсказываем в угловых скобках.' },
      { title: 'Число из поля', problem: 'Хотели цену из поля числом, а TS пишет: string нельзя положить в number.', ask: 'Что лежит в value?', bad: 'const price: number = priceInput.value;\n// string → number ✗', good: 'const price = Number(priceInput.value);\n// или priceInput.valueAsNumber', why: 'value у поля всегда строка, даже у type="number".' },
      { title: 'e.target.value', problem: 'Хотели прочитать выбранное значение из e.target, а TS подчёркивает.', ask: 'Какой тип у e.target?', bad: 'select.addEventListener("change", (e) => {\n  e.target.value;\n});\n// possibly null / no value', good: 'select.addEventListener("change", () => {\n  console.log(select.value);\n});', why: 'e.target это EventTarget: какой элемент, неизвестно. Берём найденный элемент.' },
      { title: 'Слепая вера серверу', problem: 'Сервер прислал title: null, и страница упала на toUpperCase.', ask: 'Проверяет ли тип данные во время работы?', bad: 'const list: Product[] = await res.json();\nlist[0].title.toUpperCase();\n// сервер прислал title: null → падение', good: 'const raw: unknown = await res.json();\nconst list = Array.isArray(raw) ? raw.filter(isProduct) : [];', why: 'Тип не проверяет данные во время работы. Проверяет функция-страж.' },
      { title: 'Vite не ругается', problem: 'npm run dev работает, а в коде три ошибки типов.', ask: 'Почему Vite их не показал?', bad: '// npm run dev: страница работает,\n// но в коде 3 ошибки типов', good: '// npm run check: покажет все 3 ошибки\n// исправили, запустили снова: пусто, ошибок нет', why: 'Vite стирает типы и не проверяет их. Проверяет отдельная команда, и без ошибок она ничего не выводит.' },
    ],

    practice: {
      joint: {
        title: 'Каталог на TypeScript', files: 'src/main.ts · src/types.ts · public/products.json',
        tip: '<b>В классе шаги 1–4</b>, каждый делает сам. Шаги 5–8 кто успел, остальные дома по желанию. Сделали шаг: сверьтесь с «Проверкой».',
        tasks: [
          ['Элемент', 'querySelector<T> + null', 'НОВОЕ'],
          ['Загрузка', 'Promise<Product[]>', 'НОВОЕ'],
          ['Карточки', 'render(list): void', 'JS #18'],
          ['Ошибка 404', 'loadJSON<T>', 'дженерик'],
          ['В корзину', 'MouseEvent', 'НОВОЕ: события'],
          ['Убрать', 'filter по id', 'без мутаций'],
          ['Поиск', 'SubmitEvent', 'НОВОЕ'],
          ['Очистить', 'cart = []', 'итог'],
        ],
      },
      solo: {
        title: 'Форма заявки', files: 'src/main.ts · index.html',
        tasks: [
          ['Форма', 'HTMLFormElement', 'проверка null'],
          ['Поля', 'HTMLInputElement', 'типы'],
          ['Данные', 'type Signup', 'литералы'],
          ['Проверка', 'string[] ошибок', 'функция'],
          ['Отправка с ошибками', 'SubmitEvent', 'событие'],
          ['Верная отправка', 'valueAsNumber', 'число'],
          ['Курс', 'change', 'select'],
          ['Символы', 'input', 'событие'],
        ],
      },
    },

    glossary: [
      ['Элемент', 'Element', '«элемент»', 'querySelector(…)'],
      ['HTML-элемент', 'HTMLElement', '«эйч-ти-эм-эль элемент»', 'div, p, section'],
      ['Поле ввода', 'HTMLInputElement', '«инпут»', '<input>'],
      ['Форма', 'HTMLFormElement', '«форм»', '<form>'],
      ['Событие мыши', 'MouseEvent', '«маус ивент»', '"click"'],
      ['Событие отправки', 'SubmitEvent', '«сабмит ивент»', '"submit"'],
      ['Может быть null', 'nullable', '«наллабл»', 'Element | null'],
      ['Утверждение типа', 'type assertion · as', '«ас», «каст»', 'value as Partial<Product>'],
      ['Не null', 'non-null assertion', '«восклицательный знак»', 'el!'],
      ['Предикат типа', 'type predicate', '«тайп гард»', 'value is Product'],
      ['Обещание', 'Promise<T>', '«промис»', 'Promise<Product[]>'],
      ['Импорт типа', 'import type', '«импорт тайп»', 'import type { Product }'],
      ['Сервер разработки', 'dev server · Vite', '«вит»', 'npm run dev'],
      ['Проверка данных', 'runtime validation', '«валидация»', 'raw.filter(isProduct)'],
    ],

    summary: [
      ['Элементы', 'DOM', ['`querySelector<HTMLInputElement>("#q")`.', 'По id без подсказки тип `Element`.', 'Результат `T | null`: проверить.']],
      ['Проверка null', 'nullable', ['`if (!el) throw new Error(…)`.', 'Дальше тип без null: помощник `$<T>`.', '`!` выключает проверку: ошибка уйдёт в браузер.']],
      ['События', 'events', ['`(e: SubmitEvent) => e.preventDefault()`.', 'Клик `MouseEvent`, выбор в списке `Event`.', 'Вместо `e.target` берём найденный элемент.']],
      ['fetch', 'Promise<T>', ['`async function loadProducts(): Promise<Product[]>`.', '`res.ok` ложь: `throw new Error`.', '`res.json()` это `any`: тип на слово.']],
      ['Type guard', 'value is T', ['`function isProduct(v: unknown): v is Product`.', '`raw.filter(isProduct)`: только целые.', 'Данные с сервера проверяем.']],
      ['Проект', 'Vite', ['`npm run dev`: страница.', '`npm run check`: пустой вывод, ошибок нет.', 'types.ts · api.ts · main.ts.']],
    ],
    exceptions: [
      'querySelector всегда может вернуть null.',
      'По `#id` тип общий, Element: подсказываем в угловых скобках.',
      '`input.value` это строка, даже у type="number".',
      '`e.target` это EventTarget, а не конкретный элемент.',
      '`as` и `!` выключают проверку: пишем их редко.',
      '`res.json()` возвращает any: тип верит на слово.',
      'Тип не проверяет данные во время работы: нужна функция-страж.',
      'Vite не показывает ошибки типов: запускайте `npm run check`.',
      'Файлы из `public/` доступны по `/имя.json`.',
      'Скрипт в index.html: `type="module" src="/src/main.ts"`.',
    ],
  };
})();
