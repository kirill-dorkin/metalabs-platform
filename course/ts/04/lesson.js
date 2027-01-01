/* TypeScript #4. Функции, колбэки и дженерики
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка, у каждой темы вопрос до объяснения и действие после. «Машинка T» (свой вид generic)
   оставлена: она показывает, какой тип TypeScript подставит вместо T. Задания практики и домашнее задание прежние.
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка»): каждая тема строится от знакомого (подпись функции из TS #1,
   filter из JS #12, any из TS #1, extends из TS #2, копия из JS #13), вторая разминка про Record<…> (угловые скобки уже знакомы),
   «без кода» про коробку: что достанем, говорит подпись; keyof показан на map (sort в курсе не проходили).
   24.12: шаг 6 практики тоже на map (column вместо sortBy): sort с функцией сравнения в курсе не проходили.
   01.01: вместо «Печатаем код» проект урока «Умный список», домашнее теперь «Приют для животных», 7 шагов и бонус (docs/PRACTICE.md).
   В практике Omit стал шагом 7, группировка шагом 8 «если успели»: словарь с массивами раньше в курсе не встречался. */
(() => {
  const SIG = 'function first<T>(items: T[]): T | undefined {\n  return items[0];\n}';
  const CALLS = [
    { call: 'first([10, 20, 30])', T: 'number', arg: 'number[]', res: 'number | undefined', val: '10', say: 'Массив чисел: TS подставил `T = number`. Результат число или undefined, если массив пуст.' },
    { call: 'first(["Чай", "Кофе"])', T: 'string', arg: 'string[]', res: 'string | undefined', val: '"Чай"', say: 'Та же функция, другой тип: `T = string`. После `?.` можно `.toUpperCase()`, а `.toFixed()` нельзя.' },
    { call: 'first(products)', T: 'Product', arg: 'Product[]', res: 'Product | undefined', val: '{ id: 1, title: "Uno", … }', say: 'Массив товаров: `T = Product`. После `?.` редактор подсказывает поля товара.' },
    { call: 'first([])', T: 'never', arg: 'never[]', res: 'undefined', val: 'undefined', say: 'Пустой массив: элементов нет, поэтому `T = never` («никакой»). Результат `undefined`, для этого в ответе `| undefined`.' },
  ];

  window.LESSON = {
    track: 'ts', n: 4, title: 'Функции, колбэки и дженерики', standard: 2,
    methods: ['void', 'Partial', 'Pick', 'Omit', 'keyof', 'extends'],
    materials: {
      joint: { title: 'Практика: утилиты каталога', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Дополнительно: помощники для задач', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: приют для животных', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Приют для животных»

Пишем помощников для приюта: подписи к питомцам, списки имён, анкета нового питомца и отметка «нашёл дом». Одни и те же функции работают и с питомцами, и с людьми.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• тип функции PetLabel и подпись к питомцу;
• функция с колбэком, которая печатает таблички (void);
• имена через запятую для любых объектов с полем name (extends);
• список без лишних: дженерик <T> вместе с колбэком;
• значения нужных полей через keyof;
• анкета нового питомца без id и home (Omit);
• питомец нашёл дом: изменить часть полей (Partial) без мутаций.

В шагах написано, какой нужен результат, а код вы пишете сами. В конце есть бонус по желанию: первые элементы списка, свой map, удаление по id и карточка через Pick.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать тип функции', 'fntype', '`(p: number) => string` описывает функцию, без результата `void`'],
        ['Описать тип колбэка в своей функции', 'callback', 'Тип колбэка `(p: Product) => boolean` подсказывает поля p'],
        ['Написать функцию для любого типа через дженерик', 'generic', '`<T>` переменная для типа: TypeScript подставит её сам'],
        ['Ограничить дженерик нужным полем', 'extends', '`T extends { id: number }`: у T есть id; `keyof T`: имена полей'],
        ['Собрать новый тип из готового', 'utility', '`Omit` убирает поля, `Pick` берёт нужные, `Partial` делает все с `?`'],
      ],
    },
    end: {
      next: 'классы и ООП: корзина как класс и первое знакомство с внедрением зависимостей.',
    },

    // «Без кода» (шаблон движка scene): действие одно («достать первую вещь»), что окажется в руке, говорит подпись коробки.
    // Это ровно first<T>(items: T[]): T: коробка это массив T[], подпись это T, вещь в руке это результат
    scene: {
      main: {
        steps: [
          { art: 'box', label: 'Коробка «Книги»', tag: 'КНИГИ', inside: 'books', alone: true, center: true, taken: 0, hold: 'первая', say: 'Достаём первую вещь из коробки с подписью «Книги». Ещё не заглянув, знаем: будет книга. Так сказано на коробке.' },
          { art: 'box', label: 'Коробка «Чашки»', tag: 'ЧАШКИ', inside: 'cups', alone: true, center: true, taken: 0, hold: 'первая', say: 'Действие то же, коробка другая. Из коробки «Чашки» достанем чашку: что окажется в руке, говорит подпись.' },
          { art: 'editor', label: 'В TypeScript', lines: ['first([10, 20]);', 'first(["Чай"])?.toFixed(1);'], bad: [2, 16, 23], tip: 'это строка: нет toFixed', say: 'Функция first достаёт первый элемент массива. Дали числа, вернёт число. Дали строки, вернёт строку, а у строки нет toFixed.' },
        ],
        sum: 'Дженерик: одна функция для любого типа, тип берётся из аргумента.',
        term: 'generic — обобщённый тип',
      },
    },

    views: {
      // Дженерик-машинка: какой тип TS подставит вместо T
      generic(s, st, h) {
        const i = Math.max(0, Math.min(st.pick || 0, CALLS.length - 1)), c = CALLS[i];
        return '<div class="gn-wrap"><div class="gn-picks"><div class="caps">Вызов</div>' + CALLS.map((x, k) => '<button class="conv-pick ' + (k === i ? 'on' : '') + '" data-action="conv" data-value="' + k + '">' + h.hlJS(x.call) + '</button>').join('') + '</div>'
          + '<div class="gn-stage">' + h.codeWindow(SIG, { caption: 'utils.ts' })
          + '<div class="gn-flow"><div class="gn-box"><span class="caps">аргумент</span><code>' + h.hlJS(c.arg) + '</code></div><b>→</b><div class="gn-box t"><span class="caps">T =</span><code>' + h.hlJS(c.T) + '</code></div><b>→</b><div class="gn-box"><span class="caps">результат</span><code>' + h.hlJS(c.res) + '</code></div></div>'
          + '<div class="gn-sig">' + h.inlineCode('first<' + c.T + '>(items: ' + c.arg + '): ' + c.res) + '</div><div class="gn-val">вернёт: ' + h.hlJS(c.val) + '</div><div class="mem-step">' + h.rich(c.say) + '</div></div></div>';
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      fn: {
        prompt: 'что скажет TS?', cols: 2,
        items: [
          ['function som(p: number): string {\n  return p + " сом";\n}', 'всё верно', 'boolean', 'Что скажет TS?', 'Обещали строку, вернули строку. Так вы писали в TS #1.'],
          ['function som(p: number): string {\n  return p * 2;\n}', 'ошибка', 'error', 'Что скажет TS?', 'Обещали строку, а `p * 2` это число.'],
          ['type Format = (p: number) => string;\nconst som: Format = (p) => p * 2;', 'ошибка', 'error', 'Что скажет TS?', 'То же обещание, только записано отдельно: вернуть строку. Вернули число.'],
          ['function log(s: string): void {\n  console.log(s);\n}', 'всё верно', 'boolean', 'Что скажет TS?', '`void` значит «ничего не возвращает»: функция только печатает.'],
        ],
      },
      gen: {
        prompt: 'какой тип вернёт вызов?', cols: 2,
        items: [
          ['first([10, 20])', 'number | undefined', 'number', 'Какой тип?', 'Массив чисел: T стал number.'],
          ['first(["Чай", "Кофе"])', 'string | undefined', 'string', 'Какой тип?', 'Массив строк: T стал string.'],
          ['first(products)', 'Product | undefined', 'array', 'Какой тип?', 'Массив товаров: T стал Product.'],
          ['// firstAny(items: any[]): any\nfirstAny(products)', 'any ⚠', 'undefined', 'Какой тип?', 'Без дженерика тип потерян: any.'],
        ],
      },
      util: {
        prompt: 'какой тип получится?', cols: 2,
        items: [
          ['Omit<Product, "id">', '{ title; price }', 'array', 'Какой тип?', 'Omit (пропустить) убрал поле id.'],
          ['Pick<Product, "id" | "title">', '{ id; title }', 'array', 'Какой тип?', 'Pick (выбрать) взял только id и title.'],
          ['Partial<Product>', 'все поля с ?', 'array', 'Какой тип?', 'Partial (частичный) сделал все поля необязательными.'],
          ['Omit<Product, "id" | "price">', '{ title }', 'array', 'Какой тип?', 'Omit убрал два поля: id и price.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: функции, колбэки и дженерики. Тип функции описывает, что она принимает и что возвращает. Дженерик это переменная для типа: одна функция работает с числами, строками и товарами и не теряет тип.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.', type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Слово «дженерик» звучит страшно, на деле это переменная для типа. Каждую тему начинайте с того, что класс уже писал: подпись функции из TS #1, filter из JS #12.' },
      { self: 'Разминка по уроку JS #12: в filter передают функцию-колбэк. filter вызывает её для каждого товара, а она отвечает true или false.\n\nСегодня научимся описывать тип таких функций.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>колбэк</em>', lead: 'Урок JS #12: filter.', minutes: 2,
        code: 'const cheap = products.filter((p) => p.price < 1000);', question: 'Что такое (p) => p.price < 1000?', choices: ['Переменная', 'Функция-колбэк, которая возвращает true или false', 'Массив', 'Условие if'], correct: 1,
        explain: 'Это функция, которую filter вызывает для каждого товара. Сегодня научимся описывать тип таких функций.', notes: 'Голосование. После ответа спросите: «что колбэк получает и что возвращает?» Нужен ответ: получает товар, возвращает true или false.' },
      { self: 'Разминка по уроку TS #2: `Record<string, number>` это словарь, где ключи строки, а значения числа. Записать в него строку нельзя.\n\nТипы в угловых скобках вы уже писали. Сегодня напишем свои функции с угловыми скобками.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>Record</em>', lead: 'Урок TS #2: словарь.', minutes: 2,
        code: 'const stock: Record<string, number> = { tea: 5 };\nstock.coffee = "мало";', question: 'Что скажет TS?', choices: ['Ошибка: значения в словаре только числа', 'Всё хорошо: coffee это новый ключ', 'Ошибка: ключа coffee нет', 'Ошибка только при запуске'], correct: 0,
        explain: 'В угловых скобках Record получил два типа: ключ `string` и значение `number`. Новый ключ можно, строку вместо числа нельзя. Сегодня напишем свои функции с угловыми скобками.', notes: 'Голосование. Кто выбрал «ключа нет»: в Record<string, …> подходит любой ключ-строка. Мостик к теме: «в угловых скобках передают тип; сегодня так же сделаем свою функцию».' },

      // ── без кода
      { self: 'Дженерик это одна функция для разных типов. Что она вернёт, TypeScript узнаёт по аргументу.\n\nТак же с коробками: достаём первую вещь одинаково, а что окажется в руке, говорит подпись на коробке.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Дженерик: одна функция <em>для любого типа</em>', lead: 'Что вернётся, зависит от того, что дали.', minutes: 2,
        notes: 'Без кода. Спросите на первом шаге: «что я достану из коробки „Книги“?» Класс отвечает до того, как вы откроете фразу. Коробка это массив, подпись это тип элементов, вещь в руке это результат first. На третьем шаге: TypeScript так же «читает подпись» массива.' },

      // ── тема 1: тип функции
      { self: 'Функция обещает тип результата. В первых двух карточках запись из TS #1, в третьей то же обещание записано отдельно, в четвёртой новое слово void. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'fn', tag: 'как думаете', section: 'Функции', title: 'Что скажет <em>TypeScript</em>?', lead: 'Функция сдержала обещание?', minutes: 2,
        notes: 'На каждой карточке один вопрос: «вернули то, что обещали?» Третья карточка новая: пусть догадаются, что после => стоит тип результата. На четвёртой спросите, что может значить void.' },
      { self: 'В TS #1 типы писали прямо в функции: `function som(price: number): string`. Тип функции можно записать отдельно: `(price: number) => string`. Слева в скобках то, что функция получает, после `=>` то, что вернёт.\n\nПеременная `usd` объявлена с этим типом, поэтому TypeScript знает, что `p` число, и проверяет результат: функция `bad` вернула число вместо строки.\n\n`void` значит «ничего не возвращает»: функция только печатает, как `forEach`.', id: 'fntype', focus: [[1, 7], [8, 9], [11, 13]], type: 'theory', tag: 'тема 1 из 5', section: 'Функции', title: 'Тип <em>функции</em>', lead: 'Получает → возвращает.', minutes: 3,
        file: 'main.ts', code: '// TS #1: типы прямо в функции\nfunction som(price: number): string {\n  return price + " сом";\n}\n\n// тип функции отдельно: получает число, отдаёт строку\ntype PriceFormatter = (price: number) => string;\nconst usd: PriceFormatter = (p) => "$" + (p / 89).toFixed(2);\nconst bad: PriceFormatter = (p) => p * 2;   // ✗ число\n\n// функция без результата\nfunction logTitle(title: string): void {\n  console.log("Товар: " + title);\n}',
        items: [['Тип отдельно', '`(price: number) => string`: обещание из TS #1 отдельно.', 'function type — тип функции'], ['Параметр p', 'TS берёт тип из `PriceFormatter`: p число.', 'contextual typing — тип из контекста'], ['void', 'Ничего не возвращает.', 'void — «пусто»']],
        notes: 'Шаг 1: поставьте рядом две записи, function som и PriceFormatter, и покажите, что обещание одно. Спросите: «зачем писать тип отдельно?» Ответ: один тип для нескольких функций (сом, доллар) и для колбэков, это следующая тема. Шаг 2: наведите в VS Code на p; 89 в usd это курс: столько сомов за доллар. Шаг 3: void как forEach из JS #12.' },
      { self: 'Проверьте себя: как описать тип функции «принимает число, возвращает строку»?', type: 'quiz', vote: true, tag: 'проверка', section: 'Функции', title: 'Как записать <em>тип функции</em>?', lead: 'Принимает число, возвращает строку.', minutes: 2,
        question: 'Как описать тип функции «принимает число, возвращает строку»?', choices: ['type F = (price: number) => string;', 'type F = (price: number): string;', 'type F = function(number): string;', 'type F = number => string;'], correct: 0,
        explain: 'Тип функции пишут стрелкой: параметры в скобках, тип результата после `=>`.', notes: 'Голосование. Частая путаница: двоеточие перед результатом пишут в самой функции, стрелку в типе.' },

      // ── тема 2: колбэк
      { self: 'Проверьте себя до объяснения: в колбэке filter опечатка titel вместо title. Что скажет TypeScript?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Колбэки', title: 'Заметит ли <em>опечатку</em>?', lead: 'products: Product[]. Урок JS #12: filter.', minutes: 2,
        code: 'products.filter((p) => p.titel === "Uno");', question: 'Что скажет TS?', choices: ['Ошибка: у Product нет поля titel', 'Всё хорошо', 'Вернёт пустой массив', 'Ошибка только при запуске'], correct: 0,
        explain: 'TypeScript знает, что `p` это Product: у `filter` описан тип колбэка. Сейчас опишем такой колбэк в своей функции.', notes: 'Голосование до объяснения. «Вернёт пустой массив» так и было бы в JS. Спросите: «откуда TS знает, что p это товар? Мы же тип не писали».' },
      { self: 'Колбэк это функция, которую передают в другую функцию. Его тип пишут как тип функции из темы 1: `test: (p: Product) => boolean`. Видно, что колбэк получит товар и должен ответить true или false.\n\nВызывает колбэк сама функция: `test(p)` для каждого товара. Так же устроен filter.\n\nПри вызове `countBy` TypeScript знает, что `p` это Product, и проверяет ответ: строка вместо boolean будет ошибкой.', id: 'callback', focus: [[1, 4], [5, 10], [12, 13]], type: 'theory', tag: 'тема 2 из 5', section: 'Колбэки', title: 'Колбэк <em>в параметре</em>', lead: 'Функция, которая принимает функцию.', minutes: 3,
        file: 'main.ts', code: 'function countBy(\n  items: Product[],\n  test: (p: Product) => boolean,\n): number {\n  let count = 0;\n  for (const p of items) {\n    if (test(p)) count++;\n  }\n  return count;\n}\n\ncountBy(products, (p) => p.price < 1000);   // 1: только Uno\ncountBy(products, (p) => p.title);          // ✗ не boolean',
        items: [['Тип колбэка', '`(p: Product) => boolean`: получит товар, ответит да или нет.', 'callback — колбэк'], ['test(p)', 'countBy вызывает его для каждого товара.', 'call — вызов'], ['Проверка', 'p это Product. Вернули строку: ошибка.', 'inference — вывод типа']],
        notes: 'Шаг 2 самый трудный: пройдите цикл руками на двух товарах (Uno 900, Монополия 2500): test вернул true, count стал 1; false, остался 1. Спросите: «кто вызывает стрелку, которую мы передали?»' },
      { self: 'Попробуйте сами: filterBy оставляет товары, которые подходят под условие. Что получает колбэк и что он возвращает?', type: 'try', tag: 'пропуски', section: 'Колбэки', title: 'Опишите <em>колбэк</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// filterBy: оставить товары,\n// которые подходят под условие']], file: 'main.ts', task: 'Что вписать вместо двух ___?',
        how: 'function filterBy(\n  items: Product[],\n  test: (p: ___) => ___,\n): Product[] {\n  return items.filter(test);\n}',
        answer: 'function filterBy(\n  items: Product[],\n  test: (p: Product) => boolean,\n): Product[] {\n  return items.filter(test);\n}',
        lines: [['(p: Product)', 'колбэк получает один товар.'], ['=> boolean', 'и отвечает: подходит или нет.']],
        notes: 'Доп. вопрос: «а колбэк для map что вернёт?» Новое значение любого типа: число, строку. Это подводка к дженерикам.' },

      // ── тема 3: дженерики
      { self: 'Новая запись: функция first с угловыми скобками `<T>`. Она возвращает первый элемент массива. Какой тип вернёт каждый вызов? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'gen', tag: 'как думаете', section: 'Дженерики', title: 'Какой тип <em>вернёт вызов</em>?', lead: 'function first&lt;T&gt;(items: T[]): T | undefined', minutes: 2,
        notes: 'Подсказка классу: «T как пустая подпись на коробке, её заполнят при вызове». Последняя карточка: firstAny теряет тип, сравните с первыми тремя.' },
      { self: 'В TS #1 был `any`: функция принимает что угодно, но TypeScript перестаёт проверять. Опечатку `titel` никто не заметил.\n\nДженерик это переменная для типа. В угловых скобках `<T>` перед круглыми объявляют её. `T[]` значит массив таких, `T | undefined` один такой или ничего, если массив пуст.\n\nПри вызове TypeScript смотрит на аргумент и сам подставляет T: дали товары, получили товар, и опечатку видно.', id: 'generic', focus: [[1, 5], [7, 10], [11, 13]], type: 'theory', tag: 'тема 3 из 5', section: 'Дженерики', title: 'Дженерик: <em>переменная для типа</em>', lead: 'Любой тип без потерь.', minutes: 3,
        file: 'utils.ts', code: '// any: одна функция, но тип потерян\nfunction firstAny(items: any[]): any {\n  return items[0];\n}\nfirstAny(products).titel;      // TS молчит ✗\n\n// дженерик: T это переменная для типа\nfunction first<T>(items: T[]): T | undefined {\n  return items[0];\n}\nfirst(products)?.title;        // T = Product ✓\nfirst([10, 20])?.toFixed(1);   // T = number ✓\nfirst(products)?.titel;        // ✗ у Product нет titel',
        items: [['any', 'Проверка выключена: опечатку не видно.', 'any — без проверки'], ['<T>', 'Переменная T. `T[]` массив таких, `T | undefined` один или пусто.', 'generic — обобщённый тип'], ['Подставляется сам', 'Дали товары: T = Product.', 'inference — вывод типа']],
        notes: 'Шаг 1: покажите, что с any VS Code не подсказывает поля. Шаг 2: «T как пустая подпись на коробке». Шаг 3: наведите в VS Code на first в каждом вызове. Record<string, number> из разминки тоже дженерик, только типы в него передали руками.' },
      { self: 'Машинка T: выберите вызов и посмотрите, какой тип TypeScript подставит вместо T.', type: 'generic', tag: 'машинка T', section: 'Дженерики', title: 'Чему равно <em>T</em>?', lead: 'Одна функция, разные вызовы.', minutes: 2, optional: true,
        notes: 'Показывается, если осталось время. На каждом вызове спросите: «что будет T?» Покажите в VS Code: наведите на first в каждом вызове.' },
      { self: 'Проверьте себя: нужно ли писать тип в угловых скобках при вызове `first([1, 2])`?', type: 'quiz', vote: true, tag: 'проверка', section: 'Дженерики', title: 'Писать <em>first&lt;number&gt;</em>?', lead: 'Вызов first([1, 2])', minutes: 1,
        question: 'Нужно ли писать first<number>([1, 2])?', choices: ['Нет, TS выведет T = number сам', 'Да, всегда', 'Да, иначе будет any', 'Нельзя: будет ошибка'], correct: 0,
        explain: 'TypeScript смотрит на аргумент и подставляет T сам. Писать `first<number>` можно, но обычно не нужно.', notes: 'Голосование. Кто выбрал «иначе any»: any получается только там, где мы сами его написали.' },

      // ── тема 4: ограничение T
      { self: 'Проверьте себя до объяснения: универсальный поиск по id. Что скажет TypeScript на `i.id`?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Ограничения', title: 'Знает ли TS <em>про id</em>?', lead: 'Про T ничего не известно.', minutes: 2,
        code: 'function byId<T>(items: T[], id: number) {\n  return items.find((i) => i.id === id);\n}', question: 'Что скажет TS?', choices: ['Ошибка: у T нет поля id', 'Всё хорошо', 'Вернёт undefined', 'Ошибка только при запуске'], correct: 0,
        explain: 'Про T TypeScript ничего не знает: это может быть и число. Поэтому поле id брать нельзя.', notes: 'Голосование до объяснения. Подведите: «как пообещать TypeScript, что у T есть id?»' },
      { self: 'В TS #2 `Admin extends User` значило: у Admin есть все поля User. `T extends { id: number }` значит то же: T любой тип, но с полем id. Теперь `item.id` можно.\n\nПри вызове TypeScript проверяет обещание: у товара и у пользователя id есть, у числа нет.\n\n`keyof T` это имена полей T, как литеральные типы из TS #3: `"id" | "title" | "price"`. Функция column берёт одно поле у всех товаров, опечатку в имени поля видно сразу.', id: 'extends', focus: [[1, 3], [4, 6], [8, 13]], type: 'theory', tag: 'тема 4 из 5', section: 'Ограничения', title: 'Ограничить <em>T</em>', lead: 'У T должно быть поле.', minutes: 3,
        file: 'utils.ts', code: 'function findById<T extends { id: number }>(items: T[], id: number) {\n  return items.find((item) => item.id === id);\n}\nfindById(products, 2);   // ✓ у товара есть id\nfindById(users, 5);      // ✓ у пользователя тоже\nfindById([1, 2], 1);     // ✗ у числа нет id\n\n// keyof T: только имена полей T\nfunction column<T>(items: T[], key: keyof T) {\n  return items.map((item) => item[key]);\n}\ncolumn(products, "title");   // ["Uno", "Монополия"]\ncolumn(products, "titel");   // ✗ нет такого поля',
        items: [['T extends {…}', 'Как `Admin extends User`: у T есть id.', 'generic constraint — ограничение'], ['При вызове', 'Товары и пользователи подходят, числа нет.', 'type check — проверка'], ['keyof T', 'Имена полей товара: `"id" | "title" | "price"`.', 'keyof — ключи типа']],
        notes: 'Шаг 1: напишите на доске рядом Admin extends User и T extends { id: number }. Шаг 3: в VS Code наберите column(products, " и покажите подсказку с именами полей. На практике column напишут сами: тот же keyof.' },
      { self: 'Попробуйте сами: пообещайте TypeScript, что у T есть числовое поле id.', type: 'try', tag: 'пропуски', section: 'Ограничения', title: 'Ограничьте <em>T</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// найти по id в любом массиве объектов с id']], file: 'utils.ts', task: 'Что вписать после extends?',
        how: 'function byId<T extends ___>(items: T[], id: number) {\n  return items.find((i) => i.id === id);\n}',
        answer: 'function byId<T extends { id: number }>(items: T[], id: number) {\n  return items.find((i) => i.id === id);\n}',
        lines: [['{ id: number }', 'обещание: у T есть числовое поле id.']],
        notes: 'Доп. вопрос: «что скажет TS на byId(["a"], 1)?» Ошибка: у строки нет id.' },

      // ── тема 5: служебные типы
      { self: 'Служебные типы собирают новый тип из готового. Product: id, title, price. Какой тип получится? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'util', tag: 'как думаете', section: 'Служебные типы', title: 'Какой тип <em>получится</em>?', lead: 'Product: id, title, price.', minutes: 2,
        notes: 'Пусть догадаются по английским словам: omit пропустить, pick выбрать, partial частичный.' },
      { self: 'Новый тип можно собрать из готового, не переписывая поля руками.\n\n`Omit<Product, "id">` это Product без поля id: форма нового товара, id у него появится после сохранения.\n\n`Pick<Product, "id" | "title">` берёт только названные поля: строка выпадающего списка.\n\n`Partial<Product>` делает все поля необязательными. Так пишут изменения: функция `update` получает только те поля, что поменялись, и возвращает копию, как `{ ...obj }` в JS #13.', id: 'utility', focus: [[3, 4], [5, 6], [7, 13]], type: 'theory', tag: 'тема 5 из 5', section: 'Служебные типы', title: 'Omit, Pick, <em>Partial</em>', lead: 'Новый тип из готового.', minutes: 3,
        file: 'types.ts', code: 'interface Product { id: number; title: string; price: number }\n\n// форма «Новый товар»: id появится после сохранения\ntype ProductForm = Omit<Product, "id">;         // { title; price }\n// выпадающий список: только id и название\ntype Option = Pick<Product, "id" | "title">;    // { id; title }\n// изменения: любые поля, можно одно\ntype ProductPatch = Partial<Product>;           // все поля с ?\n\nfunction update(p: Product, changes: ProductPatch): Product {\n  return { ...p, ...changes };\n}\nupdate(uno, { price: 500 });   // новый объект, цена 500',
        items: [['Omit', 'Без названных полей: у нового товара нет id.', 'Omit — убрать'], ['Pick', 'Только названные поля: id и название.', 'Pick — выбрать'], ['Partial', 'Все поля с `?`: меняем только нужные.', 'Partial — частичный']],
        notes: 'Спросите: «а если в Product добавят поле color?» Форма и Partial получат его сами, второй интерфейс руками переписывать не нужно. Readonly<T> делает все поля только для чтения, Required обратный Partial: можно упомянуть устно.' },
      { self: 'Проверьте себя: какой тип нужен для формы создания товара, где id ещё нет?', type: 'quiz', vote: true, tag: 'проверка', section: 'Служебные типы', title: 'Тип для <em>формы создания</em>', lead: 'Product: id, title, price. id ещё нет.', minutes: 2,
        question: 'Какой тип у формы создания товара без id?', choices: ['Omit<Product, "id">', 'Pick<Product, "id">', 'Partial<Product>', 'Product'], correct: 0,
        explain: 'Omit убирает поле id: в форме остаются title и price. Partial тоже пропустит форму без id, но и без названия тоже.', notes: 'Голосование. Кто выбрал Partial: тогда форму можно отправить пустой. Подведите к практике: утилиты каталога.' },

      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки, потом исправляем.', minutes: 3,
        notes: 'Особенно частая: забыли <T> перед скобками.' },
      { type: 'type', project: 'Умный список', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Умный список»</em>', lead: 'Печатаете код и сразу видите, во что играть и что есть вечером.', minutes: 14, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Спросите: «чему равно T, когда открыли вкладку „Еда“?» Ответ: Food. Кто закончил, пусть добавит вкладку «Фильмы»: showList менять не придётся.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>утилиты каталога</em>', lead: 'first, filterBy, column для любых массивов.', minutes: 16,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Шаг 8 (группировка) для тех, кто успел. Спрашивайте: «что здесь T?», «что вернёт колбэк?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Домашка: приют для животных.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: помощники для задач. findById, Partial и Pick на списке задач.\n\nПосле каждого шага запускайте npm run check: 0 ошибок.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>помощники для задач</em>', lead: 'findById, Partial и Pick на списке задач.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «что здесь T?» Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Нет <T>', problem: 'Хотели универсальную функцию first, а TS пишет: «Cannot find name \'T\'».', ask: 'Где объявляют параметр-тип?', bad: 'function first(items: T[]): T {\n  return items[0];\n}\n// Cannot find name \'T\'', good: 'function first<T>(items: T[]): T | undefined {\n  return items[0];\n}', why: 'Параметр-тип объявляют в угловых скобках перед круглыми.' },
      { title: 'any вместо дженерика', problem: 'Опечатка titel прошла без единого предупреждения.', ask: 'Почему TS ничего не заметил?', bad: 'function last(items: any[]): any { … }\nlast(products).titel;   // молчит', good: 'function last<T>(items: T[]): T | undefined { … }', why: 'any теряет тип: опечатки не видно.' },
      { title: 'Поле, которого нет у T', problem: 'Хотели найти элемент по id, а TS пишет: «Property \'id\' does not exist on type \'T\'».', ask: 'Как пообещать TS, что у T есть id?', bad: 'function byId<T>(items: T[], id: number) {\n  return items.find((i) => i.id === id);\n}\n// Property \'id\' does not exist on type \'T\'', good: 'function byId<T extends { id: number }>(…)', why: 'Про T ничего не известно. extends обещает, что поле id есть.' },
      { title: 'Колбэк возвращает не то', problem: 'Хотели посчитать товары по условию, а TS ругается на колбэк.', ask: 'Что должен возвращать колбэк?', bad: 'countBy(products, (p) => p.title);\n// string → boolean ✗', good: 'countBy(products, (p) => p.title === "Uno");', why: 'Тип колбэка требует boolean.' },
      { title: 'Нет такого поля', problem: 'Хотели вывести цены, а TS пишет: «Argument of type \'"prise"\' is not assignable to parameter of type \'keyof Product\'».', ask: 'Какие строки пропускает keyof Product?', bad: 'column(products, "prise");\n// not assignable to keyof Product', good: 'column(products, "price");', why: '`keyof Product` это только имена полей: `"id" | "title" | "price"`. Опечатку видно до запуска.' },
      { title: 'Omit с опечаткой', problem: 'Хотели форму без поля id, а id в ней остался.', ask: 'Что не так в ключе для Omit?', bad: 'type Form = Omit<Product, "ID">;\n// id останется!', good: 'type Form = Omit<Product, "id">;', why: 'Omit не проверяет, что ключ существует. Регистр важен.' },
    ],

    practice: {
      joint: {
        title: 'Утилиты каталога', files: 'src/main.ts',
        tasks: [
          ['Формат цены', 'type PriceFormatter', 'НОВОЕ: тип функции'],
          ['Вывести товар', '(): void', 'НОВОЕ: void'],
          ['Посчитать', 'test: (p) => boolean', 'колбэк'],
          ['Первый', 'first<T>', 'НОВОЕ: дженерик'],
          ['Отобрать', 'filterBy<T>', 'дженерик + колбэк'],
          ['Столбец', 'key: keyof T', 'НОВОЕ: keyof'],
          ['Новый товар', 'Omit<Product, "id">', 'НОВОЕ: Omit'],
          ['Группировать', 'Record<string, T[]>', 'если успели'],
        ],
      },
      solo: {
        title: 'Помощники для задач', files: 'src/main.ts',
        tasks: [
          ['Проверка', 'type Check', 'тип функции'],
          ['Печать', 'void', 'void'],
          ['Последний', 'last<T>', 'дженерик'],
          ['По id', 'T extends { id }', 'ограничение'],
          ['Пользователь', 'findById(users)', 'тот же код'],
          ['Обновить', 'Partial<Task>', 'служебный тип'],
          ['Превью', 'Pick<Task, …>', 'служебный тип'],
          ['Сколько', 'countBy<T>', 'дженерик + колбэк'],
        ],
      },
    },

    glossary: [
      ['Тип функции', 'function type', '«тип функции»', '(p: number) => string'],
      ['Без результата', 'void', '«войд»', '(): void'],
      ['Колбэк', 'callback', '«колбэк»', 'test: (p) => boolean'],
      ['Дженерик', 'generic', '«дженерик»', 'first<T>'],
      ['Параметр-тип', 'type parameter', '«тип-параметр», «T»', '<T>'],
      ['Ограничение', 'constraint', '«констрейнт»', 'T extends { id: number }'],
      ['Ключи типа', 'keyof', '«кейоф»', 'keyof Product'],
      ['Частичный', 'Partial', '«паршл»', 'Partial<Product>'],
      ['Выбрать поля', 'Pick', '«пик»', 'Pick<Product, "title">'],
      ['Без полей', 'Omit', '«омит»', 'Omit<Product, "id">'],
      ['Обязательные', 'Required', '«риквайред»', 'Required<User>'],
      ['Обещание', 'Promise<T>', '«промис оф ти»', 'Promise<Product[]>'],
      ['Служебные типы', 'utility types', '«ютилити тайпс»', 'Partial · Pick · Omit'],
      ['Вывод аргумента типа', 'type inference', '«выводится»', 'first([1]) → number'],
    ],

    summary: [
      ['Тип функции', 'function type', ['`(price: number) => string`.', '`void`: ничего не возвращает.', 'Тип параметра колбэка выводится сам.']],
      ['Колбэки', 'callbacks', ['`test: (p: Product) => boolean`.', 'Функция сама вызывает `test(p)`.', 'Не тот результат: ошибка.']],
      ['Дженерики', '<T>', ['`function first<T>(items: T[]): T | undefined`.', 'T подставляется при вызове.', 'any теряет тип, T сохраняет.']],
      ['Ограничения', 'extends · keyof', ['`T extends { id: number }`: у T есть id.', '`key: keyof T`: только имена полей.', 'Массив сложного типа со скобками: `(string | number)[]`.']],
      ['Служебные типы', 'utility types', ['`Partial<T>`: все поля с ?.', '`Pick<T, "a">`: только a.', '`Omit<T, "id">`: без id.']],
      ['Готовые дженерики', 'built-in', ['`Array<T>` то же, что `T[]`.', '`Promise<T>` у async-функций.', '`Record<K, V>`: словарь.']],
    ],
    exceptions: [
      '`<T>` объявляют до круглых скобок: `first<T>(…)`.',
      'Без `extends` у T нельзя брать поля.',
      'any теряет тип, дженерик сохраняет.',
      'Колбэк в filter должен вернуть boolean.',
      '`keyof T` пропускает только имена полей: опечатку в имени видно сразу.',
      'Omit не проверяет имя ключа: `Omit<Product, "ID">` оставит id.',
      '`Partial<T>` делает необязательными ВСЕ поля.',
      'Тип функции пишут через `=>`, а не `:` перед результатом.',
      'async-функция всегда возвращает `Promise<…>`.',
      'Дженерик выводится сам: `first<number>([1])` писать не нужно.',
    ],
  };
})();
