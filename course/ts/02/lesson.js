/* TypeScript #2. Объекты: type и interface
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0 (Кирилл: «каждая презентация минимум
   такого же качества»): цели и главное для итога, две разминки голосованием, «без кода» шаблоном движка, у каждой темы вопрос
   до объяснения и действие после, «компилятор» шаблоном вместо своего вида. Задания практики и домашнее задание прежние. */
(() => {
  window.LESSON = {
    track: 'ts', n: 2, title: 'Объекты: type и interface', standard: 2,
    methods: ['type', 'interface', '?', 'readonly', 'Product[]', 'Record', 'extends'],
    materials: {
      joint: { title: 'Практика: типы интернет-магазина', files: ['src/main.ts', 'src/types.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Дополнительно: библиотека', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: типы интернет-магазина', files: ['src/main.ts', 'src/types.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Типы интернет-магазина»

Описываем типами весь магазин: категории, товары, пользователей, корзину и заказ. Считаем итог заказа, списываем остатки со склада без мутаций и расширяем пользователя до администратора.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Типы в src/types.ts, код в src/main.ts. В файлах только задание в комментариях.
4. Запуск: npm start. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (10 шагов):
• interface для Category, Product, User, CartItem, Order;
• необязательные (?) и readonly-поля, вложенные типы;
• массивы объектов Product[] и методы map, filter, reduce;
• словарь остатков Record<ProductId, number> и списание без мутаций;
• extends: администратор на основе пользователя.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Описать форму объекта через `interface`', 'interface', 'Поля без `?` обязательны, лишних полей объект не примет'],
        ['Сделать поле необязательным или только для чтения', 'mods', '`phone?` может отсутствовать, `readonly id` нельзя менять'],
        ['Описать массив объектов и вложенный тип', 'nested', '`Product[]` это массив товаров, поле может быть интерфейсом'],
        ['Описать словарь через `Record`', 'record', '`Record<string, number>`: любые ключи-строки, значения числа'],
        ['Расширить интерфейс через `extends`', 'type', '`Admin extends User` берёт поля User и добавляет свои'],
      ],
    },
    end: {
      next: 'union и литеральные типы: статусы заказа, загрузка и ошибки без багов.',
    },

    // «Без кода» (шаблон движка scene): форма заказа без телефона, коробка с подписью, редактор с подсказкой
    scene: {
      main: {
        steps: [
          { art: 'phone', label: 'Форма заказа', hello: 'Заказ', text: 'Тел: ___', from: 203, to: 236, say: 'Приложение доставки не примет заказ, пока не заполнен телефон.' },
          { art: 'box', label: 'Подписанная коробка', tag: 'КНИГИ', say: 'На коробке написано «Книги»: кастрюлю в неё не положат.' },
          { art: 'editor', label: 'TypeScript', lines: ['const p: Product =', '  { id: 1, title: "Uno" };'], bad: [2, 2, 25], tip: 'нет поля price', say: 'TypeScript подчёркивает объект, если в нём нет поля из interface.' },
        ],
        sum: 'interface описывает поля, без которых объект не примут.',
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
          { label: 'только чтение', src: 'interface Product {\n  readonly id: number;\n  title: string;\n  price: number;\n}\np.id = 6;', line: 6, code: 'TS2540', err: "Cannot assign to 'id' because it is a read-only property.",
            meaning: 'Поле id только для чтения: менять его нельзя.', out: 'p.id = 6;', say: 'В обычном JS id товара поменялся бы, и заказ потерял бы товар.' },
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
        prompt: 'что подскажет VS Code?', cols: 2,
        items: [
          ['catalog.map((p) => p.', 'id · title · category · tags', 'array', 'Что в подсказке?', 'TS знает, что p это Product, и показывает его поля.'],
          ['catalog[0].category.', 'id · name', 'array', 'Что в подсказке?', 'Поле category это Category: у неё id и name.'],
          ['catalog[0].tags', 'string[]', 'array', 'Какой тип?', 'tags это массив строк.'],
          ['catalog.length', 'number', 'number', 'Какой тип?', 'Длина любого массива число.'],
        ],
      },
      ext: {
        prompt: 'есть ли такое поле?', cols: 2,
        items: [
          ['admin.name', 'есть', 'boolean', 'Есть у admin?', 'Admin получил все поля User.'],
          ['admin.role', 'есть', 'boolean', 'Есть у admin?', 'role добавили в самом Admin.'],
          ['user.role', 'ошибка', 'error', 'Есть у user?', 'У обычного User поля role нет.'],
          ['const a: Admin = {\n  name: "Айдай"\n};', 'ошибка', 'error', 'Подойдёт под Admin?', 'Нет поля role: у Admin оно обязательное.'],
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
      { self: 'interface описывает форму объекта: какие поля обязаны быть и какого они типа.\n\nТак же работает форма заказа в приложении и подпись на коробке: без нужного поля не примут, лишнее не положат.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'interface проверяет <em>форму объекта</em>', lead: 'Без нужного поля объект не примут, лишнее не положат.', minutes: 2,
        notes: 'Без кода. Спросите: «что будет, если в заказе нет телефона?» Курьер не дозвонится. Так и с объектом: без нужного поля программа сломается позже.' },

      // ── тема 1: interface
      { self: 'Это новая запись, её ещё не объясняли. Форма Product: id число, title строка, price число. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'iface', tag: 'как думаете', section: 'Форма', title: 'Подойдёт ли <em>объект</em>?', lead: 'Форма Product: id число, title строка, price число.', minutes: 2,
        notes: 'Не открывайте сразу: пусть 2–3 человека скажут версии. Особенно карточка с color: ученики удивляются, что лишнее поле это ошибка.' },
      { self: '`interface` описывает форму объекта: имя с большой буквы, в фигурных скобках поля и их типы через `;`.\n\nОбъект с аннотацией `: Product` TypeScript проверяет поле за полем: всех ли хватает, того ли они типа, нет ли лишних.\n\nПишете `p.` и VS Code показывает все поля. В JavaScript interface исчезает: это только описание.', id: 'interface', focus: [[1, 5], [7, 7], [9, 11]], type: 'theory', tag: 'тема 1 из 5', section: 'Форма', title: 'interface: <em>форма объекта</em>', lead: 'Какие поля есть у объекта и какого они типа.', minutes: 3,
        file: 'types.ts', code: 'interface Product {\n  id: number;\n  title: string;\n  price: number;\n}\n\nconst uno: Product = { id: 1, title: "Uno", price: 450 };\n\nfunction label(p: Product): string {\n  return p.title + ": " + p.price + " сом";\n}',
        items: [['Форма', 'Имя с большой буквы, поля через `;`. В JS interface исчезает: это только описание.', 'interface — интерфейс'], ['Проверка', 'Объект `: Product` проверяется поле за полем: всех ли хватает и нет ли лишних.', 'type checking — проверка типов'], ['Подсказки', 'Пишете `p.`, и VS Code показывает все поля. Опечаток в именах больше нет.', 'autocomplete — автодополнение']],
        notes: 'Аналогия: трафарет. Объект должен лечь в форму: ни больше, ни меньше. Покажите вживую: напишите p. и список полей.' },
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
        notes: 'Ключевые вопросы: «можно ли менять это поле?» и «точно ли оно есть?»' },
      { self: 'Знак `?` после имени поля значит «может не быть». Тип такого поля `string | undefined`: прежде чем пользоваться, проверьте его через `??` или `if`.\n\n`readonly` значит «только для чтения»: значение задают при создании объекта, дальше только читают. Так защищают id и дату создания.\n\nОба знака работают в TypeScript: в JavaScript они исчезают.', id: 'mods', focus: [[1, 6], [8, 8], [10, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'Поля', title: 'Поля <em>? и readonly</em>', lead: 'Поле может отсутствовать или быть только для чтения.', minutes: 3,
        file: 'types.ts', code: 'interface User {\n  readonly id: number;   // нельзя менять\n  name: string;\n  email: string;\n  phone?: string;        // может не быть\n}\n\nconst u: User = { id: 1, name: "Эмир", email: "e@mail.kg" };\n\nu.phone;                 // string | undefined\nu.phone ?? "без телефона";\nu.id = 2;                // ✗ TS2540',
        items: [['?', 'Поле может отсутствовать. Его тип `string | undefined`: проверяем через `??` или `if`.', 'optional property — необязательное поле'], ['readonly', 'Задали при создании, дальше только читаем. Так защищают id.', 'readonly — только чтение'], ['Только в TS', 'В JS оба знака исчезают: защита работает в редакторе.', 'compile-time — до запуска']],
        notes: 'Связь с JS #11: «нет свойства, получаем undefined». Теперь TS знает, где это возможно, и заставляет проверить.' },
      { self: 'Проверьте себя: у поля phone знак вопроса. Какой тип у user.phone?', type: 'quiz', vote: true, tag: 'проверка', section: 'Поля', title: 'Какой тип <em>у phone</em>?', lead: 'У поля phone знак вопроса.', minutes: 2,
        code: 'interface User {\n  name: string;\n  phone?: string;\n}', question: 'Какой тип у user.phone?', choices: ['string | undefined', 'string', 'string | null', 'any'], correct: 0,
        explain: 'Поле с `?` может отсутствовать, поэтому его тип `string | undefined`. Перед использованием нужна проверка.', notes: 'Голосование. Если разброс: минута с соседом и переголосовать.' },

      // ── тема 3: массивы и вложенные типы
      { self: 'Каталог это массив товаров, у товара есть категория. Что подскажет VS Code? Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'nested', tag: 'как думаете', section: 'Вложенные', title: 'Что подскажет <em>VS Code</em>?', lead: 'catalog: массив товаров, у товара категория.', minutes: 2,
        notes: 'Покажите потом вживую в VS Code: подсказки появляются сами, потому что тип известен.' },
      { self: 'Поле может иметь тип другого интерфейса: у товара есть категория, у категории свои id и name. Это вложенный тип.\n\nМассив товаров пишут `Product[]`: квадратные скобки после имени формы.\n\nВ `map` и `filter` TypeScript сам знает тип элемента и подсказывает его поля.', id: 'nested', focus: [[1, 4], [6, 11], [13, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Вложенные', title: 'Массивы и <em>вложенные типы</em>', lead: 'Тип внутри типа, как объект внутри объекта.', minutes: 2,
        file: 'types.ts', code: 'interface Category {\n  id: number;\n  name: string;\n}\n\ninterface Product {\n  id: number;\n  title: string;\n  category: Category;     // вложенный тип\n  tags: string[];         // массив строк\n}\n\nconst catalog: Product[] = [ … ];\ncatalog.filter((p) => p.category.name === "Игры");',
        items: [['Вложенный тип', 'Поле может иметь тип другого интерфейса: `category: Category`.', 'nested type — вложенный тип'], ['Product[]', 'Массив товаров: имя формы и квадратные скобки.', 'array of objects — массив объектов'], ['Колбэки', 'В `map` и `filter` TS знает тип `p` и подсказывает поля.', 'contextual typing — тип из контекста']],
        notes: 'Напишите вживую catalog.map((p) => p. и покажите список полей.' },
      { self: 'Попробуйте сами: какой тип у каталога и у поля автора? Потом откройте решение и сравните.', type: 'try', tag: 'пропуски', section: 'Вложенные', title: 'Опишите <em>каталог</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// у книги есть автор (Author)\n// полка: несколько книг']], file: 'main.ts', task: 'Что вписать вместо пропусков?',
        how: 'interface Book {\n  title: string;\n  author: ___;\n}\n\nconst shelf: ___ = [book1, book2];',
        answer: 'interface Book {\n  title: string;\n  author: Author;\n}\n\nconst shelf: Book[] = [book1, book2];',
        lines: [['author: Author', 'поле с типом другого интерфейса.'], ['shelf: Book[]', 'массив книг: имя формы и квадратные скобки.']],
        notes: 'Частая ошибка: const shelf: Book = [...]. Спросите: «одна книга или несколько?»' },

      // ── тема 4: Record
      { self: 'Проверьте себя до объяснения: словарь остатков, где значения числа. Что скажет TypeScript на строку?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Словари', title: 'Что скажет <em>TypeScript</em>?', lead: 'Словарь остатков, значения числа.', minutes: 2,
        code: 'const stock: Record<string, number> = {\n  uno: 12,\n};\nstock.uno = "много";', question: 'Что скажет TS?', choices: ['Ошибка: значение должно быть числом', 'Всё хорошо', 'uno станет строкой', 'Ошибка: нет ключа uno'], correct: 0,
        explain: 'В этом словаре все значения числа. Строку «много» TypeScript не пропустит.', notes: 'Голосование до объяснения. Запись Record ещё не объясняли: пусть догадаются по смыслу.' },
      { self: '`Record<K, V>` это словарь: объект, у которого все ключи типа K и все значения типа V.\n\nОн нужен, когда ключи заранее неизвестны: остатки на складе, оценки, счётчики.\n\nИзменяют словарь копией, как в уроке JS #13: `{ ...stock, uno: 11 }`.', id: 'record', focus: [[1, 4], [6, 7], [9, 10]], type: 'theory', tag: 'тема 4 из 5', section: 'Словари', title: 'Record: <em>словарь</em>', lead: 'Когда ключи заранее неизвестны: остатки, оценки, счётчики.', minutes: 2,
        file: 'main.ts', code: 'const stock: Record<string, number> = {\n  uno: 12,\n  chess: 0,\n};\n\nstock["puzzle"] = 5;     // ✓ любой ключ-строка\nstock.uno = "много";     // ✗ значение число\n\ntype ProductId = number;\nconst left: Record<ProductId, number> = { 1: 5, 3: 2 };',
        items: [['Record<K, V>', 'Все ключи типа K, все значения типа V.', 'Record — словарь'], ['Любые ключи', 'Нужен, когда поля заранее неизвестны.', 'index signature — индексная сигнатура'], ['Без мутаций', 'Изменить остаток: `{ ...stock, uno: 11 }`, как в JS #13.', 'immutable update — изменение копией']],
        notes: 'Запись { [key: string]: number } то же самое, она встретится в чужом коде.' },
      { self: 'Попробуйте сами: словарь оценок. Ключи это имена, значения числа. Что вписать в Record?', type: 'try', tag: 'пропуски', section: 'Словари', title: 'Опишите <em>словарь оценок</em>', lead: 'Скажите, что вписать вместо каждого ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// оценки: имя ученика → число']], file: 'main.ts', task: 'Ключи имена, значения числа. Что вписать?',
        how: 'const scores: Record<___, ___> = {\n  aidai: 5,\n  timur: 4,\n};',
        answer: 'const scores: Record<string, number> = {\n  aidai: 5,\n  timur: 4,\n};',
        lines: [['string', 'ключи это имена: строки.'], ['number', 'значения это оценки: числа.']],
        notes: 'Доп. вопрос: «что скажет TS на scores.aidai = "отлично"?» Ошибка: значение число.' },

      // ── тема 5: type и extends
      { self: 'Admin расширяет User: interface Admin extends User { role: string }. Какие поля есть у admin и у user? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'ext', tag: 'как думаете', section: 'type и extends', title: 'Есть ли <em>такое поле</em>?', lead: 'interface Admin extends User { role: string }', minutes: 2,
        notes: 'Коварная карточка: user.role. У обычного пользователя роли нет.' },
      { self: '`extends` строит один интерфейс на основе другого: Admin получает все поля User и добавляет свои.\n\n`type` тоже описывает объекты, а ещё умеет то, чего не умеет interface: псевдоним простого типа (`type ProductId = number`) и объединения, их разберём на следующем уроке.\n\nПравило команды: объекты описываем interface, остальное type. Главное, чтобы одинаково во всём проекте.', id: 'type', focus: [[1, 2], [4, 6], [8, 9]], type: 'theory', tag: 'тема 5 из 5', section: 'type и extends', title: 'type и <em>extends</em>', lead: 'Расширить форму и дать имя типу.', minutes: 3,
        file: 'types.ts', code: 'interface User { name: string }\ninterface Admin extends User { role: string }\n\n// type для объектов тоже работает\ntype Category = { id: number; name: string };\ntype ProductId = number;      // псевдоним\n\nconst admin: Admin = { name: "Айдай", role: "owner" };\nadmin.name;                    // ✓ из User',
        items: [['extends', 'Admin получает все поля User и добавляет свои.', 'extends — расширение'], ['type', 'Тоже описывает объекты, а ещё псевдонимы и объединения.', 'type alias — псевдоним типа'], ['Правило команды', 'Объекты: interface, остальное: type. Одинаково во всём проекте.', 'convention — соглашение']],
        notes: 'Не тратьте много времени на спор type или interface: на практике разница небольшая.' },
      { self: 'Проверьте себя: что умеет только type, а interface не умеет? Выберите один ответ.', type: 'quiz', vote: true, tag: 'проверка', section: 'type и extends', title: 'Что умеет <em>только type</em>?', lead: 'interface и type оба описывают объекты.', minutes: 2,
        question: 'Что можно записать через type, но не через interface?', choices: ['type ProductId = number', 'Описать объект с полями', 'Сделать поле необязательным', 'Сделать поле readonly'], correct: 0,
        explain: 'Объекты, `?` и `readonly` умеют оба. А дать имя простому типу (`type ProductId = number`) умеет только type.', notes: 'Голосование. Подведите к следующему уроку: объединения через type.' },

      { self: 'Шесть типичных ошибок. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.\n\nИменно эти ошибки чаще всего встречаются в практике и домашке.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>красное</em>?', lead: 'Сначала читаем текст ошибки, потом исправляем.', minutes: 3,
        notes: 'Требуйте читать сообщение TS вслух: «Property price is missing» значит «не хватает поля price».' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start.\n\nТипы в src/types.ts, код в src/main.ts. В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>типы магазина</em>', lead: 'types.ts: формы данных, main.ts: работа с каталогом.', minutes: 30,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «обязательное поле или с вопросом?», «какой тип у массива?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока. Домашка: типы интернет-магазина.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: библиотека. Книги, авторы, рейтинги и электронные книги.\n\nПосле каждого шага запускайте npm run check: 0 ошибок. Подсказки «Как:» есть только в первых шагах, дальше пишете сами.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>библиотека</em>', lead: 'Книги, авторы, рейтинги и электронные книги.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. После теста до конца урока. Спрашивайте: «обязательное поле или с вопросом?» Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Забыли поле', problem: 'Хотели создать товар, а TS пишет: «price is missing».', ask: 'Какие поля интерфейса обязательные?', bad: 'const p: Product = { id: 1, title: "Uno" };\n// TS2741: price is missing', good: 'const p: Product = { id: 1, title: "Uno", price: 450 };', why: 'Все поля без `?` — обязательные.' },
      { title: 'Необязательное как обычное', problem: 'Хотели длину телефона, а TS пишет: «possibly undefined».', ask: 'Что значит знак ? у поля?', bad: 'u.phone.length;\n// TS18048: possibly undefined', good: 'u.phone?.length ?? 0;', why: 'Поле с `?` может отсутствовать — проверяем.' },
      { title: 'Запятые вместо ;', problem: 'Код работает, но так интерфейсы в команде не оформляют.', ask: 'Как принято разделять поля?', bad: 'interface P { id: number, title: string }\n// работает, но в команде так не пишут', good: 'interface P {\n  id: number;\n  title: string;\n}', why: 'Оба варианта допустимы, но принято `;` и по полю на строку.' },
      { title: '= вместо :', problem: 'Хотели описать интерфейс, а код не запустился: SyntaxError.', ask: 'Какой знак нужен в описании типа?', bad: 'interface P {\n  id = number;\n}\n// SyntaxError', good: 'interface P {\n  id: number;\n}', why: 'В описании типа — двоеточие. `=` — для значений.' },
      { title: 'interface вместо значения', problem: 'Хотели вывести Product, а TS пишет: «only refers to a type».', ask: 'Существует ли интерфейс во время работы программы?', bad: 'console.log(Product);\n// Product only refers to a type', good: 'const p: Product = { … };\nconsole.log(p);', why: 'Интерфейс — только описание, в JS его нет. Выводим объект.' },
      { title: 'Тип для одного, массив для многих', problem: 'Хотели каталог из двух товаров, а TS выдал ошибку типа.', ask: 'Какой тип у массива товаров?', bad: 'const catalog: Product = [uno, chess];\n// TS2740', good: 'const catalog: Product[] = [uno, chess];', why: 'Массив товаров — `Product[]`.' },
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
          ['В наличии', 'available?', 'filter'],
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
      ['interface', 'форма', ['`interface Product { id: number; title: string }`.', 'Объект `: Product` проверяется поле за полем.', 'В JS исчезает — это только описание.']],
      ['Поля', '? · readonly', ['`phone?: string` — может не быть.', '`readonly id` — нельзя менять.', 'Необязательное — проверяем `??`, `?.`.']],
      ['Вложенные и массивы', 'nested', ['`category: Category` — тип внутри типа.', '`tags: string[]`, `catalog: Product[]`.', 'В колбэках тип выводится сам.']],
      ['type', 'alias', ['`type ProductId = number`.', '`type Category = { … }` — для объектов тоже.', 'Объединения — следующий урок.']],
      ['Record', 'словарь', ['`Record<string, number>` — любые ключи.', 'Остатки, оценки, счётчики.', 'Изменяем копией: `{ ...stock, uno: 11 }`.']],
      ['extends', 'расширение', ['`interface Admin extends User { role: string }`.', 'Admin — всё из User + своё.', 'Типы — в отдельный `types.ts`.']],
    ],
    exceptions: [
      'Все поля без `?` — обязательные.',
      'Поле с `?` имеет тип `T | undefined`.',
      'Лишнее поле в объектном литерале — ошибка TS2353.',
      '`readonly` защищает только в TS — в JS поле можно поменять.',
      'Массив товаров — `Product[]`, не `Product`.',
      'В описании типа — `:`, не `=`.',
      'Интерфейс нельзя вывести в консоль — его нет в JS.',
      'Имена типов — с большой буквы: `Product`, `User`.',
      '`Record<string, number>` — обращение `r["x"]` может дать undefined.',
      'Экспорт типов: `export interface`, импорт: `import type { … }`.',
    ],
  };
})();
