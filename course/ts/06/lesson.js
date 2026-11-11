/* TypeScript #6. TypeScript в браузере: DOM и fetch */
(() => {
  const CSS = 'h1{margin:0 0 8px;font-size:22px}form{display:flex;gap:6px;margin-bottom:8px}input{flex:1;padding:6px 10px;border:1px solid #d9d7cf;border-radius:9px;font:14px Inter}button{border:0;border-radius:9px;padding:6px 12px;background:#3178c6;color:#fff;font:700 13px Inter;cursor:pointer}'
    + '.wrap{display:grid;grid-template-columns:1.4fr 1fr;gap:10px}#catalog{display:grid;grid-template-columns:1fr 1fr;gap:8px}.card{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fffdf8}.card b{display:block;font:700 15px Inter}.card span{font:800 13px Inter;color:#555}.card button{margin-top:6px}'
    + '.cart{border:1px solid #e4e2da;border-radius:12px;padding:10px;background:#fff}.cart h2{margin:0 0 6px;font-size:16px}ul{list-style:none;padding:0;margin:0}li{font:600 13px Inter;padding:3px 0}#total{font:800 15px Inter;margin-top:6px}';
  window.LESSON = {
    track: 'ts', n: 6, title: 'TypeScript в браузере: DOM и fetch',
    methods: ['querySelector', 'HTMLInputElement', 'SubmitEvent', 'MouseEvent', 'Promise'],
    materials: {
      joint: { title: 'Вместе: каталог на TypeScript', files: ['src/main.ts', 'src/types.ts', 'index.html', 'public/products.json', 'package.json'] },
      solo: { title: 'Самостоятельно: форма заявки', files: ['src/main.ts', 'index.html', 'package.json'] },
      homework: { title: 'Домашнее задание: каталог на TypeScript', files: ['src/main.ts', 'src/types.ts', 'src/api.ts', 'src/render.ts', 'index.html', 'public/products.json', 'package.json'] },
    },
    platform: {
      homework: `«Каталог на TypeScript»

Переносим мини-проект «каталог и корзина» из курса JavaScript на TypeScript: типы в types.ts, загрузка с проверкой данных в api.ts, отрисовка в render.ts. Битые товары с сервера отбрасываем type guard-ом, форма добавления товара проверяет поля.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Запуск: npm run dev — откройте адрес из терминала (обычно http://localhost:5173), консоль F12 → Console.
4. Проверка типов: npm run check — 0 ошибок.
5. В .ts-файлах только задание в комментариях. Код пишите под каждым шагом.

Что нужно сделать (10 шагов):
• type guard isProduct и загрузка Promise<Product[]> с отбором битых данных;
• querySelector с типами и проверкой на null;
• renderCatalog с колбэком onAdd, корзина с количеством;
• типизированные события: click, change, submit;
• форма добавления товара через Omit<Product, "id"> с проверкой.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'DOM<br><span>с типами</span>',
      sub: 'Финал TypeScript: DOM-элементы с типами, события, fetch с проверкой данных — и перенос мини-проекта из курса JS на TS.',
      pills: ['HTMLInputElement', 'Element | null', 'SubmitEvent', 'Promise<T>', 'value is Product', 'Vite'],
      console: [['$("#q")', 'Element', 'object'], ['$<HTMLInputElement>("#q")', 'Input', 'object'], ['input.value', 'string', 'string'], ['isProduct(x)', 'x is Product', 'boolean']],
      input: 'const q = $<HTMLInputElement>("#q");',
      caption: 'dom',
    },
    end: {
      h1: 'TypeScript пройден —<br><em>дальше React.</em>',
      p: 'Элемент может не найтись — проверяем null. Дженерик даёт точный тип, события — MouseEvent и SubmitEvent. Данные с сервера проверяем type guard-ом. Всё это переходит в React.',
      tags: ['querySelector<HTMLInputElement>()', 'if (!el) throw …', '(e: SubmitEvent) =>', 'Promise<Product[]>', 'value is Product', 'import type'],
      next: 'React #1 — Vite, JSX и компоненты. Сразу на TypeScript.',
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
      main: {
        prompt: 'какой тип?', cols: 4,
        items: [['querySelector("#price")', 'Element | null', 'object'], ['querySelector("input")', 'HTMLInputElement | null', 'object'], ['querySelector<HTMLInputElement>("#q")', 'HTMLInputElement | null', 'object'], ['input.value', 'string — всегда', 'string'],
          ['input.valueAsNumber', 'number', 'number'], ['(e) => … в "submit"', 'SubmitEvent', 'object'], ['await res.json()', 'any ⚠', 'undefined'], ['getElementById("x")!', 'HTMLElement — «верь мне»', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'TypeScript #6 — финал модуля. Соединяем TS с тем, что делали в JS #14–23: DOM, события, fetch. Проект — на Vite (так же будет в React). Проверьте до урока: npm install в папке практики занимает 1–2 минуты. План: 5 — разминка, 30 — теория, 35 — вместе, 15 — сами, 5 — итог модуля.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>JS #14</em>', lead: 'Поиск элемента.', minutes: 2,
        code: 'const btn = document.querySelector("#buy");\n// на странице нет элемента #buy\nbtn.addEventListener("click", buy);', question: 'Что случится?', choices: ['Ничего', 'TypeError: Cannot read properties of null', 'Кнопка создастся сама', 'undefined'], correct: 1,
        explain: 'Элемента нет — querySelector вернул null. В JS узнаем при запуске, а TypeScript подчеркнёт это ещё в редакторе.', notes: '' },
      { type: 'theory', tag: 'типы DOM', section: 'DOM', title: 'У каждого тега — <em>свой тип</em>', lead: 'TypeScript знает все HTML-элементы и их свойства.', minutes: 3,
        code: '// по тегу TS знает точный тип\nconst input = document.querySelector("input");\n// HTMLInputElement | null\n\n// по id — только общий Element ⚠\nconst box = document.querySelector("#catalog");\n// Element | null\n\ninput?.value;          // string\ninput?.valueAsNumber;  // number\nbox?.value;            // ✗ у Element нет value',
        items: [['По тегу — точно', '`querySelector("input")` — TS сразу знает тип.', 'HTMLInputElement'], ['По id/классу — общий', 'По `#id` TS не знает, что там: `Element`.', 'Element — элемент'], ['Свои свойства', 'value — у input, disabled — у button, href — у a.', 'DOM types — типы DOM']],
        notes: 'Иерархия: Element → HTMLElement → HTMLInputElement. Чем точнее тип, тем больше подсказок.' },
      { type: 'cards', tag: 'querySelector', section: 'DOM', title: 'Как получить элемент <em>правильно</em>', lead: 'Три шага: тип, проверка, работа.', minutes: 3,
        cards: [
          ['<T>', 'дженерик', 'querySelector<HTMLInputElement>("#q")', 'Говорим TS, какой элемент ждём.', 'тип: `HTMLInputElement | null`', '#3178c6'],
          ['null', 'проверка', 'if (!input) throw new Error(…)', 'Элемента может не быть — проверяем один раз.', 'дальше тип без null', '#2caf8b'],
          ['!', 'опасно', 'querySelector(…)!', '«Верь мне, он есть». Если нет — падение.', 'используйте редко', '#d0569a'],
        ] },
      { type: 'theory', tag: 'события', section: 'События', title: 'Типы <em>событий</em>', lead: 'TS знает, какое событие придёт в обработчик.', minutes: 3,
        code: 'form.addEventListener("submit", (e: SubmitEvent) => {\n  e.preventDefault();\n});\n\nbtn.addEventListener("click", (e: MouseEvent) => {\n  console.log(e.clientX);\n});\n\nselect.addEventListener("change", (e) => {\n  const target = e.target as HTMLSelectElement;\n  console.log(target.value);\n});',
        items: [['Тип выводится', 'Для "click" TS сам знает MouseEvent. Писать тип можно для ясности.', 'event type — тип события'], ['e.target', 'Тип — `EventTarget | null`: TS не знает, какой элемент. Уточняем через `as`.', 'type assertion — утверждение типа'], ['Лучше — переменная', 'Используйте уже найденный элемент (`select.value`) вместо `e.target`.', 'closure — замыкание']],
        notes: '`as` — это «я знаю лучше». Используем, только когда точно уверены.' },
      { type: 'theory', tag: 'fetch', section: 'fetch', title: 'fetch с <em>типами</em>', lead: 'TS не знает, что пришлёт сервер. Мы описываем и проверяем.', minutes: 3,
        code: 'async function loadJSON<T>(url: string): Promise<T> {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error("HTTP " + res.status);\n  return res.json() as Promise<T>;\n}\n\nconst products = await loadJSON<Product[]>("/products.json");\nproducts[0].title;   // ✓ подсказки Product',
        items: [['Promise<T>', 'async-функция возвращает Promise с типом результата.', 'Promise<T>'], ['res.json() — any', 'TS не видит сервер. Мы говорим, какой тип ожидаем.', 'any → T'], ['Доверяй, но проверяй', 'Если сервер прислал не то — тип соврёт. Для важного — проверка.', 'runtime check']],
        notes: 'Связь с TS #4: дженерик loadJSON<T> работает для любых данных.' },
      { type: 'theory', tag: 'type guard', section: 'fetch', title: 'Type guard — <em>проверка данных</em>', lead: 'Функция, после которой TS доверяет типу.', minutes: 3,
        code: 'function isProduct(value: unknown): value is Product {\n  return (\n    typeof value === "object" && value !== null &&\n    typeof (value as Product).id === "number" &&\n    typeof (value as Product).title === "string" &&\n    typeof (value as Product).price === "number"\n  );\n}\n\nconst raw: unknown = await res.json();\nconst list = Array.isArray(raw) ? raw.filter(isProduct) : [];\n// list: Product[] — битые объекты отброшены',
        items: [['value is Product', 'Результат-«вердикт»: true — значит это Product.', 'type predicate — предикат типа'], ['Сужение', 'После `if (isProduct(x))` TS считает x товаром.', 'narrowing — TS #3'], ['С сервера — проверяем', 'Битый объект не сломает страницу — его просто не покажем.', 'validation — проверка']],
        notes: 'В NestJS ту же задачу решают DTO и валидация — встретите через два месяца.' },
      { type: 'theory', tag: 'проект', section: 'Проект', title: 'Проект на <em>Vite</em>', lead: 'Как устроена практика — так же будет в React.', minutes: 3, codeTitle: 'Структура',
        code: 'catalog/\n├── index.html          ← <script type="module" src="/src/main.ts">\n├── public/products.json ← «сервер»: fetch("/products.json")\n├── src/\n│   ├── types.ts        ← export interface Product …\n│   ├── api.ts          ← loadProducts, isProduct\n│   ├── render.ts       ← renderCatalog, renderCart\n│   └── main.ts         ← состояние и события\n├── package.json        ← npm run dev / npm run check\n└── tsconfig.json       ← strict: true',
        items: [['npm run dev', 'Vite запускает сервер и сам компилирует TS. Сохранили — страница обновилась.', 'dev server — сервер разработки'], ['npm run check', 'Полная проверка типов всего проекта.', 'tsc --noEmit'], ['import type', 'Импорт только типов — в JS-сборку не попадает.', 'type-only import']],
        links: [['Vite — документация', 'https://vite.dev/guide/']],
        notes: 'Vite не проверяет типы — только убирает их. Поэтому npm run check обязателен.' },
      { type: 'play', demo: 'catalog', tag: 'живой каталог', section: 'Проект', title: 'Каталог — <em>попробуйте!</em>', lead: 'Слева — TypeScript-версия, справа — работающая страница.', minutes: 4, say: 'Поиск — `SubmitEvent` и `HTMLInputElement`. Корзина — `Product[]` без мутаций.', term: 'typed DOM',
        notes: 'Пусть ученик найдёт «ш» и добавит пару товаров. Обратите внимание: код почти как в JS #19 — плюс типы.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Какой <em>тип</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 3, notes: 'Главное: по #id — Element; value — всегда string.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Типичные ошибки TS в браузере.', minutes: 4, notes: 'Каждая из них — реальный баг из JS-проектов учеников.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>каталог на TS</em>', lead: 'npm install → npm run dev. Загрузка, карточки, корзина, поиск.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>форма заявки</em>', lead: 'Поля формы с типами, проверка и события.', minutes: 15, notes: 'Спрашивайте: «какой тип у этого элемента?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: каталог на TypeScript. Модуль TS завершён — поздравьте группу. Дальше React на TSX.' },
    ],

    bugs: [
      { title: 'Возможно null', problem: 'Хотели повесить клик на кнопку, а TS пишет: «possibly null».', ask: 'Что, если кнопки нет на странице?', bad: 'const btn = document.querySelector("#buy");\nbtn.addEventListener("click", buy);\n// TS18047: possibly null', good: 'const btn = document.querySelector("#buy");\nif (!btn) throw new Error("Нет #buy");\nbtn.addEventListener("click", buy);', why: 'Элемента может не быть. Проверяем один раз — дальше тип без null.' },
      { title: 'value у Element', problem: 'Хотели прочитать value поля, а TS пишет: «value does not exist on type \'Element\'».', ask: 'Как сказать TS, что это поле ввода?', bad: 'const q = document.querySelector("#query");\nq?.value;\n// Property \'value\' does not exist on type \'Element\'', good: 'const q = document.querySelector<HTMLInputElement>("#query");\nq?.value;', why: 'По id TS не знает тип элемента. Уточняем дженериком.' },
      { title: 'Число из поля', problem: 'Хотели цену из поля числом, а TS пишет: string нельзя положить в number.', ask: 'Что лежит в value?', bad: 'const price: number = priceInput.value;\n// string → number ✗', good: 'const price = Number(priceInput.value);\n// или priceInput.valueAsNumber', why: 'value — всегда строка.' },
      { title: 'e.target.value', problem: 'Хотели прочитать выбранное значение из e.target, а TS подчёркивает.', ask: 'Какой тип у e.target?', bad: 'select.addEventListener("change", (e) => {\n  e.target.value;\n});\n// possibly null / no value', good: 'select.addEventListener("change", () => {\n  console.log(select.value);\n});', why: 'e.target — просто EventTarget. Проще использовать найденный элемент.' },
      { title: 'Слепая вера серверу', problem: 'Сервер прислал title: null — и страница упала на toUpperCase.', ask: 'Проверяет ли тип данные во время работы?', bad: 'const list: Product[] = await res.json();\nlist[0].title.toUpperCase();\n// сервер прислал title: null → падение', good: 'const raw: unknown = await res.json();\nconst list = Array.isArray(raw) ? raw.filter(isProduct) : [];', why: 'Тип не проверяет данные во время работы. Проверяем type guard-ом.' },
      { title: 'Vite не ругается', problem: 'npm run dev работает, а в коде три ошибки типов.', ask: 'Почему Vite их не показал?', bad: '// npm run dev — всё работает,\n// но в коде 3 ошибки типов', good: 'npm run check   // 0 ошибок', why: 'Vite стирает типы и не проверяет их. Проверка — отдельной командой.' },
    ],

    practice: {
      joint: {
        title: 'Каталог на TypeScript', files: 'src/main.ts · src/types.ts · public/products.json',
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
      ['Утверждение типа', 'type assertion · as', '«ас», «каст»', 'e.target as HTMLInputElement'],
      ['Не null', 'non-null assertion', '«восклицательный знак»', 'el!'],
      ['Предикат типа', 'type predicate', '«тайп гард»', 'value is Product'],
      ['Обещание', 'Promise<T>', '«промис»', 'Promise<Product[]>'],
      ['Импорт типа', 'import type', '«импорт тайп»', 'import type { Product }'],
      ['Сервер разработки', 'dev server · Vite', '«вит»', 'npm run dev'],
      ['Проверка данных', 'runtime validation', '«валидация»', 'raw.filter(isProduct)'],
    ],

    summary: [
      ['Элементы', 'DOM', ['`querySelector<HTMLInputElement>("#q")`.', 'По тегу тип выводится сам.', 'Результат — `T | null`.']],
      ['Проверка null', 'nullable', ['`if (!el) throw new Error(…)`.', 'Дальше тип без null.', '`!` — только если уверены на 100%.']],
      ['События', 'events', ['`(e: SubmitEvent) => e.preventDefault()`.', 'click — MouseEvent, тип выводится.', '`e.target` — уточнять через `as`.']],
      ['fetch', 'Promise<T>', ['`async function load(): Promise<Product[]>`.', '`res.ok` → иначе throw.', '`res.json()` — any: указываем тип.']],
      ['Type guard', 'value is T', ['`function isProduct(v: unknown): v is Product`.', '`raw.filter(isProduct)` — только целые.', 'Данные с сервера — проверяем.']],
      ['Проект', 'Vite', ['`npm run dev` — разработка.', '`npm run check` — типы.', 'types.ts · api.ts · render.ts · main.ts.']],
    ],
    exceptions: [
      'querySelector всегда может вернуть null.',
      'По `#id` тип — общий Element: нужен дженерик.',
      '`input.value` — строка, даже у type="number".',
      '`e.target` — EventTarget, не конкретный элемент.',
      '`as` и `!` выключают проверку — используйте редко.',
      '`res.json()` возвращает any — тип «верит на слово».',
      'Тип не проверяет данные во время работы — нужен type guard.',
      'Vite не показывает ошибки типов — запускайте `npm run check`.',
      'Файлы из `public/` доступны по `/имя.json`.',
      'Скрипт в index.html — `type="module" src="/src/main.ts"`.',
    ],
  };
})();
