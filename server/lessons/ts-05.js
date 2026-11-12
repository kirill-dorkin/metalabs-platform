/* TypeScript #5. Классы и ООП */
(() => {
  window.LESSON = {
    track: 'ts', n: 5, title: 'Классы и ООП',
    methods: ['class', 'constructor', 'new', 'this', 'private', 'readonly', 'implements', 'extends', 'super', 'static'],
    materials: {
      joint: { title: 'Вместе: корзина-класс', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Самостоятельно: банковский счёт', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: корзина и заказ', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Корзина-класс»

Переписываем корзину в стиле ООП: класс товара со скидкой, класс корзины с приватным списком и количеством, интерфейс логгера с двумя реализациями и сервис заказа, который получает логгер через конструктор — так устроены сервисы в NestJS.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (10 шагов):
• класс Product: короткая запись свойств, readonly, метод скидки;
• класс Cart: private-список, количество, геттер, итог, удаление;
• интерфейс Logger и две реализации (implements);
• OrderService получает логгер в конструкторе — внедрение зависимости;
• instanceof.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Чертёж<br><span>для объектов</span>',
      sub: 'Класс описывает, какие данные и действия будут у объекта. Из одного класса — сколько угодно экземпляров. Так написаны сервисы NestJS.',
      pills: ['class', 'constructor', 'new', 'private', 'readonly', 'implements', 'внедрение зависимостей'],
      console: [['const cart = new Cart()', 'Cart {}', 'object'], ['cart.add(tea)', 'undefined', 'undefined'], ['cart.total()', '180', 'number'], ['cart.items', 'TS2341 private', 'error']],
      input: 'class Cart { private items: Product[] = []; }',
      caption: 'classes',
    },
    end: {
      h1: 'Данные и действия —<br><em>в одном месте.</em>',
      p: 'Класс — чертёж: поля, конструктор и методы. new создаёт экземпляр, this — «этот объект». private прячет данные, readonly защищает от изменений, implements обещает выполнить интерфейс. Зависимость передаём в конструктор — и легко подменяем её в тестах.',
      tags: ['class Cart { … }', 'constructor(…)', 'new Cart()', 'private items', 'class A implements I', 'constructor(private logger: Logger)'],
      next: 'TypeScript в браузере: DOM, fetch и перенос мини-проекта на TS.',
    },

    memory: {
      instances: {
        code: 'class Cart {\n  private items: string[] = [];\n  add(title: string): void {\n    this.items.push(title);\n  }\n  count(): number {\n    return this.items.length;\n  }\n}\n\nconst a = new Cart();\nconst b = new Cart();\na.add("Чай");\nb.add("Кофе");\nb.add("Сок");\nconsole.log(a.count(), b.count());',
        steps: [
          { line: [1, 2, 3, 4, 5, 6, 7, 8, 9], label: 'Класс — только чертёж. Объектов в памяти ещё нет.', term: 'class — класс', vars: [], heap: [] },
          { line: 11, label: '`new Cart()` — по чертежу создан объект-экземпляр со своим пустым `items`.', term: 'instance — экземпляр', vars: [['a', { ref: 1 }, 'new']], heap: [{ id: 1, kind: 'Cart', props: [['items', '[]']], fresh: true }] },
          { line: 12, label: 'Второй `new` — второй, НЕЗАВИСИМЫЙ объект.', vars: [['a', { ref: 1 }], ['b', { ref: 2 }, 'new']], heap: [{ id: 1, kind: 'Cart', props: [['items', '[]']] }, { id: 2, kind: 'Cart', props: [['items', '[]']], fresh: true }] },
          { line: [13, 4], label: '`a.add("Чай")` — внутри метода `this` — это `a`. Меняется только его список.', term: 'this — этот объект', vars: [['a', { ref: 1 }], ['b', { ref: 2 }]], heap: [{ id: 1, kind: 'Cart', props: [['items', '["Чай"]', 'changed']] }, { id: 2, kind: 'Cart', props: [['items', '[]']] }] },
          { line: [14, 15], label: 'Теперь `this` — это `b`. Тот же метод, другие данные.', vars: [['a', { ref: 1 }], ['b', { ref: 2 }]], heap: [{ id: 1, kind: 'Cart', props: [['items', '["Чай"]']] }, { id: 2, kind: 'Cart', props: [['items', '["Кофе", "Сок"]', 'changed']] }] },
          { line: 16, label: 'Методы общие (в чертеже), данные у каждого свои. `items` — private: снаружи `a.items` TS не даст.', term: 'encapsulation — инкапсуляция', vars: [['a', { ref: 1 }], ['b', { ref: 2 }]], heap: [{ id: 1, kind: 'Cart', props: [['items', '["Чай"]']] }, { id: 2, kind: 'Cart', props: [['items', '["Кофе", "Сок"]']] }], logs: ['1 2'] },
        ],
      },
    },

    guess: {
      main: {
        prompt: 'будет ошибка?', cols: 4,
        items: [['cart.items (private)', '✗ TS2341', 'error'], ['p.id = 2 (readonly)', '✗ только чтение', 'error'], ['new Cart() дважды', '✓ два разных объекта', 'boolean'], ['this внутри метода', 'текущий объект', 'object'],
          ['implements I без метода', '✗ обещание не выполнено', 'error'], ['Account.count (static)', 'у класса, не у объекта', 'number'], ['super() в конструкторе наследника', '✓ обязательно первым', 'boolean'], ['cart instanceof Cart', 'true', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'TypeScript #5. Классы — основа NestJS: каждый контроллер и сервис — класс. Сегодня не углубляемся в теорию ООП, учим практичные вещи: класс, private, implements и передачу зависимости в конструктор. План: 5 — разминка, 40 — теория, 25 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>объекты</em>', lead: 'JS #11 и функции.', minutes: 2,
        code: 'const cart = {\n  items: [],\n  add(title) { this.items.push(title); },\n};\ncart.add("Чай");\nconsole.log(cart.items.length);', question: 'Что выведется?', choices: ['0', '1', 'undefined', 'Ошибка'], correct: 1,
        explain: 'Метод объекта меняет свой items через this. А если нужно 100 таких корзин? Писать объект 100 раз? Нет — нужен чертёж: класс.', notes: '' },
      { type: 'theory', tag: 'class', section: 'Класс', title: 'Класс — <em>чертёж</em>', lead: 'Поля, конструктор и методы в одном месте.', minutes: 4,
        code: 'class Product {\n  id: number;\n  title: string;\n  price: number;\n\n  constructor(id: number, title: string, price: number) {\n    this.id = id;\n    this.title = title;\n    this.price = price;\n  }\n\n  priceWith(discount: number): number {\n    return this.price - (this.price * discount) / 100;\n  }\n}\n\nconst tea = new Product(1, "Чай", 180);\ntea.priceWith(10);   // 162',
        items: [['Поля', 'Данные каждого объекта: id, title, price.', 'field · property — поле'], ['constructor', 'Запускается при `new` — заполняет поля.', 'constructor — конструктор'], ['Методы и this', 'Функции объекта. `this` — тот объект, у которого вызвали.', 'method · this']],
        notes: 'Аналогия: класс — чертёж дома, экземпляры — дома по этому чертежу. Чертёж один, домов сколько угодно, у каждого своя мебель.' },
      { type: 'memory', demo: 'instances', tag: 'память', section: 'Класс', title: 'Экземпляры в <em>памяти</em>', lead: 'Один класс — два независимых объекта.', minutes: 4, notes: 'Главное: методы общие, данные у каждого свои. this указывает на тот объект, у которого вызвали метод.' },
      { type: 'theory', tag: 'модификаторы', section: 'Модификаторы', title: 'private, public, <em>readonly</em>', lead: 'Кто может видеть и менять поле.', minutes: 3,
        code: 'class Cart {\n  private items: Product[] = [];        // только внутри класса\n  public readonly createdAt = Date.now(); // читать можно, менять нет\n\n  add(p: Product): void {\n    this.items.push(p);                  // ✓ внутри можно\n  }\n}\n\nconst cart = new Cart();\ncart.items;           // ✗ TS2341: private\ncart.createdAt = 0;   // ✗ TS2540: readonly',
        items: [['public', 'По умолчанию — доступно всем.', 'public — открытое'], ['private', 'Только внутри класса. Снаружи — только через методы.', 'private — закрытое'], ['Зачем', 'Никто не сломает корзину, положив туда что попало в обход `add`.', 'encapsulation — инкапсуляция']],
        notes: 'В JS есть свой синтаксис #items. В TS-проектах чаще private — его будем видеть в NestJS.' },
      { type: 'theory', tag: 'короткая запись', section: 'Модификаторы', title: 'Свойства <em>в конструкторе</em>', lead: 'Короткая запись — так пишут почти все сервисы NestJS.', minutes: 3,
        code: '// длинно\nclass Product {\n  readonly id: number;\n  title: string;\n  constructor(id: number, title: string) {\n    this.id = id;\n    this.title = title;\n  }\n}\n\n// коротко — то же самое\nclass Product2 {\n  constructor(public readonly id: number, public title: string) {}\n}',
        items: [['Модификатор в скобках', '`public`, `private`, `readonly` перед параметром — создаёт поле и заполняет его.', 'parameter properties'], ['Пустое тело', 'Конструктор `{}` — присваивать вручную не нужно.', 'shorthand — короткая запись'], ['В NestJS', '`constructor(private usersService: UsersService) {}` — вы увидите это сотни раз.', 'NestJS']],
        notes: 'Покажите: наведите на Product2 — у него поля id и title, как у первого.' },
      { type: 'theory', tag: 'implements', section: 'Интерфейсы', title: 'implements — <em>обещание</em>', lead: 'Класс обещает, что у него есть все методы интерфейса.', minutes: 3,
        code: 'interface CartStorage {\n  save(items: Product[]): void;\n  load(): Product[];\n}\n\nclass MemoryStorage implements CartStorage {\n  private data: Product[] = [];\n  save(items: Product[]): void { this.data = [...items]; }\n  load(): Product[] { return [...this.data]; }\n}\n\nclass BrokenStorage implements CartStorage {\n  save(items: Product[]): void {}\n}   // ✗ нет метода load',
        items: [['Контракт', 'Интерфейс говорит ЧТО уметь, класс — КАК.', 'interface — контракт'], ['Проверка', 'Забыли метод или не тот тип — ошибка.', 'implements — реализует'], ['Разные реализации', 'Хранить в памяти, в localStorage, на сервере — интерфейс один.', 'implementation — реализация']],
        notes: 'Аналогия: розетка. Интерфейс — форма розетки, реализации — разные приборы, которые в неё подходят.' },
      { type: 'theory', tag: 'DI', section: 'Интерфейсы', title: 'Зависимость — <em>через конструктор</em>', lead: 'Класс не создаёт помощника сам — его передают снаружи.', minutes: 4,
        code: 'class OrderService {\n  constructor(private logger: Logger) {}\n\n  checkout(cart: Cart): number {\n    const sum = cart.total();\n    this.logger.log("Заказ на " + sum + " сом");\n    return sum;\n  }\n}\n\n// в приложении — пишем в консоль\nnew OrderService(new ConsoleLogger());\n\n// в тесте — собираем сообщения в массив\nconst memory = new MemoryLogger();\nnew OrderService(memory);',
        items: [['Не new внутри', 'Сервис не знает, КАКОЙ логгер. Знает только интерфейс.', 'dependency — зависимость'], ['Передали снаружи', 'Подставили нужную реализацию в конструктор.', 'dependency injection — внедрение зависимостей'], ['Легко тестировать', 'В тесте — фейковый логгер, проверяем его массив.', 'mock — подмена']],
        notes: 'Это ядро NestJS: фреймворк сам создаёт классы и передаёт им зависимости в конструктор.' },
      { type: 'theory', tag: 'extends и static', section: 'Ещё', title: 'Наследование и <em>static</em>', lead: 'Коротко — встретите в чужом коде.', minutes: 3,
        code: 'class Account {\n  static count = 0;                 // у класса, не у объекта\n  protected balance = 0;\n  constructor(public owner: string) { Account.count++; }\n  deposit(n: number): void { this.balance += n; }\n}\n\nclass Savings extends Account {\n  constructor(owner: string, private rate: number) {\n    super(owner);                   // сначала конструктор родителя\n  }\n  addInterest(): void { this.deposit((this.balance * this.rate) / 100); }\n}',
        items: [['extends', 'Класс-наследник получает всё от родителя и добавляет своё.', 'inheritance — наследование'], ['super', 'Вызов конструктора родителя — первой строкой.', 'super'], ['static', 'Поле или метод самого класса: `Account.count`.', 'static — статический']],
        notes: 'Предупредите: наследование быстро запутывает. Чаще лучше передать нужный объект в конструктор (композиция).' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Будет <em>ошибка</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Спрашивайте «почему?» на каждой карточке.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Классические ошибки с классами.', minutes: 4, notes: 'Особенно частая — забытый this.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>корзина-класс</em>', lead: 'Product, Cart, хранилище через интерфейс и конструктор.', minutes: 25, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>банковский счёт</em>', lead: 'Баланс за private, история операций, static и наследник.', minutes: 15, notes: 'Спрашивайте: «кто может менять баланс?»' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: корзина и заказ — классы, интерфейс логгера и сервис с внедрением зависимости.' },
    ],

    bugs: [
      { title: 'Забыли this', problem: 'Хотели добавлять товары в корзину, а TS пишет: «Cannot find name \'items\'».', ask: 'Как обратиться к полю объекта внутри класса?', bad: 'class Cart {\n  private items: string[] = [];\n  add(t: string) { items.push(t); }\n}\n// Cannot find name \'items\'', good: 'add(t: string) { this.items.push(t); }', why: 'Поле объекта — только через `this.`.' },
      { title: 'Забыли new', problem: 'Хотели создать корзину, а TS пишет: «not callable».', ask: 'Чего не хватает перед Cart()?', bad: 'const cart = Cart();\n// Value of type \'typeof Cart\' is not callable', good: 'const cart = new Cart();', why: 'Объект по классу создаётся только через `new`.' },
      { title: 'Лезем в private', problem: 'Хотели положить товар прямо в cart.items, а TS пишет: «private».', ask: 'Как правильно менять закрытые данные?', bad: 'cart.items.push(tea);\n// TS2341: private', good: 'cart.add(tea);', why: 'Приватные данные меняем только методами — так корзина остаётся правильной.' },
      { title: 'Не выполнили интерфейс', problem: 'Класс Db обещает CartStorage, а TS пишет: «missing property \'load\'».', ask: 'Что обещает implements?', bad: 'class Db implements CartStorage {\n  save() {}\n}\n// missing property \'load\'', good: 'class Db implements CartStorage {\n  save(items: Product[]) { … }\n  load(): Product[] { … }\n}', why: '`implements` — обещание. Нужны все методы с правильными типами.' },
      { title: 'super не первым', problem: 'Хотели наследника с полем rate, а TS пишет: «\'super\' must be called first».', ask: 'Что должно идти первой строкой?', bad: 'constructor(owner: string, private rate: number) {\n  this.rate = rate;\n  super(owner);\n}\n// \'super\' must be called first', good: 'constructor(owner: string, private rate: number) {\n  super(owner);\n}', why: 'В наследнике сначала строится родитель.' },
      { title: 'new внутри сервиса', problem: 'Сервис работает, но в тестах логгер не подменить.', ask: 'Откуда сервис должен получать зависимость?', bad: 'class OrderService {\n  private logger = new ConsoleLogger();\n}\n// в тесте не подменить', good: 'class OrderService {\n  constructor(private logger: Logger) {}\n}', why: 'Зависимость, созданная внутри, намертво привязана. Передавайте её в конструктор.' },
    ],

    practice: {
      joint: {
        title: 'Корзина-класс', files: 'src/main.ts',
        tasks: [
          ['Товар', 'class + constructor', 'НОВОЕ'],
          ['Скидка', 'метод + this', 'НОВОЕ'],
          ['Корзина', 'private items', 'НОВОЕ: private'],
          ['Итог', 'total()', 'JS #12: reduce'],
          ['Удалить', 'remove(id)', 'filter'],
          ['Хранилище', 'implements', 'НОВОЕ: интерфейс'],
          ['Две корзины', 'конструктор(storage)', 'НОВОЕ: DI'],
          ['Другое хранилище', 'ConsoleStorage', 'подмена'],
        ],
      },
      solo: {
        title: 'Банковский счёт', files: 'src/main.ts',
        tasks: [
          ['Счёт', 'public readonly owner', 'короткая запись'],
          ['Пополнить', 'deposit', 'метод'],
          ['Снять', 'withdraw: boolean', 'проверка'],
          ['Не хватает', 'false', 'ветка'],
          ['История', 'private history', 'копия наружу'],
          ['Владелец', 'readonly', 'защита'],
          ['Сколько счетов', 'static', 'у класса'],
          ['Накопительный', 'extends + super', 'наследование'],
        ],
      },
    },

    glossary: [
      ['Класс', 'class', '«класс»', 'class Cart {}'],
      ['Экземпляр', 'instance', '«инстанс»', 'new Cart()'],
      ['Конструктор', 'constructor', '«конструктор»', 'constructor(…) {}'],
      ['Метод', 'method', '«метод»', 'cart.add()'],
      ['Этот объект', 'this', '«зис»', 'this.items'],
      ['Закрытое', 'private', '«приватный»', 'private items'],
      ['Открытое', 'public', '«паблик»', 'public title'],
      ['Только чтение', 'readonly', '«ридонли»', 'readonly id'],
      ['Реализует', 'implements', '«имплементс»', 'class A implements I'],
      ['Наследование', 'inheritance · extends', '«наследование»', 'class B extends A'],
      ['Родитель', 'super', '«супер»', 'super(owner)'],
      ['Статический', 'static', '«статик»', 'Account.count'],
      ['Инкапсуляция', 'encapsulation', '«инкапсуляция»', 'private + методы'],
      ['Внедрение зависимостей', 'dependency injection · DI', '«ди-ай»', 'constructor(private log)'],
    ],

    summary: [
      ['Класс', 'class', ['Чертёж: поля, constructor, методы.', '`new Cart()` — экземпляр.', 'Методы общие, данные у каждого свои.']],
      ['this', 'this', ['Внутри метода — объект, у которого вызвали.', 'Поля — только через `this.`.', '`a.add()` → this = a.']],
      ['Модификаторы', 'access', ['`private` — только внутри класса.', '`readonly` — нельзя менять.', '`public` — по умолчанию.']],
      ['Короткая запись', 'parameter properties', ['`constructor(public readonly id: number) {}`.', 'Создаёт и заполняет поле.', 'Стиль NestJS.']],
      ['implements', 'контракт', ['`class X implements I` — все методы I.', 'Разные реализации одного интерфейса.', 'Забыли метод — ошибка.']],
      ['DI', 'внедрение', ['Зависимость — параметр конструктора.', 'Тип — интерфейс, а не класс.', 'В тестах подменяем реализацию.']],
    ],
    exceptions: [
      'Поле класса — только через `this.`.',
      'Без `new` класс не вызвать.',
      '`private` проверяется только TS — в JS поле видно.',
      '`readonly` поле можно задать только в конструкторе.',
      'В наследнике `super(…)` — первой строкой конструктора.',
      '`static` поле — у класса: `Account.count`, не `acc.count`.',
      'Классы не поднимаются: сначала объявить, потом `new`.',
      'Наружу отдавайте копию приватного массива, а не сам массив.',
      '`implements` не добавляет код — только проверяет.',
      'Метод, переданный как колбэк, теряет this: `() => cart.add(x)`.',
    ],
  };
})();
