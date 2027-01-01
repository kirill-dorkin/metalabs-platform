/* TypeScript #2. Объекты: type и interface
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0 (Кирилл: «каждая презентация минимум
   такого же качества»): цели и главное для итога, две разминки голосованием, «без кода» шаблоном движка, у каждой темы вопрос
   до объяснения и действие после, «компилятор» шаблоном вместо своего вида. Задания практики и домашнее задание прежние.
   23.12 (Кирилл: «темы понятно разбирались даже для новичка… особенно на этапе объяснения с картинкой»): «без кода» на бланке
   заказа (как анкета из JS #11), тема type и extends перед Record (Record<ProductId, number> опирается на type), код тем
   настоящий и проверен tsc, у каждой темы 3 минуты разбора. */
(() => {
  window.LESSON = {
    track: 'ts', n: 2, title: 'Объекты: type и interface', standard: 2,
    methods: ['type', 'interface', '?', 'readonly', 'Product[]', 'Record', 'extends'],
    materials: {
      joint: { title: 'Практика: типы интернет-магазина', files: ['src/main.ts', 'src/types.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Дополнительно: библиотека', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: рейсы автовокзала', files: ['src/main.ts', 'src/types.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Рейсы автовокзала»

Описываем типами рейсы автовокзала: города, расписание, ночной рейс и свободные места. Составляем строку для табло и ищем рейс, на который хватает денег.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Типы пишите в src/types.ts, код в src/main.ts под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• тип City и interface Trip, у которого два поля это города;
• номер рейса только для чтения (readonly), остановка необязательная (?);
• расписание: массив рейсов Trip[];
• строка для табло, с остановкой и без неё;
• поиск рейсов в город по деньгам пассажира;
• ночной рейс через extends;
• словарь свободных мест через Record.

У новых тем есть подсказка «Как», остальное вы пишете сами. В конце есть бонус по желанию: продажа билетов и касса.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать форму объекта через `interface`', 'interface', 'Поля без `?` обязательны, лишних полей объект не примет'],
        ['Сделать поле необязательным или только для чтения', 'mods', '`phone?` может отсутствовать, `readonly id` нельзя менять'],
        ['Описать массив объектов и вложенный тип', 'nested', '`Product[]` это массив товаров, поле может быть интерфейсом'],
        ['Описать новый тип через `type` и `extends`', 'type', '`type` даёт имя типу, `extends` добавляет поля к готовой форме'],
        ['Описать словарь через `Record`', 'record', '`Record<string, number>`: ключи строки, значения числа'],
      ],
    },
    end: {
      next: 'union и литеральные типы: статусы заказа, загрузка и ошибки без багов.',
    },

    // «Без кода» (шаблон движка scene): бланк заказа доставки, как анкета из JS #11. Пустой бланк это описание формы; заказ
    // без адреса и с текстом вместо телефона вернут; TypeScript так же подчёркивает объект без поля из interface
    scene: {
      main: {
        steps: [
          { art: 'form', big: true, title: 'ЗАКАЗ', rows: [['Имя', ''], ['Телефон', ''], ['Адрес', '']], label: 'Пустой бланк', say: 'Бланк доставки заранее говорит, какие поля заполнить: имя, телефон, адрес. Самих данных в нём ещё нет.' },
          { art: 'form', big: true, title: 'ЗАКАЗ', rows: [['Имя', 'Эмир'], ['Телефон', '0555 123 456'], ['Адрес', '']], bad: 3, note: 'пусто', label: 'Нет адреса', say: 'Адрес не заполнили. Оператор вернёт такой заказ: курьер не знает, куда ехать.' },
          { art: 'form', big: true, title: 'ЗАКАЗ', rows: [['Имя', 'Эмир'], ['Телефон', 'позвоню сам'], ['Адрес', 'Киевская 5']], bad: 2, note: 'не номер', label: 'Слова вместо цифр', say: 'В поле телефона слова вместо номера. Этот заказ тоже вернут: курьер не дозвонится.' },
          { art: 'editor', label: 'TypeScript', lines: ['const o: Order = {', '  name: "Эмир",', '  phone: "0555 123 456",', '};'], bad: [1, 6, 14], tip: 'нет поля address', say: 'interface Order это такой же бланк для объекта. Объект без address TypeScript подчеркнёт сразу.' },
        ],
        sum: 'interface описывает поля объекта и их типы, как бланк.',
        term: 'interface — описание формы объекта',
      },
    },
    // «Компилятор» (шаблон движка compile): объект и interface → что сказал TypeScript и что это значит → что уйдёт в браузер
    compile: {
      main: {
        from: 'main.ts', to: 'main.js', toLabel: 'в браузер', tool: 'TypeScript',
        cases: [
          { label: 'нет поля', src: 'interface Product {\n  id: number;\n  title: string;\n  price: number;\n}\nconst p: Product = { id: 2, title: "Шахматы" };', line: 6, code: 'TS2741', err: "Property 'price' is missing in type '{ id: number; title: string; }' but required in type 'Product'.",
            meaning: 'В объекте нет обязательного поля price.', out: 'const p = { id: 2, title: "Шахматы" };', say: 'В обычном JS цена была бы undefined, а сумма заказа NaN.' },
          { label: 'не тот тип', src: 'interface Product {\n  id: number;\n  title: string;\n  price: number;\n}\nconst p: Product = { id: 3, title: "Пазл", price: "650" };', line: 6, code: 'TS2322', err: "Type 'string' is not assignable to type 'number'.",
            meaning: 'Цена пришла строкой, а в форме она число.', out: 'const p = { id: 3, title: "Пазл", price: "650" };', say: 'В обычном JS "650" + 50 склеилось бы в "65050".' },
          { label: 'лишнее поле', src: 'interface Product {\n  id: number;\n  title: string;\n  price: number;\n}\nconst p: Product = { id: 4, title: "Мяч", price: 500, colour: "red" };', line: 6, code: 'TS2353', err: "Object literal may only specify known properties, and 'colour' does not exist in type 'Product'.",
            meaning: 'Поля colour в форме нет. Часто это опечатка.', out: 'const p = { id: 4, title: "Мяч", price: 500, colour: "red" };', say: 'В обычном JS лишнее поле молча осталось бы в объекте.' },
          { label: 'опечатка', src: 'interface Product {\n  id: number;\n  title: string;\n  price: number;\n}\nconst p: Product = { id: 5, titel: "Кубик", price: 300 };', line: 6, code: 'TS2561', err: "Object literal may only specify known properties, but 'titel' does not exist in type 'Product'. Did you mean to write 'title'?",
            meaning: 'Поля titel в форме нет. TypeScript подсказывает верное имя: title.', out: 'const p = { id: 5, titel: "Кубик", price: 300 };', say: 'В обычном JS p.title был бы undefined, и на витрине вышло бы «undefined».' },
          { label: 'всё верно', src: 'interface Product {\n  id: number;\n  title: string;\n  price: number;\n}\nconst p: Product = { id: 1, title: "Uno", price: 450 };', line: 0, code: '', err: '',
            meaning: 'Ошибок нет: все поля на месте и нужного типа.', out: 'const p = { id: 1, title: "Uno", price: 450 };', say: 'interface стёрт: в браузер уходит обычный объект.' },
        ],
      },
    },

    guess: {
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      iface: {
        prompt: 'подойдёт ли объект?', cols: 2,
        items: [
          ['const a: Product = {\n  id: 1, title: "Uno", price: 450\n};', 'подойдёт', 'boolean', 'Подойдёт под Product?', 'Все три поля на месте и нужного типа.'],
          ['const b: Product = {\n  id: 2, title: "Пазл"\n};', 'ошибка', 'error', 'Подойдёт под Product?', 'Нет поля price. Поля без знака вопроса обязательные.'],
          ['const c: Product = {\n  id: 3, title: "Мяч", price: "500"\n};', 'ошибка', 'error', 'Подойдёт под Product?', 'Цена строкой, а в форме она число.'],
          ['const d: Product = {\n  id: 4, title: "Кубик", price: 300, color: "red"\n};', 'ошибка', 'error', 'Подойдёт под Product?', 'Лишнее поле color: в форме его нет.'],
        ],
      },
      mods: {
        prompt: 'что скажет TS?', cols: 2,
        items: [
          ['u.name = "Эмир";', 'всё верно', 'boolean', 'Что скажет TS?', 'name обычное поле: его можно менять.'],
          ['u.id = 2;', 'ошибка', 'error', 'Что скажет TS?', 'id отмечен `readonly`: только для чтения.'],
          ['u.phone.length;', 'ошибка', 'error', 'Что скажет TS?', 'phone может отсутствовать. Сначала проверить, есть ли он.'],
          ['const v: User = {\n  id: 1, name: "Эмир"\n};', 'всё верно', 'boolean', 'Что скажет TS?', 'У phone знак вопроса: его можно не писать.'],
        ],
      },
      nested: {
        prompt: 'что подскажет VS Code?', cols: 3,
        items: [
          ['catalog.filter((p) => p.', 'id · title · price · category · tags', 'array', 'Что в подсказке?', 'TS знает, что p это Product, и показывает его поля.'],
          ['catalog[0].category.', 'id · name', 'array', 'Что в подсказке?', 'Поле category это Category: у неё id и name.'],
          ['catalog[0].tags', 'string[]', 'array', 'Какой тип?', 'tags это массив строк.'],
        ],
      },
      ext: {
        prompt: 'ошибка или нет?', cols: 2,
        items: [
          ['const pid: ProductId = 7;', 'всё верно', 'boolean', 'Ошибка или нет?', 'ProductId это другое имя для number. 7 число.'],
          ['const pid: ProductId = "a1";', 'ошибка', 'error', 'Ошибка или нет?', 'ProductId это number, а "a1" строка.'],
          ['admin.name', 'всё верно', 'boolean', 'Ошибка или нет?', 'Admin получил все поля User, и name тоже.'],
          ['const a: Admin = {\n  id: 1, name: "Айдай"\n};', 'ошибка', 'error', 'Ошибка или нет?', 'Нет поля role: Admin его добавил, и оно обязательное.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: объекты в TypeScript. В уроке JS #11 объект мог быть каким угодно. Теперь мы описываем его форму: какие поля есть и какого они типа, и TypeScript проверяет каждый объект.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.', type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов «вы сможете». Это главный навык TypeScript: в React так описывают props, на сервере данные запросов. План: разминка, пять тем, тест, перерыв, практика.' },
      { self: 'Разминка по уроку TS #1: у параметра функции нет типа. В строгом режиме это ошибка «implicitly has an any type».\n\nНо какой тип у items? Это массив товаров, у каждого id, название и цена. Сегодня научимся описывать такие объекты.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>тип параметра</em>', lead: 'Урок TS #1: функции.', minutes: 2,
        code: 'function total(items) {\n  return items.length;\n}', question: 'Что скажет TS в строгом режиме?', choices: ['Всё хорошо', 'items implicitly has an any type', 'length does not exist', 'Missing return'], correct: 1,
        explain: 'У параметра нужен тип. Но какой у items? Массив товаров, у каждого id, title, price. Сегодня научимся описывать такие объекты.', notes: 'Голосование с устройств. Спросите: «а как написать тип для товара?» Подведите к теме урока.' },
      { self: 'Разминка по уроку JS #11: свойства age у объекта нет. JavaScript вернул undefined и ничего не сказал.\n\nСегодня опишем форму объекта: TypeScript подскажет такую ошибку заранее, ещё в редакторе.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>объекты</em>', lead: 'Урок JS #11: свойства объекта.', minutes: 2,
        code: 'const user = { name: "Айдай" };\nconsole.log(user.age);', question: 'Что выведется?', choices: ['undefined', 'null', 'Ошибка', '0'], correct: 0,
        explain: 'Свойства age нет, JavaScript вернул undefined и промолчал. Сегодня опишем форму объекта: TypeScript скажет об этом заранее.', notes: 'Если ответили «Ошибка»: в JS нет ошибки, только undefined. Обе разминки про одно: форма объекта нигде не записана.' },

      // ── без кода
      { self: 'В уроке JS #11 объект был похож на анкету: у каждого значения подпись. Теперь сначала опишем сам бланк: какие поля в нём есть и что в них пишут.\n\nБланк заказа доставки: без адреса заказ вернут, со словами вместо номера телефона тоже. interface делает то же с объектом, а TypeScript проверяет его ещё в редакторе.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'interface проверяет <em>форму объекта</em>', lead: 'Бланк заказа говорит, какие поля нужны. interface говорит то же про объект.', minutes: 2,
        notes: 'Без кода. На первом шаге спросите: «есть ли в пустом бланке данные?» Нет, только поля: это и есть interface. На втором: «что будет с заказом без адреса?» Вернут. На третьем: «а если в телефоне слова?» Тоже вернут: в поле не то, что нужно. Последний шаг: TypeScript делает это с объектом, до запуска.' },

      // ── тема 1: interface
      { self: 'Это новая запись, её ещё не объясняли. Форма Product: id число, title строка, price число. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'iface', tag: 'как думаете', section: 'Форма', title: 'Подойдёт ли <em>объект</em>?', lead: 'Форма Product: id число, title строка, price число.', minutes: 2,
        notes: 'Не открывайте сразу: пусть 2–3 человека скажут версии. Особенно карточка с color: ученики удивляются, что лишнее поле это ошибка.' },
      { self: 'Слово `interface`, имя формы с большой буквы, в фигурных скобках поля и их типы через `;`. Это бланк: какие поля у объекта и что в них лежит.\n\nВ TS #1 вы писали `let price: number`. Здесь то же двоеточие, только тип свой: `const uno: Product`. TypeScript проверяет объект поле за полем: всех ли хватает, того ли они типа, нет ли лишних.\n\nВ функции `label(p: Product)` пишете `p.`, и VS Code показывает все поля. В JavaScript interface исчезает: это только описание.', id: 'interface', focus: [[1, 5], [7, 7], [9, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'Форма', title: 'interface: <em>форма объекта</em>', lead: 'Какие поля есть у объекта и какого они типа.', minutes: 3,
        file: 'types.ts', code: 'interface Product {\n  id: number;\n  title: string;\n  price: number;\n}\n\nconst uno: Product = { id: 1, title: "Uno", price: 450 };\n\nfunction label(p: Product): string {\n  return p.title + ": " + p.price + " сом";\n}',
        items: [['Форма', 'Имя с большой буквы, поля и их типы через `;`.', 'interface — интерфейс'], ['Свой тип', 'Как `let price: number` из TS #1, только тип свой: `: Product`.', 'type annotation — аннотация типа'], ['Подсказки', 'Пишете `p.`, VS Code показывает поля. Опечатку подчеркнёт.', 'autocomplete — автодополнение']],
        notes: 'Начните со строки из TS #1: let price: number. «Тип можно придумать свой». Покажите вживую: напишите p. и список полей, потом опечатку p.titel.' },
      { optional: true, self: 'Слева то, что вы видите в редакторе, справа то, что уйдёт в браузер. Переключайте примеры и на каждом спрашивайте себя: «а что было бы в обычном JS?»', id: 'shape', type: 'compile', demo: 'main', tag: 'компилятор', section: 'Форма', title: 'Что видит <em>TypeScript</em>', lead: 'Слева редактор, справа файл для браузера.', minutes: 2,
        notes: 'Пройдите все пять. На каждом: «что было бы в JS?» Последний без ошибок: interface стёрт, в браузер уходит обычный объект.' },
      { self: 'Попробуйте сами: опишите форму книги. Название это текст, год число, автор текст.\n\nПотом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Форма', title: 'Опишите <em>форму книги</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// книга:\n// название: текст\n// год: число\n// автор: текст']], file: 'types.ts', task: 'Форма книги. Что вписать вместо каждого пропуска?',
        how: 'interface ___ {\n  title: ___;\n  year: ___;\n  author: ___;\n}',
        answer: 'interface Book {\n  title: string;\n  year: number;\n  author: string;\n}',
        lines: [['interface Book', 'имя формы с большой буквы.'], ['title: string', 'название это текст.'], ['year: number', 'год это число: его можно сравнивать.'], ['author: string', 'автор это текст.']],
        notes: 'Спросите 2–3 человек. Доп. вопрос: «что скажет TS на объект без year?» Ошибка: поле обязательное.' },

      // ── тема 2: ? и readonly
      { self: 'Форма User: id только для чтения, name строка, phone может отсутствовать. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'mods', tag: 'как думаете', section: 'Поля', title: 'Что скажет <em>TypeScript</em>?', lead: 'User: readonly id, name, phone со знаком вопроса.', minutes: 2,
        notes: 'Главные вопросы: «можно ли менять это поле?» и «точно ли оно есть?»' },
      { self: 'В бланке бывают поля с пометкой «необязательно». В interface это знак `?` после имени: `phone?` может не быть. Объект без телефона подходит.\n\n`readonly` значит «только для чтения»: значение задают при создании, дальше только читают. Попробуете поменять `u.id`, и TypeScript подчеркнёт строку. Так защищают id.\n\nТип `phone` теперь `string | undefined`, знак `|` читается «или». Перед делом подставьте запасное значение через `??` из JS #4.', id: 'mods', focus: [[1, 5], [7, 8], [10, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'Поля', title: 'Поля <em>? и readonly</em>', lead: 'Поле может отсутствовать или быть только для чтения.', minutes: 3,
        file: 'types.ts', code: 'interface User {\n  readonly id: number;   // только для чтения\n  name: string;\n  phone?: string;        // может не быть\n}\n\nconst u: User = { id: 1, name: "Эмир" };   // без phone: можно\nu.id = 2;                // ✗ TS2540\n\nfunction contact(user: User): string {\n  return user.name + ": " + (user.phone ?? "без телефона");\n}',
        items: [['Две пометки', '`phone?` может не быть, `readonly id` только читаем.', 'optional property — необязательное поле'], ['Объект', 'Без phone подходит. Поменять id TypeScript не даст.', 'readonly — только чтение'], ['Проверка', 'Тип phone `string | undefined`: запасное значение через `??`.', 'undefined — значения нет']],
        notes: 'Связь с JS #11: «нет свойства, получаем undefined». Теперь TS знает, где это возможно, и заставляет проверить. readonly защищает только в редакторе: в JS поле поменять можно.' },
      { self: 'Проверьте себя: у поля phone знак вопроса. Какой тип у user.phone?', type: 'quiz', vote: true, tag: 'проверка', section: 'Поля', title: 'Какой тип <em>у phone</em>?', lead: 'У поля phone знак вопроса.', minutes: 2,
        code: 'interface User {\n  name: string;\n  phone?: string;\n}', question: 'Какой тип у user.phone?', choices: ['string | undefined', 'string', 'string | null', 'any'], correct: 0,
        explain: 'Поле с `?` может отсутствовать, поэтому его тип `string | undefined`. Перед использованием нужна проверка.', notes: 'Голосование. Если разброс: минута с соседом и переголосовать.' },

      // ── тема 3: массивы и вложенные типы
      { self: 'Каталог это массив товаров, у товара есть категория. Что подскажет VS Code? Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'nested', tag: 'как думаете', section: 'Вложенные', title: 'Что подскажет <em>VS Code</em>?', lead: 'catalog: массив товаров, у товара категория.', minutes: 1,
        notes: 'Покажите потом вживую в VS Code: подсказки появляются сами, потому что тип известен.' },
      { self: 'Поле может иметь тип другого интерфейса: у товара есть категория, у категории свои id и name. Это вложенный тип, как объект внутри объекта в JS #11.\n\nВ TS #1 массив строк писали `string[]`. Массив товаров пишут так же: `Product[]`, имя формы и квадратные скобки.\n\nВ `filter` из JS #12 TypeScript сам знает, что `p` это Product, и подсказывает его поля, даже `p.category.name`.', id: 'nested', focus: [[1, 4], [6, 12], [13, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Вложенные', title: 'Массивы и <em>вложенные типы</em>', lead: 'Тип внутри типа, как объект внутри объекта.', minutes: 3,
        file: 'types.ts', code: 'interface Category {\n  id: number;\n  name: string;\n}\n\ninterface Product {\n  id: number;\n  title: string;\n  price: number;\n  category: Category;     // объект внутри объекта\n  tags: string[];         // массив строк, как в TS #1\n}\nconst catalog: Product[] = [];   // товары придут с сервера\nconst games = catalog.filter((p) => p.category.name === "Игры");',
        items: [['Своя форма', 'Category описана один раз и пригодится в Product.', 'reuse — повторное использование'], ['Вложенный тип', 'Поле с типом другой формы: `category: Category`.', 'nested type — вложенный тип'], ['Product[]', 'Массив товаров. В `filter` TS знает, что `p` это Product.', 'array of objects — массив объектов']],
        notes: 'Напишите вживую catalog.filter((p) => p. и покажите список полей, потом p.category. Спросите: «какой тип у games?» Product[]: filter возвращает массив тех же товаров.' },
      { self: 'Попробуйте сами: какой тип у каталога и у поля автора? Потом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Вложенные', title: 'Опишите <em>каталог</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// у книги есть автор (Author)\n// полка: несколько книг']], file: 'main.ts', task: 'Что вписать вместо пропусков?',
        how: 'interface Book {\n  title: string;\n  author: ___;\n}\n\nconst shelf: ___ = [book1, book2];',
        answer: 'interface Book {\n  title: string;\n  author: Author;\n}\n\nconst shelf: Book[] = [book1, book2];',
        lines: [['author: Author', 'поле с типом другого интерфейса.'], ['shelf: Book[]', 'массив книг: имя формы и квадратные скобки.']],
        notes: 'Частая ошибка: const shelf: Book = [...]. Спросите: «одна книга или несколько?»' },

      // ── тема 4: type и extends (до Record: Record<ProductId, number> опирается на type)
      { self: 'Две новые записи: `type ProductId = number` и `interface Admin extends User { role: string }`. Ошибка или нет? Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'ext', tag: 'как думаете', section: 'type и extends', title: 'Ошибка <em>или нет</em>?', lead: 'type ProductId = number; interface Admin extends User { role: string }', minutes: 2,
        notes: 'Пусть угадают по смыслу слов: type «тип», extends «расширяет». Последняя карточка коварная: у Admin поле role обязательное.' },
      { self: '`type` даёт имя типу: `type ProductId = number` значит «номер товара это число». Через `type` можно описать и объект, как interface, только со знаком `=`.\n\n`extends` строит одну форму на основе другой: Admin получает все поля User и добавляет свои. Поменяли User, поменялся и Admin, копировать поля не нужно.\n\nОбъект Admin обязан иметь и поля User, и role.\n\nДля объектов годятся и type, и interface: в практике будут `type Category` и `interface Product`. Команда выбирает одно правило на проект. Типы держат в `types.ts` и пишут перед ними `export`, как в JS #21. В main.ts их берут через `import type { Product } from "./types"`.', id: 'type', focus: [[1, 2], [4, 10], [12, 12]], type: 'theory', tag: 'тема 4 из 5', section: 'type и extends', title: 'type и <em>extends</em>', lead: 'Дать имя типу и построить форму на основе другой.', minutes: 3,
        file: 'types.ts', code: 'type ProductId = number;      // другое имя для number\ntype Category = { id: number; name: string };\n\ninterface User {\n  id: number;\n  name: string;\n}\ninterface Admin extends User {\n  role: string;               // + своё поле\n}\n\nconst boss: Admin = { id: 1, name: "Айдай", role: "owner" };',
        items: [['type', 'Имя для типа: `ProductId`. `type Category = { … }` описывает объект, как interface.', 'type alias — псевдоним типа'], ['extends', 'Admin берёт все поля User и добавляет role.', 'extends — расширение'], ['Объект Admin', 'Нужны поля User и role. Без role TS подчеркнёт объект.', 'required field — обязательное поле']],
        notes: 'Не тратьте много времени на спор type или interface: на практике разница небольшая. Главное одно правило на проект. Покажите вживую: добавьте email в User, и TS потребует его у boss. Перед практикой напомните export и import type из JS #21: в шагах типы лежат в types.ts.' },
      { self: 'Проверьте себя: что умеет только type, а interface не умеет? Выберите один ответ.', type: 'quiz', vote: true, tag: 'проверка', section: 'type и extends', title: 'Что умеет <em>только type</em>?', lead: 'interface и type оба описывают объекты.', minutes: 2,
        question: 'Что можно записать через type, но не через interface?', choices: ['type ProductId = number', 'Описать объект с полями', 'Сделать поле необязательным', 'Сделать поле readonly'], correct: 0,
        explain: 'Объекты, `?` и `readonly` умеют оба. А дать имя простому типу (`type ProductId = number`) умеет только type.', notes: 'Голосование. Подведите к следующему уроку: через type ещё пишут «или» между типами.' },

      // ── тема 5: Record
      { self: 'Проверьте себя до объяснения: словарь остатков, где значения числа. Что скажет TypeScript на строку?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Словари', title: 'Что скажет <em>TypeScript</em>?', lead: 'Словарь остатков, значения числа.', minutes: 2,
        code: 'const stock: Record<string, number> = {\n  uno: 12,\n};\nstock.uno = "много";', question: 'Что скажет TS?', choices: ['Ошибка: значение должно быть числом', 'Всё хорошо', 'uno станет строкой', 'Ошибка: нет ключа uno'], correct: 0,
        explain: 'В этом словаре все значения числа. Строку «много» TypeScript не пропустит.', notes: 'Голосование до объяснения. Запись Record ещё не объясняли: пусть догадаются по смыслу.' },
      { self: '`Record<K, V>` это словарь: объект, у которого все ключи типа K и все значения типа V. Он нужен, когда ключи заранее неизвестны: остатки на складе, оценки, счётчики. Ключами могут быть и номера: `Record<ProductId, number>`.\n\nНовый ключ добавить можно, положить строку вместо числа нельзя.\n\nИзменяют словарь копией, как в уроке JS #13: `{ ...stock, uno: 11 }`. Старый объект остаётся прежним.', id: 'record', focus: [[1, 7], [9, 10], [12, 13]], type: 'theory', tag: 'тема 5 из 5', section: 'Словари', title: 'Record: <em>словарь</em>', lead: 'Когда ключи заранее неизвестны: остатки, оценки, счётчики.', minutes: 3,
        file: 'main.ts', code: '// остатки: название товара → сколько штук\nconst stock: Record<string, number> = {\n  uno: 12,\n  chess: 0,\n};\n// то же по номерам товаров: ProductId из темы 4\nconst byId: Record<ProductId, number> = { 1: 12, 2: 0 };\n\nstock.puzzle = 5;          // ✓ новый ключ можно\nstock.uno = "много";       // ✗ нужно число\n\n// продали одну Uno: копия, старый объект не трогаем\nconst next = { ...stock, uno: stock.uno - 1 };',
        items: [['Record<K, V>', 'Сначала тип ключей, потом тип значений.', 'Record — словарь'], ['Любые ключи', 'Новый ключ можно, значение только нужного типа.', 'index signature — индексная сигнатура'], ['Без мутаций', 'Остаток меняем копией через `...`, как в JS #13.', 'immutable update — изменение копией']],
        notes: 'Чем Record отличается от interface: у Product поля известны заранее (id, title), у склада товары приходят и уходят. Запись { [key: string]: number } то же самое, она встретится в чужом коде.' },
      { self: 'Попробуйте сами: словарь оценок. Ключи это имена, значения числа. Что вписать в Record?', type: 'try', tag: 'пропуски', section: 'Словари', title: 'Опишите <em>словарь оценок</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// оценки: имя ученика → число']], file: 'main.ts', task: 'Ключи имена, значения числа. Что вписать?',
        how: 'const scores: Record<___, ___> = {\n  aidai: 5,\n  timur: 4,\n};',
        answer: 'const scores: Record<string, number> = {\n  aidai: 5,\n  timur: 4,\n};',
        lines: [['string', 'ключи это имена: строки.'], ['number', 'значения это оценки: числа.']],
        notes: 'Доп. вопрос: «что скажет TS на scores.aidai = "отлично"?» Ошибка: значение число.' },

      { self: 'Шесть типичных ошибок. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nИменно эти ошибки чаще всего встречаются в практике и домашке.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки, потом исправляем.', minutes: 3,
        notes: 'Требуйте читать сообщение TS вслух: «Property price is missing» значит «не хватает поля price».' },
      { type: 'type', project: 'Витрина кроссовок', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Витрина кроссовок»</em>', lead: 'Печатаете код и сразу видите, как на полках появляются пары.', minutes: 19, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. Спросите: «почему у пары „Лава“ нет наклейки?» Поле badge необязательное, в этом объекте его не написали. Кто закончил, пусть добавит в shelf свою пару и сотрёт у неё price: в VS Code TypeScript подчеркнёт её.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start.\n\nТипы в src/types.ts, код в src/main.ts. В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>типы магазина</em>', lead: 'types.ts: формы данных, main.ts: работа с каталогом.', minutes: 16,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «обязательное поле или с вопросом?», «какой тип у массива?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Домашка: рейсы автовокзала.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: библиотека. Книги, авторы, рейтинги и электронные книги.\n\nПосле каждого шага запускайте npm run check: 0 ошибок. Подсказок «Как» здесь нет: если забыли запись, откройте слайд с темой или шпаргалку.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>библиотека</em>', lead: 'Книги, авторы, рейтинги и электронные книги.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. После теста до конца урока. Спрашивайте: «обязательное поле или с вопросом?» Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Забыли поле', problem: 'Хотели создать товар, а TS пишет: «price is missing».', ask: 'Какие поля интерфейса обязательные?', bad: 'const p: Product = { id: 1, title: "Uno" };\n// TS2741: price is missing', good: 'const p: Product = { id: 1, title: "Uno", price: 450 };', why: 'Все поля без `?` обязательные.' },
      { title: 'Необязательное как обычное', problem: 'Хотели длину телефона, а TS пишет: «possibly undefined».', ask: 'Что значит знак ? у поля?', bad: 'u.phone.length;\n// TS18048: possibly undefined', good: 'u.phone?.length ?? 0;', why: 'Поле с `?` может отсутствовать: сначала проверяем.' },
      { title: 'Опечатка в имени поля', problem: 'Хотели товар, а TS пишет: «Did you mean to write title?»', ask: 'Есть ли поле titel в форме Product?', bad: 'const p: Product = { id: 1, titel: "Uno", price: 450 };\n// TS2561: Did you mean to write \'title\'?', good: 'const p: Product = { id: 1, title: "Uno", price: 450 };', why: 'Лишнего поля в форме нет. TS сам подсказывает верное имя.' },
      { title: '= вместо :', problem: 'Хотели описать интерфейс, а TS пишет: «Property or signature expected».', ask: 'Какой знак нужен в описании типа?', bad: 'interface P {\n  id = number;\n}\n// TS1131', good: 'interface P {\n  id: number;\n}', why: 'В описании типа двоеточие. `=` ставят для значений.' },
      { title: 'interface вместо значения', problem: 'Хотели вывести Product, а TS пишет: «only refers to a type».', ask: 'Существует ли интерфейс во время работы программы?', bad: 'console.log(Product);\n// TS2693: only refers to a type', good: 'const p: Product = { id: 1, title: "Uno", price: 450 };\nconsole.log(p);', why: 'Интерфейс только описание, в JS его нет. Выводим объект.' },
      { title: 'Тип для одного, массив для многих', problem: 'Хотели каталог из двух товаров, а TS пишет: «missing the following properties».', ask: 'Какой тип у массива товаров?', bad: 'const catalog: Product = [uno, chess];\n// TS2739', good: 'const catalog: Product[] = [uno, chess];', why: 'Массив товаров пишут `Product[]`.' },
    ],

    practice: {
      joint: {
        title: 'Типы интернет-магазина', files: 'src/main.ts · src/types.ts',
        tasks: [
          ['Категория', 'type Category', 'НОВОЕ: type'],
          ['Товар', 'interface Product', 'НОВОЕ'],
          ['Необязательное', 'inStock?', 'НОВОЕ: ?'],
          ['Только чтение', 'readonly id', 'НОВОЕ'],
          ['Каталог', 'Product[] + filter', 'JS #12'],
          ['Подсказки', 'map((p) => p.)', 'autocomplete'],
          ['Корзина', 'CartItem + reduce', 'вложенный'],
          ['Остатки', 'Record', 'НОВОЕ: словарь'],
        ],
      },
      solo: {
        title: 'Библиотека', files: 'src/main.ts',
        tasks: [
          ['Автор', 'type Author', 'type'],
          ['Книга', 'interface Book', 'interface'],
          ['Полка', 'Book[]', 'массив'],
          ['Нет данных', 'available?', 'filter'],
          ['Старые', 'year < 1950', 'filter + map'],
          ['По умолчанию', '?? true', 'необязательное'],
          ['Рейтинги', 'Record', 'словарь'],
          ['Электронная', 'extends', 'расширение'],
        ],
      },
    },

    glossary: [
      ['Интерфейс', 'interface', '«интерфейс»', 'interface Product {}'],
      ['Псевдоним типа', 'type alias', '«тайп»', 'type Id = number'],
      ['Форма объекта', 'object shape', '«шейп»', '{ id: number }'],
      ['Свойство', 'property', '«проперти», «поле»', 'title: string'],
      ['Необязательное поле', 'optional property', '«опциональное»', 'phone?: string'],
      ['Только для чтения', 'readonly', '«ридонли»', 'readonly id'],
      ['Вложенный тип', 'nested type', '«вложенный»', 'category: Category'],
      ['Массив объектов', 'array type', '«массив товаров»', 'Product[]'],
      ['Словарь', 'Record', '«рекорд»', 'Record<string, number>'],
      ['Индексная сигнатура', 'index signature', '«индекс»', '{ [k: string]: number }'],
      ['Расширение', 'extends', '«экстендс»', 'Admin extends User'],
      ['Автодополнение', 'autocomplete', '«подсказки»', 'p. → title'],
      ['Лишнее поле', 'excess property', '«лишнее свойство»', 'TS2353'],
      ['Экспорт типа', 'export type', '«экспорт тайп»', 'export interface …'],
    ],

    summary: [
      ['interface', 'форма', ['`interface Product { id: number; title: string }`.', 'Объект `: Product` проверяется поле за полем.', 'В JS исчезает: это только описание.']],
      ['Поля', '? · readonly', ['`phone?: string` может не быть.', '`readonly id` нельзя менять.', 'Необязательное проверяем: `??`, `?.`.']],
      ['Вложенные и массивы', 'nested', ['`category: Category`: тип внутри типа.', '`tags: string[]`, `catalog: Product[]`.', 'В `filter` и `map` тип `p` известен сам.']],
      ['type', 'alias', ['`type ProductId = number`.', '`type Category = { … }`: для объектов тоже.', 'В практике оба: `type Category`, `interface Product`.']],
      ['extends', 'расширение', ['`interface Admin extends User { role: string }`.', 'Admin: все поля User и свои.', 'Поменяли User: поменялся и Admin.']],
      ['Record', 'словарь', ['`Record<string, number>`: любые ключи.', 'Остатки, оценки, счётчики.', 'Изменяем копией: `{ ...stock, uno: 11 }`.']],
    ],
    exceptions: [
      'Все поля без `?` обязательные.',
      'Поле с `?` имеет тип `T | undefined`.',
      'Лишнее поле в объекте с типом: ошибка TS2353.',
      '`readonly` защищает только в TS: в JS поле можно поменять.',
      'Массив товаров `Product[]`, не `Product`.',
      'В описании типа `:`, не `=`.',
      'Интерфейс нельзя вывести в консоль: его нет в JS.',
      'Имена типов с большой буквы: `Product`, `User`.',
      '`Record<string, number>`: для `r["x"]` TS обещает число, но если ключа нет, придёт undefined.',
      'Типы в `types.ts`: `export interface …`, в main.ts `import type { … }`, как import в JS #21.',
    ],
  };
})();
