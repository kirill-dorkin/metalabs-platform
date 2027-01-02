/* TypeScript #5. Классы и ООП
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (новые рисунки «чертёж» и «дома»), у каждой темы вопрос до объяснения и действие после.
   «Память» по шагам (экземпляры и this) оставлена. Задания практики и домашнее задание прежние.
   23.12 (Кирилл: «темы понятно разбирались даже для новичка»): this нигде раньше не объясняли, поэтому разминка теперь
   про объект JS #11, а this разобран в теме 1; implements и внедрение зависимости на одном примере Logger (как в домашнем
   задании), чтобы в теме 5 не было незнакомых классов; добавлен геттер get и instanceof (нужны в домашнем задании);
   «без кода» ведёт от чертежа к new в коде.
   24.12: практика урока тоже на Logger и OrderService, как темы 4–5 (было хранилище CartStorage, которого в уроке нет);
   в шаге «Корзина» геттер get count (Кирилл 23.12: геттер обязательный, наследование только в дополнительном задании).
   01.01: вместо «Печатаем код» проект урока «Битва роботов» (банковский счёт уже есть в дополнительном задании). Домашнее: 7 шагов
   и бонус, вместо логгера из практики доставка: курьер и самовывоз (docs/PRACTICE.md). Практика теперь про плейлист: те же приёмы, что
   на слайдах (помощник там Speaker, устроен как Logger), но код нельзя переписать со слайда или перенести в домашнюю корзину. */
(() => {
  window.LESSON = {
    track: 'ts', n: 5, title: 'Классы и ООП', standard: 2,
    methods: ['class', 'constructor', 'new', 'this', 'private', 'readonly', 'implements', 'extends', 'super', 'static'],
    materials: {
      joint: { title: 'Практика: плейлист на классах', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      solo: { title: 'Дополнительно: банковский счёт', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
      homework: { title: 'Домашнее задание: корзина и заказ', files: ['src/main.ts', 'package.json', 'tsconfig.json'] },
    },
    platform: {
      homework: `«Корзина и заказ»

Интернет-магазин на классах: товар со скидкой, корзина с закрытым списком, курьер и самовывоз по одному интерфейсу и заказ, который получает корзину и доставку через конструктор. Так устроены сервисы в NestJS.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. В src/main.ts только задание в комментариях. Код пишите под каждым шагом.
4. Запуск: npm start. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• класс Product: поля прямо в конструкторе, закрытая скидка, геттер цены со скидкой;
• класс Cart: закрытый список с количеством, сколько штук, строки и сумма;
• интерфейс Delivery и два класса по нему: курьер и самовывоз;
• класс Order: корзину и доставку получает через конструктор;
• чек заказа массивом строк.

В шагах написано, какой нужен результат, а код вы пишете сами. В конце есть бонус по желанию: новая доставка без правок в классе Order.

В конце main.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Создать объект по классу', 'class', 'Класс это чертёж: `new` создаёт объект, `this` в методе это сам объект'],
        ['Закрыть поле от изменений снаружи', 'mods', '`private` видно только внутри класса, `readonly` нельзя менять'],
        ['Объявить свойства прямо в конструкторе', 'short', '`constructor(private name: string) {}` создаёт и заполняет поле'],
        ['Написать класс по интерфейсу', 'implements', '`implements` проверяет, что у класса есть все методы интерфейса'],
        ['Передать классу помощника через конструктор', 'di', 'Класс получает помощника снаружи и не создаёт его сам'],
      ],
    },
    end: {
      next: 'TypeScript в браузере: DOM, fetch и перенос мини-проекта на TS.',
    },

    // «Без кода» (шаблон движка scene): чертёж → дома по нему (двери разного цвета: у каждого свои данные) → то же в коде через new
    scene: {
      main: {
        steps: [
          { art: 'plan', label: 'Чертёж', tag: 'class House', say: 'На чертеже видно, где стены, окна и дверь. Жить в чертеже нельзя: это только описание дома.' },
          { art: 'houses', label: 'Дома по чертежу', names: ['a', 'b', 'c'], say: 'По одному чертежу построили три дома. Устроены одинаково, но дверь у каждого своего цвета.' },
          { art: 'editor', label: 'Класс в коде', lines: ['class House { … }', 'const a = new House();', 'const b = new House();'], bad: [2, 10, 21], ok: true, tip: 'новый дом', say: 'В коде чертёж называется классом. Слово new строит по нему новый объект.' },
        ],
        sum: 'Класс это чертёж: new строит по нему объекты, у каждого свои данные.',
        term: 'class — класс',
      },
    },

    memory: {
      instances: {
        code: 'class Cart {\n  private items: string[] = [];\n  add(title: string): void {\n    this.items.push(title);\n  }\n  count(): number {\n    return this.items.length;\n  }\n}\n\nconst a = new Cart();\nconst b = new Cart();\na.add("Чай");\nb.add("Кофе");\nb.add("Сок");\nconsole.log(a.count(), b.count());',
        steps: [
          { line: [1, 2, 3, 4, 5, 6, 7, 8, 9], label: 'Класс это только чертёж. Объектов в памяти ещё нет.', term: 'class — класс', vars: [], heap: [] },
          { line: 11, label: '`new Cart()` создал по чертежу объект-экземпляр со своим пустым `items`.', term: 'instance — экземпляр', vars: [['a', { ref: 1 }, 'new']], heap: [{ id: 1, kind: 'Cart', props: [['items', '[]']], fresh: true }] },
          { line: 12, label: 'Второй `new` создал второй объект. Он не связан с первым.', vars: [['a', { ref: 1 }], ['b', { ref: 2 }, 'new']], heap: [{ id: 1, kind: 'Cart', props: [['items', '[]']] }, { id: 2, kind: 'Cart', props: [['items', '[]']], fresh: true }] },
          { line: [13, 4], label: '`a.add("Чай")`: внутри метода `this` это `a`. Меняется только его список.', term: 'this — этот объект', vars: [['a', { ref: 1 }], ['b', { ref: 2 }]], heap: [{ id: 1, kind: 'Cart', props: [['items', '["Чай"]', 'changed']] }, { id: 2, kind: 'Cart', props: [['items', '[]']] }] },
          { line: [14, 15], label: 'Теперь `this` это `b`. Тот же метод, другие данные.', vars: [['a', { ref: 1 }], ['b', { ref: 2 }]], heap: [{ id: 1, kind: 'Cart', props: [['items', '["Чай"]']] }, { id: 2, kind: 'Cart', props: [['items', '["Кофе", "Сок"]', 'changed']] }] },
          { line: 16, label: 'Методы общие (в чертеже), данные у каждого свои. `items` закрыт словом private: снаружи `a.items` TS не даст.', term: 'encapsulation — инкапсуляция', vars: [['a', { ref: 1 }], ['b', { ref: 2 }]], heap: [{ id: 1, kind: 'Cart', props: [['items', '["Чай"]']] }, { id: 2, kind: 'Cart', props: [['items', '["Кофе", "Сок"]']] }], logs: ['1 2'] },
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
          ['const a = new Cart();\nconsole.log(a instanceof Cart);', 'true', 'boolean', 'Что выведется?', 'instanceof проверяет, создан ли объект по этому классу.'],
          ['const a = new Cart();\nconst b = a;\nb.add("Чай");\nconsole.log(a.count());', '1', 'number', 'Что выведется?', '`b = a` не строит новый объект: обе переменные ведут к одной корзине. Новый объект создаёт только new.'],
        ],
      },
      short: {
        prompt: 'есть ли такое поле?', cols: 2,
        items: [
          ['class P {\n  constructor(public title: string) {}\n}\nnew P("Чай").title;', 'есть', 'boolean', 'Есть поле title?', 'public перед параметром создал поле.'],
          ['class P {\n  constructor(title: string) {}\n}\nnew P("Чай").title;', 'ошибка', 'error', 'Есть поле title?', 'Без модификатора это просто параметр, поля нет.'],
          ['class C {\n  constructor(private owner: string) {}\n  hello() { return "Корзина " + this.owner; }\n}', 'всё верно', 'boolean', 'Что скажет TS?', 'Внутри класса private-поле доступно.'],
          ['new C("Айдай").owner;', 'ошибка', 'error', 'Что скажет TS?', 'Снаружи private-поле не видно.'],
        ],
      },
    },

    slides: [
      { self: 'Тема урока: классы. Класс это чертёж: в нём поля, конструктор и методы. По одному чертежу создают сколько угодно объектов. На классах построен NestJS: на нём мы позже напишем сервер.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.', type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Теорию ООП не углубляем: учим то, что понадобится в NestJS.' },
      { self: 'Разминка по уроку JS #11: товар это объект с полями title и price. Два товара: два объекта, каждый написан вручную.\n\nА если товаров сто? Сто раз писать одни и те же поля долго, и в одном из них легко ошибиться в названии. Сегодня научимся писать чертёж один раз: класс.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>объект</em>', lead: 'Урок JS #11: объекты.', minutes: 2,
        code: 'const tea = { title: "Чай", price: 180 };\nconst coffee = { title: "Кофе", price: 250 };\nconsole.log(tea.price + coffee.price);', question: 'Что выведется?', choices: ['430', '180250', 'undefined', 'Ошибка'], correct: 0,
        explain: 'Цены это числа, 180 + 250 = 430. Каждый товар мы написали вручную. Сто товаров: сто одинаковых объектов. Сегодня чертёж для них: класс.', notes: 'Голосование. После разбора спросите: «как сделать сто таких товаров и не ошибиться в названии поля?» Подведите к чертежу.' },
      { self: 'Разминка по уроку TS #2: поле readonly только для чтения. TypeScript не даст его поменять.\n\nСегодня такие же защиты будут в классах: private и readonly.', type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>readonly</em>', lead: 'Урок TS #2: поле только для чтения.', minutes: 2,
        code: 'interface Product {\n  readonly id: number;\n}\nconst p: Product = { id: 1 };\np.id = 2;', question: 'Что скажет TS?', choices: ['Всё хорошо', 'Ошибка: поле только для чтения', 'id станет 2', 'Ошибка только при запуске'], correct: 1,
        explain: 'readonly запрещает менять поле. Сегодня такая защита будет и в классах.', notes: 'Голосование.' },

      // ── без кода
      { self: 'Класс это чертёж: по нему создают объекты, у каждого свои данные.\n\nТак же по одному чертежу строят много домов: устроены они одинаково, а дверь у каждого своя.\n\nЛистайте шаги кнопкой «Следующий шаг».', type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Класс: чертёж <em>для объектов</em>', lead: 'Чертёж один, объектов сколько угодно.', minutes: 2,
        notes: 'Без кода. На втором шаге спросите: «если перекрасить дверь в доме a, изменится ли дверь в доме b?» Нет: у каждого дома свои данные. На третьем: new это бригада, которая строит дом по чертежу.' },

      // ── тема 1: класс, new и this
      { self: 'Это новая запись, её ещё не объясняли. Класс Cart: внутри список товаров, метод add добавляет товар, count считает товары. Подумайте над каждой карточкой и только потом откройте её.', type: 'guess', demo: 'cls', tag: 'как думаете', section: 'Класс', title: 'Что <em>выведется</em>?', lead: 'Класс Cart: add добавляет, count считает.', minutes: 2,
        notes: 'Главная карточка вторая: у b свой пустой список. Это суть объектов по классу.' },
      { self: 'Раньше товар писали объектом вручную. Теперь пишем чертёж один раз.\n\nВверху поля: какие данные будут у каждого товара. `constructor` запускается при `new` и заполняет поля.\n\n`new Product("Чай", 180)` создаёт новый объект по чертежу.\n\nМетод это функция внутри класса. Внутри метода `this` значит «тот объект, у которого вызвали метод»: в `tea.priceWith(10)` это tea.', id: 'class', focus: [[1, 7], [13, 13], [8, 10]], type: 'theory', tag: 'тема 1 из 5', section: 'Класс', title: 'Класс: <em>чертёж объекта</em>', lead: 'Поля, конструктор и методы.', minutes: 2,
        file: 'main.ts', code: 'class Product {\n  title: string;\n  price: number;\n  constructor(title: string, price: number) {\n    this.title = title;\n    this.price = price;\n  }\n  priceWith(discount: number): number {\n    return this.price - (this.price * discount) / 100;\n  }\n}\n\nconst tea = new Product("Чай", 180);\nconsole.log(tea.priceWith(10)); // 162',
        items: [['Поля и constructor', 'Данные товара. constructor заполняет их.', 'constructor — конструктор'], ['new', 'Создаёт объект и запускает constructor.', 'instance — экземпляр'], ['Метод и this', 'В `tea.priceWith(10)` `this` это tea.', 'this — этот объект']],
        notes: 'Шаг 1: сравните с объектом из разминки, поля те же, но написаны один раз. Шаг 2: new вызывает constructor, аргументы "Чай" и 180 попадают в title и price. Шаг 3: спросите «что такое this в tea.priceWith(10)?» Ответ: tea, объект слева от точки.' },
      { self: 'Память по шагам: как два объекта одного класса живут отдельно. Листайте шаги.', type: 'memory', demo: 'instances', tag: 'память', section: 'Класс', title: 'Объекты <em>в памяти</em>', lead: 'Один класс, два независимых объекта.', minutes: 2,
        notes: 'Главное: методы общие, данные у каждого свои. this это объект слева от точки.' },
      { self: 'Проверьте себя: как внутри метода обратиться к полю price своего объекта?', type: 'quiz', vote: true, tag: 'проверка', section: 'Класс', title: 'Как взять <em>своё поле</em>?', lead: 'Внутри метода класса Product.', minutes: 2,
        question: 'Как внутри метода обратиться к полю price?', choices: ['Product.price', 'price', 'this.price', 'self.price'], correct: 2,
        explain: '`this` это объект, у которого вызвали метод. Его поле: `this.price`. Просто `price` TypeScript не найдёт.', notes: 'Голосование. Частая ошибка: забытый this. self пишут в Python, в TypeScript его нет.' },

      // ── тема 2: private и readonly
      { self: 'Проверьте себя до объяснения: в корзине список товаров отмечен private. Что скажет TypeScript, если добавить товар в обход метода?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Модификаторы', title: 'Можно ли <em>снаружи</em>?', lead: 'private items: Product[]', minutes: 2,
        code: 'class Cart {\n  private items: Product[] = [];\n}\nconst cart = new Cart();\ncart.items.push(tea);', question: 'Что скажет TS?', choices: ['Всё хорошо', 'Ошибка: поле закрытое', 'push не сработает молча', 'Ошибка только при запуске'], correct: 1,
        explain: 'private закрывает поле: снаружи его не видно, менять можно только через методы класса.', notes: 'Голосование до объяснения. Слово private подсказывает ответ: пусть объяснят, что оно значит.' },
      { self: 'Без слова перед полем оно открыто всем: это `public`, так по умолчанию.\n\n`private` значит «только внутри класса». Снаружи список меняют только методом `add`, а он проверяет лимит.\n\n`readonly` значит «прочитать можно, менять нельзя».\n\nОбе ошибки TypeScript подчеркнёт в редакторе, до запуска.', id: 'mods', focus: [[2, 2], [3, 3], [10, 13]], type: 'theory', tag: 'тема 2 из 5', section: 'Модификаторы', title: 'private, public, <em>readonly</em>', lead: 'Кто может видеть и менять поле.', minutes: 2,
        file: 'main.ts', code: 'class Cart {\n  private items: Product[] = [];   // только внутри класса\n  readonly limit = 20;             // читать можно, менять нельзя\n\n  add(p: Product): void {\n    if (this.items.length < this.limit) this.items.push(p);\n  }\n}\n\nconst cart = new Cart();\ncart.add(tea);           // ✓ через метод\ncart.items.push(tea);    // ✗ TS2341: private\ncart.limit = 100;        // ✗ TS2540: readonly',
        items: [['private', 'Только внутри класса. Снаружи через `add`.', 'private — закрытое'], ['readonly', 'Прочитать можно, записать нельзя.', 'readonly — только чтение'], ['Снаружи', 'Обход метода подчеркнёт TypeScript.', 'encapsulation — инкапсуляция']],
        notes: 'Зачем private: add проверяет лимит в 20 товаров, а push снаружи этот лимит обошёл бы. В JS есть свой синтаксис #items, в TS-проектах чаще private: его увидим в NestJS.' },
      { self: 'Попробуйте сами: список товаров корзины нельзя трогать снаружи. Какое слово вписать?', type: 'try', tag: 'пропуски', section: 'Модификаторы', title: 'Закройте <em>поле</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// список товаров: только через add и remove']], file: 'main.ts', task: 'Какое слово закроет поле?',
        how: 'class Cart {\n  ___ items: Product[] = [];\n}',
        answer: 'class Cart {\n  private items: Product[] = [];\n}',
        lines: [['private', 'поле видно только внутри класса.']],
        notes: 'Доп. вопрос: «а как тогда снаружи узнать, сколько товаров?» Ответ на следующем слайде: геттер.' },
      { self: 'Список закрыт, а снаружи хочется узнать, сколько в корзине товаров.\n\nГеттер это метод со словом `get` впереди. Снаружи его читают как поле, без скобок: `cart.count`.\n\nЗаписать в геттер нельзя: `cart.count = 5` TypeScript подчеркнёт.', id: 'getter', focus: [[8, 10], [14, 14]], type: 'theory', tag: 'ещё', section: 'Модификаторы', title: 'Геттер <em>get</em>', lead: 'Поле закрыто, а количество видно.', minutes: 2,
        file: 'main.ts', code: 'class Cart {\n  private items: Product[] = [];\n\n  add(p: Product): void {\n    this.items.push(p);\n  }\n\n  get count(): number {\n    return this.items.length;\n  }\n}\n\nconst cart = new Cart();\nconsole.log(cart.count);   // 0, без скобок',
        items: [['get перед методом', 'Метод считает значение, когда его читают.', 'getter — геттер'], ['Без скобок', 'Читают как поле: `cart.count`. Записать нельзя.', 'read-only — только чтение']],
        notes: 'Спросите: «что выведет cart.count после двух add?» Ответ 2: геттер считает каждый раз заново. В домашнем задании геттер count у корзины.' },

      // ── тема 3: свойства в конструкторе
      { self: 'Новая короткая запись: модификатор прямо перед параметром конструктора. Есть ли такое поле? Подумайте и только потом откройте карточку.', type: 'guess', demo: 'short', tag: 'как думаете', section: 'Короткая запись', title: 'Есть ли <em>такое поле</em>?', lead: 'Модификатор перед параметром конструктора.', minutes: 2,
        notes: 'Главная пара карточек: с public и без него. Без модификатора поля нет.' },
      { self: 'Сверху класс Product из темы 1: `title` стоит в трёх местах (поле, параметр конструктора, строка `this.title = title`), `price` тоже.\n\nСнизу то же самое одной строкой. Модификатор `public`, `private` или `readonly` перед параметром конструктора сам создаёт поле и кладёт в него аргумент. Тело конструктора пустое.\n\nВ NestJS так написан каждый сервис: `constructor(private users: UsersService) {}`.', id: 'short', focus: [[2, 9], [13, 13], [12, 14]], type: 'theory', tag: 'тема 3 из 5', section: 'Короткая запись', title: 'Свойства <em>в конструкторе</em>', lead: 'Поле одной записью.', minutes: 2,
        file: 'main.ts', code: '// было: поле, параметр, присваивание\nclass ProductLong {\n  title: string;\n  price: number;\n  constructor(title: string, price: number) {\n    this.title = title;\n    this.price = price;\n  }\n}\n\n// стало: то же самое\nclass Product {\n  constructor(public title: string, public price: number) {}\n}',
        items: [['Длинно', '`title` в трёх местах.', 'field — поле'], ['public в скобках', 'Создаёт поле и кладёт в него аргумент.', 'parameter property — свойство в параметре'], ['Так в NestJS', 'Сервис: `constructor(private users: UsersService) {}`.', 'NestJS']],
        notes: 'Покажите в редакторе: наведите на new Product("Чай", 180).title, поле есть. Спросите: «сколько строк сэкономили?» Пять: было 8, стало 3.' },
      { self: 'Проверьте себя: что делает запись `constructor(private owner: string) {}`?', type: 'quiz', vote: true, tag: 'проверка', section: 'Короткая запись', title: 'Что делает <em>эта запись</em>?', lead: 'constructor(private owner: string) {}', minutes: 2,
        question: 'Что делает constructor(private owner: string) {}?', choices: ['Только принимает параметр, поля нет', 'Создаёт закрытое поле owner и кладёт в него аргумент', 'Создаёт открытое поле owner', 'Ошибка: тело пустое'], correct: 1,
        explain: 'private перед параметром создаёт закрытое поле и сразу заполняет его аргументом. Внутри класса оно доступно как `this.owner`.', notes: 'Голосование.' },

      // ── тема 4: implements
      { self: 'Проверьте себя до объяснения: интерфейс Logger требует метод log. Класс обещает его выполнить, но назвал метод write. Что будет?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Интерфейсы', title: 'Обещание <em>не выполнено</em>?', lead: 'Logger требует метод log.', minutes: 2,
        code: 'interface Logger {\n  log(message: string): void;\n}\nclass FileLogger implements Logger {\n  write(message: string): void {}\n}', question: 'Что будет?', choices: ['log добавится сам', 'Всё хорошо: write подойдёт', 'Ошибка TS: в классе нет метода log', 'Ошибка только при вызове log'], correct: 2,
        explain: 'implements это обещание: у класса будут все методы интерфейса с теми же именами. Метода log нет, и TypeScript это покажет.', notes: 'Голосование до объяснения. Метод в интерфейсе пишут как функцию без тела: имя, параметры, тип результата.' },
      { self: 'Интерфейс говорит, ЧТО класс должен уметь. Метод в интерфейсе пишут без тела: имя, параметры и тип результата.\n\n`class ConsoleLogger implements Logger` обещает: у класса будет метод `log` с такими типами. Забыли метод или ошиблись в имени: ошибка.\n\nКлассов по одному интерфейсу может быть много: один печатает в консоль, другой складывает сообщения в массив.', id: 'implements', focus: [[1, 3], [5, 7], [9, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Интерфейсы', title: 'implements: <em>класс по интерфейсу</em>', lead: 'Класс обещает методы интерфейса.', minutes: 2,
        file: 'main.ts', code: 'interface Logger {\n  log(message: string): void;\n}\n\nclass ConsoleLogger implements Logger {\n  log(message: string): void { console.log("[LOG] " + message); }\n}\n\nclass MemoryLogger implements Logger {\n  messages: string[] = [];\n  log(message: string): void {\n    this.messages.push(message);\n  }\n}',
        items: [['Интерфейс Logger', 'Что уметь: метод `log`, без тела.', 'interface — интерфейс'], ['implements', 'Нет метода из интерфейса: ошибка.', 'implements — реализует'], ['Второй класс', 'Тот же `log`, сообщения в массиве.', 'implementation — реализация']],
        notes: 'Аналогия: розетка. Интерфейс это форма розетки, классы это разные приборы с подходящей вилкой. Оба класса понадобятся в следующей теме.' },
      { self: 'Попробуйте сами: класс обещает выполнить интерфейс Logger. Какое слово вписать?', type: 'try', tag: 'пропуски', section: 'Интерфейсы', title: 'Пообещайте <em>интерфейс</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// логгер, который печатает в консоль, по интерфейсу Logger']], file: 'main.ts', task: 'Какое слово между классом и интерфейсом?',
        how: 'class ConsoleLogger ___ Logger {\n  log(message: string): void { … }\n}',
        answer: 'class ConsoleLogger implements Logger {\n  log(message: string): void { … }\n}',
        lines: [['implements', 'класс обещает все методы интерфейса.']],
        notes: 'Не путать: extends для наследования классов, implements для интерфейса.' },

      // ── тема 5: зависимость через конструктор
      { self: 'Проверьте себя до объяснения: сервис заказа сам создаёт ConsoleLogger внутри. Можно ли собрать его сообщения в MemoryLogger, не меняя код сервиса?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Зависимости', title: 'Как <em>заменить помощника</em>?', lead: 'Сервис сам пишет new ConsoleLogger() внутри.', minutes: 2,
        code: 'class OrderService {\n  private logger = new ConsoleLogger();\n  checkout(total: number): void {\n    this.logger.log("Заказ на " + total + " сом");\n  }\n}', question: 'Как подставить MemoryLogger?', choices: ['Передать его в new OrderService()', 'Никак: придётся менять код сервиса', 'Передать его в checkout', 'TypeScript заменит сам'], correct: 1,
        explain: 'Логгер создаётся внутри, и снаружи его не заменить. У конструктора нет параметров, у checkout только число. Решение: передавать логгер в конструктор.', notes: 'Голосование до объяснения. Если выбрали «Передать его в new OrderService()», спросите: «а где у OrderService параметр для логгера?»' },
      { self: 'Сервис не создаёт логгер сам: его передают снаружи в конструктор. Это внедрение зависимостей. Зависимость это помощник, без которого класс не работает.\n\nТип параметра `Logger` это интерфейс из темы 4. Подойдёт любой класс, который его выполняет: ConsoleLogger или MemoryLogger.\n\nВ программе сообщения идут в консоль, в проверке собираются в массив. Код OrderService при этом не меняется. Так устроен NestJS: он сам создаёт классы и передаёт им зависимости в конструктор.', id: 'di', focus: [[2, 2], [9, 10], [11, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Зависимости', title: 'Помощник <em>через конструктор</em>', lead: 'Помощника передают снаружи.', minutes: 2,
        file: 'main.ts', code: 'class OrderService {\n  constructor(private logger: Logger) {}\n\n  checkout(total: number): void {\n    this.logger.log("Заказ на " + total + " сом");\n  }\n}\n\n// в программе: сообщения в консоль\nnew OrderService(new ConsoleLogger()).checkout(4500);\n// в проверке: сообщения в массив\nconst memory = new MemoryLogger();\nnew OrderService(memory).checkout(4500);\nconsole.log(memory.messages); // ["Заказ на 4500 сом"]',
        items: [['Помощник в скобках', 'Сервис знает только интерфейс Logger.', 'dependency — зависимость'], ['Подставили снаружи', 'Логгер выбирают при `new OrderService(…)`.', 'dependency injection — внедрение зависимостей'], ['Другой помощник', 'MemoryLogger собрал сообщение в массив.', 'mock — подмена']],
        notes: 'Вывод программы: «[LOG] Заказ на 4500 сом», потом массив с одним сообщением. Спросите: «что поменяли в OrderService, чтобы сообщения ушли в массив?» Ничего.' },
      { self: 'Проверьте себя: зачем передавать логгер в конструктор, а не создавать внутри?', type: 'quiz', vote: true, tag: 'проверка', section: 'Зависимости', title: 'Зачем <em>через конструктор</em>?', lead: 'constructor(private logger: Logger) {}', minutes: 2,
        question: 'Зачем передавать logger в конструктор, а не создавать внутри?', choices: ['Чтобы logger был public', 'Так быстрее работает', 'Иначе TS не скомпилирует', 'Помощника легко заменить, например на тестовый'], correct: 3,
        explain: 'Помощник приходит снаружи: в программе один, в проверке другой. Код сервиса не меняется.', notes: 'Голосование. Подведите к практике: плейлист на классах.' },
      { focus: [[8, 11], [10, 10], [3, 3], [2, 2]], self: 'Коротко: это встретите в чужом коде и в дополнительном задании. `extends` строит класс-наследник: он получает поля и методы родителя. В конструкторе наследника первой строкой `super(…)`: он вызывает конструктор родителя.\n\n`protected` как `private`, но поле видно и наследнику.\n\n`static` это поле самого класса, а не объекта: `Account.count`.', id: 'static', type: 'theory', tag: 'ещё', section: 'Ещё', title: 'Наследование и <em>static</em>', lead: 'Коротко: встретите в чужом коде.', minutes: 2,
        file: 'main.ts', code: 'class Account {\n  static count = 0;                 // у класса, не у объекта\n  protected balance = 0;            // видно и наследнику\n  constructor(public owner: string) { Account.count++; }\n  deposit(n: number): void { this.balance += n; }\n}\n\nclass Savings extends Account {\n  constructor(owner: string, private rate: number) {\n    super(owner);                   // сначала конструктор родителя\n  }\n  addInterest(): void { this.deposit((this.balance * this.rate) / 100); }\n}',
        items: [['extends', 'Наследник получает всё от родителя.', 'inheritance — наследование'], ['super', 'Конструктор родителя, первой строкой.', 'super'], ['protected', 'Как private, но видно наследнику.', 'protected — защищённое'], ['static', 'Поле класса: `Account.count`.', 'static — статический']],
        notes: 'Предупредите: наследование быстро запутывает. Чаще передают нужный объект в конструктор, как в теме 5.' },

      { self: 'Типичные ошибки с классами. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Частые ошибки с классами.', minutes: 3,
        notes: 'Особенно частая: забытый this.' },
      { type: 'type', project: 'Битва роботов', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Битва роботов»</em>', lead: 'Печатаете классы, и бойцы выходят на арену.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, каждый шаг сразу работает. В конце проект можно скачать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, на том же устройстве продолжат с того же места. Спросите: «почему удар по Грому не меняет здоровье Искры?» У каждого робота своё поле hp. Кто закончил, пусть даст Искре молот: меняется одна строка с new, класс Robot остаётся прежним.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. В конце npm run check: 0 ошибок.', type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>плейлист на классах</em>', lead: 'Song, Playlist с геттером, колонка через интерфейс и конструктор.', minutes: 15,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете. Где многие застряли, покажите шаг на экране и спросите: «кто может менять это поле?» Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя по пунктам на слайде. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.', type: 'end', section: 'Итог', minutes: 3,
        notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Домашка: корзина и заказ.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Все слайды»).', type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>', lead: 'Весь урок одной страницей: откройте кнопкой ниже или сохраните в PDF.', minutes: 1,
        notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: банковский счёт. Баланс за private, история операций, static и наследник.\n\nПосле каждого шага запускайте npm run check: 0 ошибок.', type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>банковский счёт</em>', lead: 'Баланс за private, история операций, static и наследник.', minutes: 15,
        notes: 'Для тех, кто сделал практику урока раньше. Спрашивайте: «кто может менять баланс?» Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Забыли this', problem: 'Хотели добавлять товары в корзину, а TS пишет: «Cannot find name \'items\'».', ask: 'Как обратиться к полю объекта внутри класса?', bad: 'class Cart {\n  private items: string[] = [];\n  add(t: string) { items.push(t); }\n}\n// Cannot find name \'items\'', good: 'add(t: string) { this.items.push(t); }', why: 'Поле объекта внутри метода берут только через `this.`.' },
      { title: 'Забыли new', problem: 'Хотели создать корзину, а TS пишет: «is not callable».', ask: 'Чего не хватает перед Cart()?', bad: 'const cart = Cart();\n// Value of type \'typeof Cart\' is not callable', good: 'const cart = new Cart();', why: 'Объект по классу создаётся только через `new`.' },
      { title: 'Лезем в private', problem: 'Хотели положить товар прямо в cart.items, а TS пишет: «private».', ask: 'Как правильно менять закрытые данные?', bad: 'cart.items.push(tea);\n// TS2341: private', good: 'cart.add(tea);', why: 'Закрытые данные меняем только методами: метод проверит лимит и не пустит лишнее.' },
      { title: 'Не тот тип в методе', problem: 'Класс FileLogger обещает Logger, а TS пишет: «Property \'log\' … is not assignable».', ask: 'Что проверяет implements, кроме имени метода?', bad: 'class FileLogger implements Logger {\n  log(message: number): void {}\n}\n// Property \'log\' in type \'FileLogger\' is not assignable\n// to the same property in base type \'Logger\'', good: 'class FileLogger implements Logger {\n  log(message: string): void {}\n}', why: '`implements` проверяет и имя метода, и типы: в интерфейсе Logger параметр message это string.' },
      { title: 'super не первым', problem: 'Хотели наследника с полем rate, а TS пишет: «\'super\' must be called before accessing \'this\'».', ask: 'Что должно идти первой строкой?', bad: 'constructor(owner: string, private rate: number) {\n  this.rate = rate;\n  super(owner);\n}\n// \'super\' must be called before accessing \'this\'', good: 'constructor(owner: string, private rate: number) {\n  super(owner);\n}', why: 'В наследнике сначала строится родитель. Поле rate короткая запись заполнит сама.' },
      { title: 'new внутри сервиса', problem: 'Сервис работает, но собрать его сообщения в MemoryLogger не получается.', ask: 'Откуда сервис должен получать зависимость?', bad: 'class OrderService {\n  private logger = new ConsoleLogger();\n}\n// другой логгер не подставить', good: 'class OrderService {\n  constructor(private logger: Logger) {}\n}', why: 'Логгер, созданный внутри, снаружи не заменить. Передавайте его в конструктор.' },
    ],

    practice: {
      joint: {
        title: 'Плейлист на классах', files: 'src/main.ts',
        tasks: [
          ['Песня', 'class + constructor', 'НОВОЕ'],
          ['Осталось', 'метод + this', 'НОВОЕ'],
          ['Плейлист', 'private songs · get count', 'НОВОЕ: private, геттер'],
          ['Длительность', 'total()', 'JS #12: reduce'],
          ['Удалить', 'remove(id)', 'filter'],
          ['Колонка', 'implements', 'НОВОЕ: интерфейс'],
          ['Плеер', 'конструктор(speaker)', 'НОВОЕ: DI'],
          ['Тихая колонка', 'SilentSpeaker', 'подмена'],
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
      ['Геттер', 'getter · get', '«геттер»', 'get count()'],
      ['Открытое', 'public', '«паблик»', 'public title'],
      ['Только чтение', 'readonly', '«ридонли»', 'readonly id'],
      ['Реализует', 'implements', '«имплементс»', 'class A implements I'],
      ['Наследование', 'inheritance · extends', '«наследование»', 'class B extends A'],
      ['Родитель', 'super', '«супер»', 'super(owner)'],
      ['Статический', 'static', '«статик»', 'Account.count'],
      ['Проверка класса', 'instanceof', '«инстанс оф»', 'tea instanceof Product'],
      ['Инкапсуляция', 'encapsulation', '«инкапсуляция»', 'private + методы'],
      ['Внедрение зависимостей', 'dependency injection · DI', '«ди-ай»', 'constructor(private log)'],
    ],

    summary: [
      ['Класс', 'class', ['Чертёж: поля, constructor, методы.', '`new Cart()` создаёт объект.', '`tea instanceof Product` проверит класс.']],
      ['this', 'this', ['Внутри метода это объект, у которого вызвали.', 'Поля берут только через `this.`.', '`a.add()`: this это a.']],
      ['Модификаторы', 'access', ['`private`: только внутри класса.', '`readonly`: читать можно, менять нельзя.', '`get count()` читают как поле: `cart.count`.']],
      ['Короткая запись', 'parameter properties', ['`constructor(public title: string) {}`.', 'Создаёт и заполняет поле.', 'Так пишут сервисы NestJS.']],
      ['implements', 'контракт', ['`class ConsoleLogger implements Logger`.', 'Классов по одному интерфейсу много.', 'Забыли метод: ошибка.']],
      ['DI', 'внедрение', ['Помощник это параметр конструктора.', 'Тип параметра: интерфейс, а не класс.', 'В проверке подставляем другой класс.']],
    ],
    exceptions: [
      'Поле класса внутри метода берут только через `this.`.',
      'Без `new` класс не вызвать.',
      '`private` проверяет только TypeScript: в собранном JS поле видно.',
      '`readonly` поле задают при объявлении или в конструкторе.',
      'В наследнике `super(…)` пишут первой строкой конструктора.',
      '`static` поле принадлежит классу: `Account.count`, не `acc.count`.',
      'Классы не поднимаются: сначала объявить, потом `new`.',
      'Наружу отдавайте копию приватного массива, а не сам массив.',
      '`implements` не добавляет код, а только проверяет.',
      'Геттер читают без скобок: `cart.count`, не `cart.count()`.',
      'Метод, переданный как колбэк, теряет this: `() => cart.add(x)`.',
    ],
  };
})();
