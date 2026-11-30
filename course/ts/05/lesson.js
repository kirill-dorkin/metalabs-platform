/* TypeScript #5. Классы и ООП
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (новые рисунки «чертёж» и «дома»), у каждой темы вопрос до объяснения и действие после.
   «Память» по шагам (экземпляры и this) оставлена. Задания практики и домашнее задание прежние. */
(() => {
  window.LESSON = {
    track: 'ts', n: 5, title: 'Классы и ООП', standard: 2,
    methods: ['class', 'constructor', 'new', 'this', 'private', 'readonly', 'implements', 'extends', 'super', 'static'],
    materials: {
      joint: { title: 'Практика: корзина-класс', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Дополнительно: банковский счёт', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Создать объект по классу', 'class', 'Класс это чертёж: `new` создаёт объект, `this` это он сам'],
        ['Закрыть поле от изменений снаружи', 'mods', '`private` видно только внутри класса, `readonly` нельзя менять'],
        ['Объявить свойства прямо в конструкторе', 'short', '`constructor(private name: string) {}` создаёт и заполняет поле'],
        ['Выполнить обещание интерфейса через `implements`', 'implements', '`implements` проверяет, что у класса есть все методы интерфейса'],
        ['Передать зависимость через конструктор', 'di', 'Класс получает помощника снаружи и не создаёт его сам'],
      ],
    },
    end: {
      next: 'TypeScript в браузере: DOM, fetch и перенос мини-проекта на TS.',
    },

    // «Без кода» (шаблон движка scene): чертёж, дома по нему, редактор с закрытым полем
    scene: {
      main: {
        steps: [
          { art: 'plan', label: 'Чертёж', tag: 'class House', say: 'Чертёж один: по нему знают, какие будут стены, окна и дверь.' },
          { art: 'houses', label: 'Дома по чертежу', names: ['a', 'b', 'c'], say: 'По одному чертежу строят сколько угодно домов, у каждого свои жильцы.' },
          { art: 'editor', label: 'TypeScript', lines: ['const a = new Cart();', 'a.items.push("Чай");'], bad: [2, 2, 7], tip: 'private: только внутри', say: 'TypeScript подчёркивает, если снаружи трогают закрытое поле класса.' },
        ],
        sum: 'Класс это чертёж: по нему new создаёт объекты.',
        term: 'class — класс',
      },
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
      // думаем ДО объяснения: у каждой карточки вопрос и пояснение «почему»
      cls: {
        prompt: 'что выведется?', cols: 2,
        items: [
          ['const a = new Cart();\na.add("Чай");\nconsole.log(a.count());', '1', 'number', 'Что выведется?', 'В корзине a один товар.'],
          ['const a = new Cart();\nconst b = new Cart();\na.add("Чай");\nconsole.log(b.count());', '0', 'number', 'Что выведется?', 'b отдельный объект: его список пуст.'],
          ['const c = Cart();', 'ошибка', 'error', 'Что скажет TS?', 'Объект по классу создают через new.'],
          ['const a = new Cart();\nconst b = new Cart();\nconsole.log(a === b);', 'false', 'boolean', 'Что выведется?', 'Это два разных объекта.'],
        ],
      },
      short: {
        prompt: 'есть ли такое поле?', cols: 2,
        items: [
          ['class P {\n  constructor(public title: string) {}\n}\nnew P("Чай").title;', 'есть', 'boolean', 'Есть поле title?', 'public перед параметром создал поле.'],
          ['class P {\n  constructor(title: string) {}\n}\nnew P("Чай").title;', 'ошибка', 'error', 'Есть поле title?', 'Без модификатора это просто параметр, поля нет.'],
          ['class S {\n  constructor(private log: Logger) {}\n  run() { this.log.log("ок"); }\n}', 'всё верно', 'boolean', 'Что скажет TS?', 'Внутри класса private-поле доступно.'],
          ['new S(logger).log;', 'ошибка', 'error', 'Что скажет TS?', 'Снаружи private-поле не видно.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: классы. Класс это чертёж: в нём поля, конструктор и методы. По одному чертежу создают сколько угодно объектов. Так написаны все сервисы и контроллеры NestJS.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.', type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Не углубляемся в теорию ООП: учим практичные вещи, которые понадобятся в NestJS.' },
      { self: 'Разминка по уроку JS #11: метод объекта меняет свой список через this.\n\nА если нужно сто таких корзин? Писать объект сто раз? Нет: нужен чертёж, класс.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>this</em>', lead: 'Урок JS #11: методы объекта.', minutes: 2,
        code: 'const cart = {\n  items: [],\n  add(title) { this.items.push(title); },\n};\ncart.add("Чай");\nconsole.log(cart.items.length);', question: 'Что выведется?', choices: ['0', '1', 'undefined', 'Ошибка'], correct: 1,
        explain: 'Метод меняет свой items через this. А если нужно сто корзин? Нужен чертёж: класс.', notes: 'Голосование. Спросите: «как сделать сто корзин?»' },
      { self: 'Разминка по уроку TS #2: поле readonly только для чтения. TypeScript не даст его поменять.\n\nСегодня такие же защиты будут в классах: private и readonly.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>readonly</em>', lead: 'Урок TS #2: поле только для чтения.', minutes: 2,
        code: 'interface Product {\n  readonly id: number;\n}\nconst p: Product = { id: 1 };\np.id = 2;', question: 'Что скажет TS?', choices: ['Ошибка: поле только для чтения', 'Всё хорошо', 'id станет 2', 'Ошибка только при запуске'], correct: 0,
        explain: 'readonly запрещает менять поле. Сегодня такая защита будет и в классах.', notes: 'Голосование.' },

      // ── без кода
      { self: 'Класс это чертёж: по нему создают объекты, у каждого свои данные.\n\nТак же по одному чертежу строят много домов, а жильцы в каждом свои.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Класс: чертёж <em>для объектов</em>', lead: 'Чертёж один, объектов сколько угодно.', minutes: 2,
        notes: 'Без кода. Спросите: «если перекрасить дверь в доме a, изменится ли дверь в доме b?» Нет: у каждого свои данные.' },

      // ── тема 1: класс, new и this
      { self: 'Это новая запись, её ещё не объясняли. Класс Cart: внутри список товаров, метод add добавляет, count считает. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'cls', tag: 'как думаете', section: 'Класс', title: 'Что <em>выведется</em>?', lead: 'Класс Cart: add добавляет, count считает.', minutes: 2,
        notes: 'Главная карточка вторая: у b свой пустой список. Это суть экземпляров.' },
      { self: 'Класс описывает поля, конструктор и методы. `constructor` запускается при `new` и заполняет поля.\n\n`new Product("Чай", 180)` создаёт объект по чертежу. У каждого объекта свои данные.\n\nВнутри метода `this` это тот объект, у которого вызвали метод.', id: 'class', focus: [[1, 3], [5, 8], [10, 12]], type: 'theory', tag: 'тема 1 из 5', section: 'Класс', title: 'Класс: <em>чертёж объекта</em>', lead: 'Поля, конструктор и методы в одном месте.', minutes: 2,
        file: 'main.ts', code: "class Product {\n  title: string;\n  price: number;\n\n  constructor(title: string, price: number) {\n    this.title = title;\n    this.price = price;\n  }\n\n  priceWith(discount: number): number {\n    return this.price - (this.price * discount) / 100;\n  }\n}\n\nconst tea = new Product(\"Чай\", 180);\ntea.priceWith(10);   // 162",
        items: [['Поля', 'Данные каждого объекта: title, price.', 'field — поле'], ['constructor', 'Запускается при `new` и заполняет поля.', 'constructor — конструктор'], ['Методы и this', '`this` это тот объект, у которого вызвали метод.', 'method — метод']],
        notes: 'Аналогия: класс это чертёж дома, объекты это дома. Чертёж один, домов сколько угодно.' },
      { self: 'Память по шагам: как два объекта одного класса живут отдельно. Листайте шаги.', type: 'memory', demo: 'instances', tag: 'память', section: 'Класс', title: 'Объекты <em>в памяти</em>', lead: 'Один класс, два независимых объекта.', minutes: 2,
        notes: 'Главное: методы общие, данные у каждого свои. this это объект слева от точки.' },
      { self: 'Проверьте себя: как внутри метода обратиться к полю price своего объекта?', type: 'quiz', vote: true, tag: 'проверка', section: 'Класс', title: 'Как взять <em>своё поле</em>?', lead: 'Внутри метода класса Product.', minutes: 2,
        question: 'Как внутри метода обратиться к полю price?', choices: ['this.price', 'price', 'Product.price', 'self.price'], correct: 0,
        explain: '`this` это объект, у которого вызвали метод. Его поле: `this.price`.', notes: 'Голосование. Частая ошибка: забытый this.' },

      // ── тема 2: private и readonly
      { self: 'Проверьте себя до объяснения: в корзине список товаров отмечен private. Что скажет TypeScript, если добавить товар в обход метода?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Модификаторы', title: 'Можно ли <em>снаружи</em>?', lead: 'private items: Product[]', minutes: 2,
        code: 'class Cart {\n  private items: Product[] = [];\n}\nconst cart = new Cart();\ncart.items.push(tea);', question: 'Что скажет TS?', choices: ['Ошибка: поле закрытое', 'Всё хорошо', 'push не сработает молча', 'Ошибка только при запуске'], correct: 0,
        explain: 'private закрывает поле: снаружи его не видно, менять можно только через методы класса.', notes: 'Голосование до объяснения. Слово private подсказывает ответ: пусть объяснят.' },
      { self: '`public` значит открыто всем, так по умолчанию. `private` видно только внутри класса: снаружи только через методы.\n\n`readonly` значит «читать можно, менять нельзя».\n\nЗачем: никто не положит в корзину что попало в обход метода add.', id: 'mods', focus: [[2, 2], [3, 3], [10, 11]], type: 'theory', tag: 'тема 2 из 5', section: 'Модификаторы', title: 'private, public, <em>readonly</em>', lead: 'Кто может видеть и менять поле.', minutes: 2,
        file: 'main.ts', code: "class Cart {\n  private items: Product[] = [];          // только внутри класса\n  public readonly createdAt = Date.now(); // читать можно, менять нет\n\n  add(p: Product): void {\n    this.items.push(p);                    // ✓ внутри можно\n  }\n}\n\nconst cart = new Cart();\ncart.items;           // ✗ TS2341: private\ncart.createdAt = 0;   // ✗ TS2540: readonly",
        items: [['public', 'Открыто всем: так по умолчанию.', 'public — открытое'], ['private', 'Только внутри класса, снаружи через методы.', 'private — закрытое'], ['Зачем', 'Никто не сломает корзину в обход `add`.', 'encapsulation — инкапсуляция']],
        notes: 'В JS есть свой синтаксис #items. В TS-проектах чаще private: его увидим в NestJS.' },
      { self: 'Попробуйте сами: список товаров корзины нельзя трогать снаружи. Какое слово вписать?', type: 'try', tag: 'пропуски', section: 'Модификаторы', title: 'Закройте <em>поле</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// список товаров: только через add и remove']], file: 'main.ts', task: 'Какое слово закроет поле?',
        how: 'class Cart {\n  ___ items: Product[] = [];\n}',
        answer: 'class Cart {\n  private items: Product[] = [];\n}',
        lines: [['private', 'поле видно только внутри класса.']],
        notes: 'Доп. вопрос: «а как тогда посмотреть, сколько товаров?» Через метод count().' },

      // ── тема 3: свойства в конструкторе
      { self: 'Новая короткая запись: модификатор прямо перед параметром конструктора. Есть ли такое поле? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'short', tag: 'как думаете', section: 'Короткая запись', title: 'Есть ли <em>такое поле</em>?', lead: 'Модификатор перед параметром конструктора.', minutes: 2,
        notes: 'Главная пара карточек: с public и без него. Без модификатора поля нет.' },
      { self: 'Модификатор `public`, `private` или `readonly` перед параметром конструктора сразу создаёт поле и заполняет его.\n\nТело конструктора пустое: присваивать вручную не нужно.\n\nВ NestJS вы увидите это сотни раз: `constructor(private usersService: UsersService) {}`.', id: 'short', focus: [[2, 9], [12, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Короткая запись', title: 'Свойства <em>в конструкторе</em>', lead: 'Короткая запись: так пишут почти все сервисы NestJS.', minutes: 2,
        file: 'main.ts', code: "// длинно\nclass Product {\n  readonly id: number;\n  title: string;\n  constructor(id: number, title: string) {\n    this.id = id;\n    this.title = title;\n  }\n}\n\n// коротко, то же самое\nclass Product2 {\n  constructor(public readonly id: number, public title: string) {}\n}",
        items: [['Модификатор в скобках', '`public`, `private`, `readonly` перед параметром создаёт поле.', 'parameter properties — свойства в параметрах'], ['Пустое тело', 'Присваивать вручную не нужно.', 'shorthand — короткая запись'], ['В NestJS', '`constructor(private service: Service) {}` встретится сотни раз.', 'NestJS']],
        notes: 'Покажите: наведите на Product2, у него те же поля id и title.' },
      { self: 'Проверьте себя: что делает запись `constructor(private logger: Logger) {}`?', type: 'quiz', vote: true, tag: 'проверка', section: 'Короткая запись', title: 'Что делает <em>эта запись</em>?', lead: 'constructor(private logger: Logger) {}', minutes: 2,
        question: 'Что делает constructor(private logger: Logger) {}?', choices: ['Создаёт закрытое поле logger и кладёт в него аргумент', 'Только принимает параметр, поля нет', 'Создаёт новый Logger', 'Ошибка: тело пустое'], correct: 0,
        explain: 'private перед параметром создаёт закрытое поле и сразу заполняет его аргументом.', notes: 'Голосование.' },

      // ── тема 4: implements
      { self: 'Проверьте себя до объяснения: класс обещает выполнить интерфейс хранилища, но метода load у него нет. Что будет?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Интерфейсы', title: 'Обещание <em>не выполнено</em>?', lead: 'CartStorage: save и load.', minutes: 2,
        code: 'interface CartStorage {\n  save(items: Product[]): void;\n  load(): Product[];\n}\nclass Broken implements CartStorage {\n  save(items: Product[]): void {}\n}', question: 'Что будет?', choices: ['Ошибка TS: класс не выполняет интерфейс', 'load добавится сам', 'Ничего', 'Ошибка только при вызове load'], correct: 0,
        explain: 'implements это обещание: у класса будут все методы интерфейса. Метода load нет, и TypeScript это покажет.', notes: 'Голосование до объяснения.' },
      { self: 'Интерфейс говорит, ЧТО класс должен уметь. Класс решает, КАК.\n\n`class MemoryStorage implements CartStorage` обещает: у класса будут все методы интерфейса с нужными типами. Забыли метод: ошибка.\n\nРеализаций может быть много: хранить в памяти, в localStorage, на сервере. Интерфейс один.', id: 'implements', focus: [[1, 4], [6, 10], [12, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Интерфейсы', title: 'implements: <em>обещание</em>', lead: 'Класс обещает, что у него есть все методы интерфейса.', minutes: 2,
        file: 'main.ts', code: "interface CartStorage {\n  save(items: Product[]): void;\n  load(): Product[];\n}\n\nclass MemoryStorage implements CartStorage {\n  private data: Product[] = [];\n  save(items: Product[]): void { this.data = [...items]; }\n  load(): Product[] { return [...this.data]; }\n}\n\nclass BrokenStorage implements CartStorage {\n  save(items: Product[]): void {}\n}   // ✗ нет метода load",
        items: [['Контракт', 'Интерфейс говорит что уметь, класс решает как.', 'interface — контракт'], ['Проверка', 'Забыли метод или не тот тип: ошибка.', 'implements — реализует'], ['Разные реализации', 'В памяти, в localStorage, на сервере: интерфейс один.', 'implementation — реализация']],
        notes: 'Аналогия: розетка. Интерфейс это форма розетки, реализации это разные приборы, которые в неё подходят.' },
      { self: 'Попробуйте сами: класс обещает выполнить интерфейс хранилища. Какое слово вписать?', type: 'try', tag: 'пропуски', section: 'Интерфейсы', title: 'Пообещайте <em>интерфейс</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// хранилище в памяти по интерфейсу CartStorage']], file: 'main.ts', task: 'Какое слово между классом и интерфейсом?',
        how: 'class MemoryStorage ___ CartStorage {\n  save(items: Product[]): void { … }\n  load(): Product[] { … }\n}',
        answer: 'class MemoryStorage implements CartStorage {\n  save(items: Product[]): void { … }\n  load(): Product[] { … }\n}',
        lines: [['implements', 'класс обещает все методы интерфейса.']],
        notes: 'Не путать: extends для наследования классов, implements для интерфейса.' },

      // ── тема 5: зависимость через конструктор
      { self: 'Проверьте себя до объяснения: сервис заказа сам создаёт логгер внутри. Как в тесте подставить тихий логгер, который не пишет в консоль?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Зависимости', title: 'Как <em>заменить помощника</em>?', lead: 'Сервис сам пишет new ConsoleLogger() внутри.', minutes: 2,
        code: 'class OrderService {\n  private logger = new ConsoleLogger();\n}', question: 'Как в тесте подставить другой логгер?', choices: ['Никак: придётся менять код сервиса', 'Передать его в new OrderService', 'Сделать поле public', 'Через static'], correct: 0,
        explain: 'Когда помощник создаётся внутри, снаружи его не заменить. Решение: передавать его в конструктор.', notes: 'Голосование до объяснения.' },
      { self: 'Класс не создаёт помощника сам: его передают снаружи в конструктор. Это внедрение зависимостей.\n\nСервис знает только интерфейс Logger, а какой логгер подставить, решают снаружи: в приложении пишем в консоль, в тесте собираем сообщения в массив.\n\nЭто ядро NestJS: фреймворк сам создаёт классы и передаёт им зависимости.', id: 'di', focus: [[1, 2], [11, 12], [13, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Зависимости', title: 'Зависимость <em>через конструктор</em>', lead: 'Класс не создаёт помощника сам, его передают снаружи.', minutes: 2,
        file: 'main.ts', code: "class OrderService {\n  constructor(private logger: Logger) {}\n\n  checkout(cart: Cart): number {\n    const sum = cart.total();\n    this.logger.log(\"Заказ на \" + sum + \" сом\");\n    return sum;\n  }\n}\n\n// в приложении: пишем в консоль\nnew OrderService(new ConsoleLogger());\n// в тесте: собираем сообщения в массив\nnew OrderService(new MemoryLogger());",
        items: [['Не new внутри', 'Сервис не знает, какой логгер. Знает только интерфейс.', 'dependency — зависимость'], ['Передали снаружи', 'Нужную реализацию подставили в конструктор.', 'dependency injection — внедрение зависимостей'], ['Легко тестировать', 'В тесте подставляем логгер, который собирает сообщения.', 'mock — подмена']],
        notes: 'Это ядро NestJS: фреймворк сам создаёт классы и передаёт им зависимости в конструктор.' },
      { self: 'Проверьте себя: зачем передавать логгер в конструктор, а не создавать внутри?', type: 'quiz', vote: true, tag: 'проверка', section: 'Зависимости', title: 'Зачем <em>через конструктор</em>?', lead: 'constructor(private logger: Logger) {}', minutes: 2,
        question: 'Зачем передавать logger в конструктор, а не создавать внутри?', choices: ['Помощника легко заменить, например на тестовый', 'Так быстрее работает', 'Иначе TS не скомпилирует', 'Чтобы logger был public'], correct: 0,
        explain: 'Помощник приходит снаружи: в приложении один, в тесте другой. Код сервиса не меняется.', notes: 'Голосование. Подведите к практике: корзина-класс.' },
      { focus: [[8, 13], [9, 11], [2, 4]], self: 'Коротко: это встретите в чужом коде. `extends` строит класс-наследник: он получает всё от родителя. В конструкторе наследника первой строкой `super(…)`.\n\n`static` это поле самого класса, а не объекта: `Account.count`.', id: 'static', type: 'theory', tag: 'ещё', section: 'Ещё', title: 'Наследование и <em>static</em>', lead: 'Коротко: встретите в чужом коде.', minutes: 2,
        file: 'main.ts', code: "class Account {\n  static count = 0;                 // у класса, не у объекта\n  protected balance = 0;\n  constructor(public owner: string) { Account.count++; }\n  deposit(n: number): void { this.balance += n; }\n}\n\nclass Savings extends Account {\n  constructor(owner: string, private rate: number) {\n    super(owner);                   // сначала конструктор родителя\n  }\n  addInterest(): void { this.deposit((this.balance * this.rate) / 100); }\n}",
        items: [['extends', 'Наследник получает всё от родителя и добавляет своё.', 'inheritance — наследование'], ['super', 'Конструктор родителя: первой строкой.', 'super'], ['static', 'Поле самого класса: `Account.count`.', 'static — статический']],
        notes: 'Предупредите: наследование быстро запутывает. Чаще лучше передать нужный объект в конструктор.' },

      { self: 'Типичные ошибки с классами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Классические ошибки с классами.', minutes: 3,
        notes: 'Особенно частая: забытый this.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>корзина-класс</em>', lead: 'Product, Cart, хранилище через интерфейс и конструктор.', minutes: 25,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md. Где многие застряли, покажите шаг на экране и спросите: «кто может менять это поле?»' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока. Домашка: корзина и заказ.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: банковский счёт. Баланс за private, история операций, static и наследник.\n\nПосле каждого шага запускайте npm run check: 0 ошибок.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>банковский счёт</em>', lead: 'Баланс за private, история операций, static и наследник.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «кто может менять баланс?» Не успели: по желанию дома.' },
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
