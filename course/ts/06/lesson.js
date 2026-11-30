/* TypeScript #6. TypeScript в браузере: DOM и fetch
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка, у каждой темы вопрос до объяснения и действие после. «Живой каталог» (свой вид play)
   оставлен финалом. Задания практики и домашнее задание прежние. */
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Получить элемент страницы с точным типом', 'dom', '`querySelector<HTMLInputElement>` даёт тип, а `null` надо проверить'],
        ['Описать тип события в обработчике', 'events', 'Для клика тип `MouseEvent`, для отправки формы `SubmitEvent`'],
        ['Загрузить данные с сервера с типом', 'fetch', '`loadJSON<Product[]>` возвращает `Promise` с нужным типом'],
        ['Проверить данные с сервера функцией-стражем', 'guard', '`value is Product`: после true TypeScript считает value товаром'],
        ['Запустить проект на Vite', 'vite', '`npm run dev` запускает проект, `npm run check` проверяет типы'],
      ],
    },
    end: {
      next: 'React #1: Vite, JSX и компоненты. Сразу на TypeScript.',
    },

    // «Без кода» (шаблон движка scene): на коробке написано «Книги», но проверить можно, только открыв; данные с сервера так же
    scene: {
      main: {
        steps: [
          { art: 'box', label: 'Посылка', tag: 'КНИГИ', say: 'На коробке написано «Книги». Что внутри на самом деле, видно, только когда откроешь.' },
          { art: 'phone', label: 'Проверка', hello: 'Курьер', text: 'Не то!', from: 158, to: 212, say: 'Открыли и проверили: если внутри не то, посылку не принимаем.' },
          { art: 'editor', label: 'TypeScript', lines: ['const raw: unknown =', '  await res.json();', 'raw.title;'], bad: [3, 0, 9], tip: 'сначала проверить', say: 'TypeScript не видит сервер: данные из сети сначала проверяют, потом им верят.' },
        ],
        sum: 'Данные из сети сначала проверяют, потом им верят.',
        term: 'type guard — проверка-страж',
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
          ['await res.json()', 'any ⚠', 'undefined', 'Какой тип?', 'TypeScript не видит сервер: результат any.'],
          ['loadJSON<Product[]>(url)', 'Promise<Product[]>', 'array', 'Какой тип?', 'async-функция возвращает Promise с нужным типом.'],
          ['(await loadJSON<Product[]>(url))[0].title', 'string', 'string', 'Какой тип?', 'Тип известен: подсказки полей товара.'],
          ['res.ok', 'boolean', 'boolean', 'Какой тип?', 'true, если код ответа 200–299.'],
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
      { self: 'Данные с сервера похожи на посылку: на коробке написано одно, а что внутри, видно, только когда откроешь.\n\nTypeScript не видит сервер. Поэтому данные из сети сначала проверяют, потом им верят.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'fetch: данные сначала <em>проверяют</em>', lead: 'TypeScript не видит, что пришло из сети.', minutes: 2,
        notes: 'Без кода. Спросите: «вы принимаете посылку не глядя?» Так и с данными сервера.' },

      // ── тема 1: типы DOM
      { self: 'Это новая запись, её ещё не объясняли. Какой тип вернёт каждый вызов? Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'dom', tag: 'как думаете', section: 'DOM', title: 'Какой тип <em>вернёт</em>?', lead: 'querySelector по тегу, по id и с подсказкой типа.', minutes: 2,
        notes: 'Главное: по id TypeScript не знает, что за тег.' },
      { self: 'У каждого тега свой тип: поле ввода `HTMLInputElement`, кнопка `HTMLButtonElement`. По имени тега TypeScript знает точный тип, а по id только общий `Element`.\n\nТочный тип подсказывают в угловых скобках: `querySelector<HTMLInputElement>("#q")`.\n\nЭлемента может не быть: тип всегда с `| null`, его проверяют.', id: 'dom', focus: [[1, 3], [5, 7], [9, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'DOM', title: 'Элементы <em>с типами</em>', lead: 'У каждого тега свой тип, и элемента может не быть.', minutes: 3,
        file: 'main.ts', code: "// по тегу TS знает точный тип\nconst input = document.querySelector(\"input\");\n// HTMLInputElement | null\n\n// по id — только общий Element ⚠\nconst box = document.querySelector(\"#catalog\");\n// Element | null\n\ninput?.value;          // string\ninput?.valueAsNumber;  // number\nbox?.value;            // ✗ у Element нет value",
        items: [['По тегу точно', '`querySelector("input")`: TS сразу знает тип.', 'HTMLInputElement — поле ввода'], ['По id общий', 'По `#id` TS не знает, что там: `Element`.', 'Element — элемент'], ['Может не быть', 'Тип с `| null`: сначала проверить, есть ли элемент.', 'null — ничего']],
        notes: 'Покажите вживую: наведите мышь на результат querySelector по тегу и по id.' },
      { self: 'Проверьте себя: почему TypeScript ругается на `input.value`?', type: 'quiz', vote: true, tag: 'проверка', section: 'DOM', title: 'Почему <em>красное</em>?', lead: 'Поле нашли через querySelector.', minutes: 2,
        code: 'const input = document.querySelector("input");\nconsole.log(input.value);', question: 'Почему TS ругается на input.value?', choices: ['querySelector может вернуть null: нужна проверка', 'У input нет value', 'Нужно getElementById', 'value это число'], correct: 0,
        explain: 'Элемента может не быть: тип `HTMLInputElement | null`. Сначала проверка, потом value.', notes: 'Голосование.' },

      // ── тема 2: события
      { self: 'Проверьте себя до объяснения: в обработчике клика берём `e.target.value`. Что скажет TypeScript?', type: 'quiz', vote: true, tag: 'как думаете', section: 'События', title: 'Знает ли TS, <em>кого нажали</em>?', lead: 'e.target в обработчике клика.', minutes: 2,
        code: 'btn.addEventListener("click", (e) => {\n  console.log(e.target.value);\n});', question: 'Что скажет TS?', choices: ['Ошибка: у EventTarget нет value', 'Всё хорошо', 'value будет undefined', 'Ошибка только при запуске'], correct: 0,
        explain: 'Тип e.target это общий EventTarget: TypeScript не знает, какой элемент нажали.', notes: 'Голосование до объяснения.' },
      { self: 'У событий свои типы: клик это `MouseEvent`, отправка формы `SubmitEvent`. Для известного события TypeScript выводит тип сам.\n\n`e.target` имеет тип `EventTarget | null`: какой элемент, неизвестно. Лучше пользоваться уже найденным элементом: `select.value`.\n\nЕсли очень нужно, уточняют через `as`: «я знаю, что это select».', id: 'events', focus: [[1, 3], [5, 7], [9, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'События', title: 'Типы <em>событий</em>', lead: 'Клик, отправка формы и выбор в списке.', minutes: 2,
        file: 'main.ts', code: "form.addEventListener(\"submit\", (e: SubmitEvent) => {\n  e.preventDefault();\n});\n\nbtn.addEventListener(\"click\", (e: MouseEvent) => {\n  console.log(e.clientX);\n});\n\nselect.addEventListener(\"change\", (e) => {\n  const target = e.target as HTMLSelectElement;\n  console.log(target.value);\n});",
        items: [['Тип выводится', 'Для "click" TS сам знает `MouseEvent`.', 'event type — тип события'], ['e.target', 'Тип `EventTarget | null`: какой элемент, неизвестно.', 'type assertion — уточнение типа'], ['Лучше переменная', 'Берите найденный элемент: `select.value`.', 'closure — замыкание']],
        notes: 'Связь с JS #16–17: те же события, теперь с типами.' },
      { self: 'Попробуйте сами: какой тип у события отправки формы?', type: 'try', tag: 'пропуски', section: 'События', title: 'Подпишите <em>событие</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// отправка формы без перезагрузки']], file: 'main.ts', task: 'Какой тип у события submit?',
        how: 'form.addEventListener("submit", (e: ___) => {\n  e.preventDefault();\n});',
        answer: 'form.addEventListener("submit", (e: SubmitEvent) => {\n  e.preventDefault();\n});',
        lines: [['SubmitEvent', 'событие отправки формы.']],
        notes: 'Доп. вопрос: «а у клика?» MouseEvent.' },

      // ── тема 3: fetch
      { self: 'Новая запись: функция loadJSON с дженериком из TS #4. Какой тип у каждой записи? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'fetch', tag: 'как думаете', section: 'fetch', title: 'Какой <em>тип</em>?', lead: 'res.json() и loadJSON<T>(url).', minutes: 2,
        notes: 'Первая карточка главная: res.json() даёт any.' },
      { self: '`res.json()` возвращает `any`: TypeScript не видит, что пришлёт сервер. Мы сами говорим, какой тип ожидаем.\n\nФункция `loadJSON<T>` с дженериком из TS #4 возвращает `Promise<T>`: с `Product[]` появляются подсказки полей товара.\n\nНо это обещание на слово: сервер может прислать не то. Для важного нужна проверка, о ней следующая тема.', id: 'fetch', focus: [[1, 5], [7, 7], [8, 8]], type: 'theory', tag: 'тема 3 из 5', section: 'fetch', title: 'fetch <em>с типами</em>', lead: 'Говорим TypeScript, какой тип ждём от сервера.', minutes: 2,
        file: 'api.ts', code: "async function loadJSON<T>(url: string): Promise<T> {\n  const res = await fetch(url);\n  if (!res.ok) throw new Error(\"HTTP \" + res.status);\n  return res.json() as Promise<T>;\n}\n\nconst products = await loadJSON<Product[]>(\"/products.json\");\nproducts[0].title;   // ✓ подсказки Product",
        items: [['Promise<T>', 'async-функция возвращает Promise с типом результата.', 'Promise<T> — обещание'], ['res.json() это any', 'TS не видит сервер: тип говорим сами.', 'any → T'], ['На слово', 'Сервер прислал не то: тип соврёт.', 'runtime check — проверка при работе']],
        notes: 'Связь с JS #23: тот же fetch, теперь с типом.' },
      { self: 'Проверьте себя: что гарантирует запись `res.json() as Promise<Product[]>`?', type: 'quiz', vote: true, tag: 'проверка', section: 'fetch', title: 'Что <em>гарантирует</em>?', lead: 'res.json() as Promise<Product[]>', minutes: 2,
        question: 'Что гарантирует res.json() as Promise<Product[]>?', choices: ['Ничего: TS верит на слово, данные не проверяются', 'Что сервер прислал массив товаров', 'Что у каждого товара есть price', 'Что запрос успешный'], correct: 0,
        explain: 'as говорит TypeScript «поверь мне». Сами данные никто не проверял.', notes: 'Голосование. Подведите к теме 4: как проверить.' },

      // ── тема 4: type guard
      { self: 'Проверьте себя до объяснения: сервер прислал товар без цены, а мы поверили на слово. Что будет на странице?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Функция-страж', title: 'Сервер прислал <em>не то</em>', lead: 'Тип Product[] сказали на слово.', minutes: 2,
        code: '// сервер прислал: [{ id: 1, title: "Uno" }]\nconst list = await loadJSON<Product[]>(url);\ntotal += list[0].price * 2;', question: 'Что будет?', choices: ['NaN в сумме или ошибка при запуске', 'TS подчеркнёт заранее', 'Товар пропустится', 'Ничего'], correct: 0,
        explain: 'TypeScript поверил типу, а цены нет: undefined * 2 даёт NaN. Нужна проверка данных.', notes: 'Голосование до объяснения.' },
      { self: 'Функция-страж проверяет данные и сообщает TypeScript результат: `value is Product`. Если она вернула true, TypeScript считает value товаром.\n\nДанные с сервера кладут в `unknown` и пропускают через страж: битые объекты отбрасываются и не ломают страницу.\n\nЭто сужение из TS #3, только проверку пишем сами.', id: 'guard', focus: [[1, 1], [2, 7], [9, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Функция-страж', title: 'Функция-страж: <em>проверка данных</em>', lead: 'Проверили сами и сообщили TypeScript результат.', minutes: 3,
        file: 'api.ts', code: "function isProduct(value: unknown): value is Product {\n  return (\n    typeof value === \"object\" && value !== null &&\n    typeof (value as Product).id === \"number\" &&\n    typeof (value as Product).title === \"string\" &&\n    typeof (value as Product).price === \"number\"\n  );\n}\n\nconst raw: unknown = await res.json();\nconst list = Array.isArray(raw) ? raw.filter(isProduct) : [];\n// list: Product[] — битые объекты отброшены",
        items: [['value is Product', 'Результат «вердикт»: true значит это Product.', 'type predicate — предикат типа'], ['Сужение', 'После `if (isProduct(x))` TS считает x товаром.', 'narrowing — сужение'], ['С сервера проверяем', 'Битый объект не покажем, страница не сломается.', 'validation — проверка']],
        notes: 'В больших проектах для этого берут библиотеки (zod). Принцип тот же.' },
      { self: 'Попробуйте сами: какое слово между value и Product делает функцию стражем?', type: 'try', tag: 'пропуски', section: 'Функция-страж', title: 'Сделайте <em>стража</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// проверить, что данные это товар']], file: 'api.ts', task: 'Какое слово в типе результата?',
        how: 'function isProduct(value: unknown): value ___ Product {\n  return typeof value === "object" && value !== null;\n}',
        answer: 'function isProduct(value: unknown): value is Product {\n  return typeof value === "object" && value !== null;\n}',
        lines: [['value is Product', 'вернула true: TypeScript считает value товаром.']],
        notes: 'Доп. вопрос: «что проверить ещё?» Что id число, title строка, price число.' },

      // ── тема 5: проект на Vite
      { self: 'Проверьте себя до объяснения: проект на TypeScript с несколькими файлами. Как открыть страницу?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Проект', title: 'Как <em>запустить</em>?', lead: 'Проект на Vite: index.html и src/main.ts.', minutes: 2,
        question: 'Как открыть страницу проекта на Vite?', choices: ['npm run dev и открыть адрес из терминала', 'Двойной клик по index.html', 'npm run check', 'tsc main.ts'], correct: 0,
        explain: 'Vite запускает сервер разработки и сам компилирует TypeScript. Двойной клик не сработает: браузер не понимает .ts.', notes: 'Голосование до объяснения.' },
      { focus: [[2, 3], [9, 10], [4, 8]], self: 'Vite это инструмент для проекта: `npm run dev` запускает сервер разработки, сам компилирует TypeScript и обновляет страницу при сохранении.\n\nVite не показывает ошибки типов: перед сдачей `npm run check`, должно быть 0 ошибок.\n\nДанные лежат в `public/products.json` и доступны по `fetch("/products.json")`. Типы в `types.ts`, их берут через `import type`.', id: 'vite', type: 'theory', tag: 'тема 5 из 5', section: 'Проект', title: 'Проект <em>на Vite</em>', lead: 'Как устроен проект, который делаем в практике.', minutes: 2,
        code: "catalog/\n├── index.html          ← <script type=\"module\" src=\"/src/main.ts\">\n├── public/products.json ← «сервер»: fetch(\"/products.json\")\n├── src/\n│   ├── types.ts        ← export interface Product …\n│   ├── api.ts          ← loadProducts, isProduct\n│   ├── render.ts       ← renderCatalog, renderCart\n│   └── main.ts         ← состояние и события\n├── package.json        ← npm run dev / npm run check\n└── tsconfig.json       ← strict: true",
        items: [['npm run dev', 'Сервер разработки: сохранили, страница обновилась.', 'dev server — сервер разработки'], ['npm run check', 'Проверка типов всего проекта: 0 ошибок.', 'tsc --noEmit'], ['import type', 'Импорт только типов: в сборку не попадает.', 'type-only import — импорт типов']],
        notes: 'Перед практикой: у всех ли Node.js 18+? npm install один раз в папке проекта.' },
      { self: 'Живой каталог на TypeScript: ищите товары и добавляйте в корзину. Слева код, справа работающая страница.', type: 'play', demo: 'catalog', tag: 'живой каталог', section: 'Проект', title: 'Каталог: <em>попробуйте</em>', lead: 'Слева TypeScript, справа работающая страница.', minutes: 3,
        notes: 'Пусть ученик найдёт «ш» и добавит пару товаров. Код почти как в JS #19, плюс типы.' },

      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки, потом исправляем.', minutes: 3,
        notes: 'Каждый раз: «а элемент точно есть?», «а данные точно такие?»' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm run dev. В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>каталог на TS</em>', lead: 'Переносим каталог из курса JS на TypeScript.', minutes: 30,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока. TypeScript пройден, дальше React.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: форма заявки. Поля с типами, событие submit и проверка ввода.\n\nПосле каждого шага запускайте npm run check: 0 ошибок.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>форма заявки</em>', lead: 'Поля с типами, submit и проверка ввода.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Не успели: по желанию дома.' },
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
