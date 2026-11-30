/* NestJS #10. Рефакторинг API на базу данных
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (покупка: всё или ничего), у каждой темы вопрос до объяснения и действие после.
   Свой вид «всё или ничего» и «два вида $transaction» в теме транзакций. Задания прежние. */
(() => {
  const CODE = 'createOrder(dto) {\n  return this.prisma.$transaction(async (tx) => {\n    let total = 0;\n    for (const item of dto.items) {\n      const { count } = await tx.product.updateMany({\n        where: { id: item.productId, stock: { gte: item.qty } },\n        data: { stock: { decrement: item.qty } },\n      });\n      if (count === 0) throw new ConflictException("Мало…");\n      total += price * item.qty;\n    }\n    return tx.order.create({\n      data: { customer, total, items: { create: items } },\n    });\n  });  // исключение → ROLLBACK, return → COMMIT\n}';
  // stock — склад [Чай, Кофе, Сок]; tmp — индексы, изменённые внутри незавершённой транзакции; log — что ушло в базу
  const T = [
    { line: [2], order: 'Айпери: Чай × 2, Сок × 1', stock: [40, 5, 12], log: [['BEGIN', '']], res: 'транзакция началась', say: '$transaction открыл транзакцию. Всё, что делаем через tx, пока видно только нам.', term: 'transaction' },
    { line: [5, 6, 7], order: 'Айпери: Чай × 2, Сок × 1', stock: [38, 5, 11], tmp: [0, 2], log: [['BEGIN', ''], ['UPDATE Чай 40 → 38', 'ok'], ['UPDATE Сок 12 → 11', 'ok']], res: 'списано, но ещё не сохранено', say: 'Обе позиции списаны — пока внутри транзакции. Другие запросы ещё видят старые остатки.', term: 'uncommitted' },
    { line: [12, 13, 15], order: 'Айпери: Чай × 2, Сок × 1', stock: [38, 5, 11], log: [['BEGIN', ''], ['UPDATE Чай 40 → 38', 'ok'], ['UPDATE Сок 12 → 11', 'ok'], ['INSERT Order + 2 OrderItem', 'ok'], ['COMMIT', 'ok']], res: '201 · Заказ #1 · 210 сом', say: 'Функция вернула значение — COMMIT. Все изменения сохранились разом.', term: 'commit' },
    { line: [5, 6, 7], order: 'Бекзат: Чай × 1, Кофе × 10', stock: [37, 5, 11], tmp: [0], log: [['BEGIN', ''], ['UPDATE Чай 38 → 37', 'ok']], res: 'чай списан внутри транзакции', say: 'Новый заказ. Чая хватает — списали. Дальше кофе: нужно 10, а есть 5.', term: 'step by step' },
    { line: [5, 6, 9], order: 'Бекзат: Чай × 1, Кофе × 10', stock: [37, 5, 11], tmp: [0], log: [['BEGIN', ''], ['UPDATE Чай 38 → 37', 'ok'], ['UPDATE Кофе WHERE stock ≥ 10 → 0 строк', 'bad']], res: 'count === 0 → throw ConflictException', err: true, say: 'Условие stock ≥ 10 не выполнилось — ни одной строки. Бросаем исключение.', term: 'conditional update' },
    { line: [15], order: 'Бекзат: Чай × 1, Кофе × 10', stock: [38, 5, 11], log: [['BEGIN', ''], ['UPDATE Чай 38 → 37', 'undo'], ['UPDATE Кофе → 0 строк', 'bad'], ['ROLLBACK', 'bad']], res: '409 · Мало на складе: Кофе, есть 5 · чай снова 38', err: true, say: 'Исключение → ROLLBACK: списание чая отменено. Склад как до заказа.', term: 'rollback' },
    { line: [], order: 'то же самое без транзакции (массив в памяти)', stock: [37, 5, 11], bug: [0], log: [['Чай 38 → 37', 'ok'], ['Кофе: мало → throw', 'bad']], res: '409 — а чай списан: 37. Один чай пропал', err: true, say: 'Без транзакции первая позиция уже списана, вторая упала. Склад врёт — это и чиним.', term: 'partial write' },
    { line: [6, 7], order: 'Нурлан и Мира одновременно: Кофе × 3 (есть 5)', stock: [38, 2, 11], log: [['Нурлан: UPDATE Кофе WHERE stock ≥ 3 → 1 строка', 'ok'], ['Мира: UPDATE Кофе WHERE stock ≥ 3 → 0 строк', 'bad']], res: '201 и 409 · кофе 2, не −1', say: 'Проверка и списание — один запрос. База выполняет их по очереди: второй увидит уже 2 и получит 0 строк.', term: 'race condition' },
  ];
  const NAMES = ['Чай', 'Кофе', 'Сок'];

  window.LESSON = {
    track: 'nest', n: 10, title: 'Рефакторинг API на базу данных', standard: 2,
    methods: ['$transaction', 'updateMany', 'decrement', 'increment', 'gte', 'create', 'include', 'deleteMany', 'upsert', 'ConflictException', 'BadRequestException'],
    materials: {
      joint: { title: 'Практика: магазин — переезд на базу', files: ['src/TASK.ts', 'src/shop/shop.service.ts', 'src/shop/shop.module.ts', 'prisma/schema.prisma', 'package.json'] },
      solo: { title: 'Дополнительно: запись на занятия', files: ['src/TASK.ts', 'src/events/events.module.ts', 'prisma/schema.prisma', 'package.json'] },
      homework: { title: 'Домашнее задание: заказы в транзакции', files: ['src/TASK.ts', 'src/shop/shop.module.ts', 'prisma/schema.prisma', 'package.json'] },
    },
    platform: {
      homework: `«Заказы в транзакции»

Магазин с корзиной: добавление в корзину (upsert с увеличением количества), оформление заказа одной транзакцией — списание каждой позиции с условием stock ≥ qty, промокод с ограниченным числом использований, создание заказа с позициями и очистка корзины. Любая ошибка откатывает всё. Плюс разрешённые переходы статусов и возврат товаров при отмене.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Схема и миграция: npm run db:migrate -- --name init (шаг 1).
4. Проверка: npm run check:api (пересоздаёт базу) — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (5 шагов):
• схема из пяти моделей и сид;
• корзина: upsert по составному ключу;
• checkout в $transaction: склад, промокод, заказ, очистка;
• 409 при нехватке товара;
• статусы заказа и отмена с возвратом на склад.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Перенести API на базу без смены контракта', 'refactor', 'Меняем только сервис: пути, поля и коды прежние, `check:api` тот же'],
        ['Объединить запросы в транзакцию', 'transaction', '`$transaction(async (tx) => …)`: throw откатит всё, внутри только tx'],
        ['Списать остаток без гонки', 'race', '`updateMany` с условием `gte` и `decrement`; `count === 0` это 409'],
        ['Создать заказ с позициями одним запросом', 'nested', '`items: { create: [...] }`: позиции вместе с заказом и со своей ценой'],
      ],
    },
    end: {
      next: 'NestJS #11: пользователи и хэширование паролей.',
    },

    // «Без кода» (шаблон движка scene): кофе не хватило, чай возвращают на полку; в базе так работает транзакция
    scene: { main: { steps: [{ art: 'board', label: 'Заказ', screen: true, title: 'ЗАКАЗ', rows: [['Чай × 1', 'есть'], ['Кофе × 10', 'мало']], bad: 2, say: 'Покупатель берёт чай и кофе. Чай нашёлся, а кофе на складе не хватает.' }, { art: 'cells', label: 'Чай на полку', title: 'ПОЛКА МАГАЗИНА', items: ['Чай 38', 'Кофе 5', 'Сок 11'], mark: 0, nums: false, say: 'Отдать один чай и записать заказ целиком нельзя. Продавец возвращает чай на полку, как будто ничего не было.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['prisma.$transaction(', '  async (tx) => { … })'], bad: [2, 2, 21], tip: 'всё или ничего', say: 'В базе так работает транзакция: несколько запросов как один. Ошибка на любом шаге отменяет все.' }], sum: 'Транзакция: либо сохранены все шаги, либо ни одного.', term: 'transaction — транзакция' } },

    views: {
      // Транзакция: журнал запросов и склад
      tx(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, T.length - 1)), t = T[i];
        const bars = t.stock.map((n, k) => '<div class="tx-bar' + ((t.tmp || []).includes(k) ? ' tmp' : '') + ((t.bug || []).includes(k) ? ' bug' : '') + '"><span>' + NAMES[k] + '</span><i style="width:' + Math.min(100, (n / 40) * 100) + '%"></i><b>' + n + '</b></div>').join('');
        const log = t.log.map(([x, c]) => '<div class="tx-log ' + c + '">' + h.esc(x) + '</div>').join('');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>shop.service.ts</span><span>ШАГ ' + (i + 1) + ' / ' + T.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'shop.service.ts' }) + h.stepButtons(i, T.length) + '</div>'
          + '<div class="pane right"><div class="cr-req"><span class="caps">заказ</span><b>' + h.esc(t.order) + '</b></div>'
          + '<div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="tx-grid"><div class="tx-box"><span class="caps">склад</span>' + bars + '</div><div class="tx-box"><span class="caps">в базу</span>' + log + '</div></div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">ответ</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: переносим готовое API на базу и делаем заказы надёжными. Контракт не меняется, несколько запросов идут одной транзакцией, остаток списывается без гонки, заказ создаётся с позициями сразу.\n\nНа обложке четыре умения: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух четыре пункта. Два дела: перенести API на базу, не ломая контракт, и сделать заказы надёжными.' },
      { self: 'Разминка по магазину с прошлых уроков: данные в памяти, заказ списывает товары по очереди. Кофе не хватило, а чай уже списан.\n\nСегодня это лечится транзакцией.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Где <em>пропал</em> чай?', lead: 'Магазин в памяти: чая 38, кофе 5.', minutes: 2,
        code: 'for (const item of dto.items) {\n  const p = this.products.find(…);\n  if (p.stock < item.qty) throw new ConflictException(…);\n  p.stock -= item.qty;\n}\n\n// заказ: Чай × 1, Кофе × 10',
        question: 'Сколько чая на складе после ошибки 409?', choices: ['38', '37', '0', 'Ошибка'], correct: 1,
        explain: 'Чай успели списать до того, как кофе упал. Заказа нет, а чая меньше.', notes: 'Голосование. Это мотивация урока.' },
      { self: 'Разминка по уроку NestJS #9: updateMany не бросает ошибку, если ничего не нашёл, а возвращает count: 0.\n\nСегодня этим count проверяем, хватило ли товара.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>count</em>', lead: 'Урок NestJS #9: …Many.', minutes: 2,
        code: 'const r = await prisma.task.updateMany({\n  where: { done: false },\n  data: { done: true },\n});\n// задач с done: false нет',
        question: 'Что в r?', choices: ['{ count: 0 }', 'Ошибка P2025', 'null', 'Пустой массив'], correct: 0,
        explain: '…Many возвращают { count } и не бросают P2025. Сегодня count === 0 будет значить «мало на складе».', notes: 'Голосование.' },
      { self: 'Транзакция похожа на покупку у кассы: если одного товара не хватило, продавец возвращает на полку и остальные. Либо весь заказ, либо ничего.\n\nВ базе так работает $transaction.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Транзакция: <em>всё или ничего</em>',
        lead: 'Не хватило одного: отменяем всё.', minutes: 2, notes: 'Без кода. Спросите: «кофе нет, а чай уже в пакете. Что делает продавец?»' },
      { self: 'Проверьте себя до объяснения: API переехало с массива на базу. Что должно поменяться для фронтенда?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Рефакторинг', title: 'Что <em>заметит</em> фронтенд?', lead: 'Массив заменили базой.', minutes: 2,
        code: '// было: массив в сервисе\n// стало: Prisma в сервисе\nGET  /products\nPOST /orders   { items: [...] }',
        question: 'Что поменяется для фронтенда?', choices: ['Ничего: пути, поля и коды те же', 'Все пути', 'Формат ответа', 'Коды ошибок'], correct: 0,
        explain: 'Рефакторинг меняет только внутренности. Контракт API остаётся: фронтенд ничего не заметит.', notes: 'Голосование до объяснения.' },
      { self: 'Рефакторинг меняет, как сервис хранит данные, и не трогает контракт: пути, поля и коды остаются прежними. Контроллер и DTO не меняются.\n\nМетоды сервиса сразу делаем async: контроллеру всё равно, массив внутри или база.\n\nnpm run check:api до и после даёт те же строки: значит, ничего не сломали.',
        id: 'refactor', focus: [[12, 12], [5, 9], [13, 13]], type: 'theory', tag: 'тема 1 из 4', section: 'Рефакторинг', title: 'Поменять <em>внутри</em>',
        lead: 'Контроллер и DTO не трогаем, меняем сервис.', minutes: 2, file: 'shop.service.ts',
        code: '// было: массив\nasync products() { return this.list; }\n\n// стало: база\nasync products() {\n  return this.prisma.product.findMany({\n    orderBy: { id: "asc" },\n  });\n}\n\n// контроллер без изменений\n@Get("products") products() { return this.shop.products(); }\n// npm run check:api до и после: те же строки',
        items: [['Контракт', 'Пути, поля и коды прежние.', 'API contract — контракт'], ['Сервис', 'Меняем только хранение.', 'refactoring — рефакторинг'], ['Проверка', 'Вывод check:api тот же.', 'regression test — проверка']],
        notes: 'Покажите: запустили check:api на массиве, потом на базе, строки совпали.' },
      { self: 'Попробуйте сами: перенесите поиск товара на базу, ответ должен остаться прежним.', type: 'try', tag: 'пропуски', section: 'Рефакторинг',
        title: 'Перенесите <em>метод</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// было: this.list.find(…)\n// нет товара: 404\n// стало: база, ответ тот же']], file: 'shop.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'async findOne(id: number) {\n  const p = await this.prisma.product\n    .___({ where: { id } });\n  if (!p) throw new ___Exception("Нет товара");\n  return p;\n}',
        answer: 'async findOne(id: number) {\n  const p = await this.prisma.product\n    .findUnique({ where: { id } });\n  if (!p) throw new NotFoundException("Нет товара");\n  return p;\n}',
        lines: [['findUnique', 'одна запись по id или null.'], ['NotFoundException', 'тот же 404, что был с массивом.']],
        notes: 'Доп. вопрос: «а если забыть await?» p будет Promise, и проверка !p не сработает.' },
      { self: 'Проверьте себя до объяснения: как сделать, чтобы при ошибке на кофе чай вернулся на склад?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Транзакции', title: 'Вернуть <em>чай</em>', lead: 'Кофе не хватило.', minutes: 2,
        code: '// заказ: Чай × 1, Кофе × 10\n// чай списали, кофе мало: 409\n// нужно: чая снова 38', question: 'Как вернуть чай?',
        choices: ['Транзакция: всё или ничего', 'Списывать кофе первым', 'try/catch вокруг цикла', 'Вернуть чай руками в catch'], correct: 0,
        explain: 'Транзакция делает несколько запросов одним целым: ошибка на любом шаге отменяет все. Руками возвращать ненадёжно: упадёт и это.',
        notes: 'Голосование до объяснения.' },
      { self: '$transaction выполняет функцию, а она получает tx: клиент базы внутри транзакции. Все запросы делаем через tx.\n\nФункция вернула значение: изменения сохранены (COMMIT). Бросила исключение: все изменения отменены (ROLLBACK).\n\nЗапрос через this.prisma пройдёт мимо транзакции и не откатится.',
        id: 'transaction', focus: [[1, 1], [7, 7], [6, 6]], type: 'theory', tag: 'тема 2 из 4', section: 'Транзакции',
        title: 'Транзакция: <em>всё или ничего</em>', lead: 'Несколько запросов как один.', minutes: 2, file: 'orders.service.ts',
        code: 'return this.prisma.$transaction(async (tx) => {\n  await tx.product.updateMany(…);   // списать\n  await tx.promo.updateMany(…);     // промокод\n  const order = await tx.order.create(…);\n  await tx.cartItem.deleteMany(…);  // очистить корзину\n  return order;          // всё прошло: COMMIT\n});                       // throw где угодно: ROLLBACK\n\n// внутри только tx, не this.prisma!',
        items: [['$transaction', 'Функция получает tx.', 'interactive transaction — транзакция'], ['throw', 'Исключение откатывает всё.', 'rollback — откат'], ['return', 'Изменения сохранены.', 'commit — сохранить']],
        notes: 'Пока транзакция открыта, другие записи ждут. Внутри только быстрые запросы, без fetch к чужим сервисам.' },
      { self: 'Пройдите по шагам журнал транзакции и склад: заказ Айпери сохранён целиком, у заказа Бекзата кофе не хватило, и ROLLBACK вернул чай. Дальше то же без транзакции и гонка двух покупателей.', type: 'tx', tag: 'всё или ничего', section: 'Транзакции', title: 'Всё <em>или ничего</em>', lead: 'Нажимайте «Следующий шаг»: журнал транзакции и склад.', minutes: 2, steps: T.length, notes: 'Главное: шаг 6 — ROLLBACK вернул чай; шаг 7 — то же без транзакции; шаг 8 — гонка.' },
      { self: 'Проверьте себя: промокод неверный, ответ 400, а корзина всё равно пуста. Почему?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Транзакции', title: 'Почему <em>не откатилось</em>?', lead: 'Промокод неверный: 400, а корзина пуста.', minutes: 2,
        code: 'return this.prisma.$transaction(async (tx) => {\n  await this.prisma.cartItem.deleteMany(…);\n  const promo = await tx.promo.findUnique(…);\n  if (!promo) throw new BadRequestException("Промокод");\n  …\n});',
        question: 'Почему корзина очистилась?',
        choices: ['deleteMany через this.prisma, мимо транзакции', 'BadRequestException не откатывает', 'deleteMany нельзя в транзакции', 'Нужен COMMIT вручную'],
        correct: 0, explain: 'Внутри транзакции все запросы через tx. this.prisma работает отдельно: его изменения сохраняются сразу.', notes: 'Голосование.' },
      { self: 'Если запросы не зависят друг от друга, $transaction принимает их списком: как в уроке 8, когда считали страницу и общее число.\n\nЕсли следующий шаг зависит от предыдущего (проверки, ветвления), нужна функция с tx.',
        id: 'kinds', focus: [[2, 5], [8, 11], [8, 8]], type: 'theory', tag: 'два вида', section: 'Транзакции', title: 'Два вида <em>$transaction</em>',
        lead: 'Список запросов или функция.', minutes: 2, file: 'movies.service.ts',
        code: '// 1. список независимых запросов\nconst [items, total] = await prisma.$transaction([\n  prisma.movie.findMany({ … }),\n  prisma.movie.count({ … }),\n]);\n\n// 2. функция: шаг зависит от предыдущего\nawait prisma.$transaction(async (tx) => {\n  const promo = await tx.promo.findUnique(…);\n  if (!promo) throw new BadRequestException(…);\n  …\n});',
        items: [['Список', 'Запросы не зависят друг от друга.', 'batch transaction — список'], ['Функция', 'Есть проверки и ветвления.', 'interactive — с функцией'], ['Коротко', 'Внутри только быстрые запросы.', 'keep it short — коротко']],
        notes: 'Список удобен для страницы: записи и общее число одним махом.' },
      { self: 'Проверьте себя до объяснения: два покупателя одновременно берут по 3 кофе, а на складе 5. Код сначала читает остаток, потом списывает. Что может случиться?',
        type: 'quiz', vote: true, tag: 'как думаете', section: 'Гонка', title: 'Последний <em>кофе</em>', lead: 'Двое одновременно, кофе 5.', minutes: 2,
        code: 'const p = await tx.product.findUnique({ where: { id } });\nif (p.stock < qty) throw …;      // оба видят 5\nawait tx.product.update({\n  where: { id }, data: { stock: p.stock - qty } });',
        question: 'Что может случиться?', choices: ['Оба купят, остаток станет неверным', 'Второй точно получит 409', 'База запретит второй', 'Всё верно'],
        correct: 0, explain: 'Между чтением и записью успевает другой запрос: оба видели 5. Продано 6, а записано 2.', notes: 'Голосование до объяснения.' },
      { self: 'Гонка: между чтением и записью успевает другой запрос. Проверка «хватает ли» и списание должны быть одним запросом.\n\nupdateMany с условием stock: { gte: qty } спишет, только если хватает: база проверит и спишет сразу. decrement отнимает от текущего значения в базе.\n\ncount === 0 значит «не хватило»: отвечаем 409.',
        id: 'race', focus: [[1, 4], [7, 10], [11, 12]], type: 'theory', tag: 'тема 3 из 4', section: 'Гонка', title: 'Гонка <em>запросов</em>',
        lead: 'Два покупателя за последним кофе.', minutes: 3, file: 'orders.service.ts',
        code: '// ✗ прочитать, проверить, записать\nconst p = await tx.product.findUnique({ where: { id } });\nif (p.stock < qty) throw …;          // оба видят 5\nawait tx.product.update({ … stock: p.stock - qty });\n\n// ✓ проверка и списание одним запросом\nconst { count } = await tx.product.updateMany({\n  where: { id, stock: { gte: qty } },\n  data: { stock: { decrement: qty } },\n});\nif (count === 0)\n  throw new ConflictException("Мало на складе");',
        items: [['Гонка', 'Между чтением и записью другой запрос.', 'race condition — гонка'], ['Условие в where', 'База проверит и спишет сразу.', 'atomic update — за один раз'], ['count === 0', 'Не хватило: 409.', 'ConflictException — 409']],
        notes: 'update не принимает условий по не уникальным полям: поэтому updateMany и проверка count.' },
      { self: 'Попробуйте сами: спишите кофе одним запросом, только если хватает.', type: 'try', tag: 'пропуски', section: 'Гонка',
        title: 'Спишите <em>без гонки</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// списать qty штук товара id\n// только если хватает\n// не хватило: 409']], file: 'orders.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const { count } = await tx.product.updateMany({\n  where: { id, stock: { ___: qty } },\n  data: { stock: { ___: qty } },\n});\nif (count === 0) throw new ConflictException("Мало");',
        answer: 'const { count } = await tx.product.updateMany({\n  where: { id, stock: { gte: qty } },\n  data: { stock: { decrement: qty } },\n});\nif (count === 0) throw new ConflictException("Мало");',
        lines: [['gte: qty', 'на складе не меньше qty.'], ['decrement: qty', 'отнять qty в самой базе.']],
        notes: 'Доп. вопрос: «а вернуть товар при отмене заказа?» increment: qty.' },
      { self: 'Проверьте себя до объяснения: заказ Айпери с двумя позициями. Сколько запросов create нужно?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Заказ', title: 'Заказ <em>с позициями</em>', lead: 'Order и две OrderItem.', minutes: 2,
        code: '// заказ Айпери: Чай × 2, Сок × 1\n// таблицы Order и OrderItem\n// у позиции orderId = id заказа', question: 'Сколько запросов create нужно?',
        choices: ['Один: позиции внутри заказа', 'Три отдельных', 'Два', 'Одним нельзя'], correct: 0,
        explain: 'Вложенная запись создаёт заказ и позиции одним запросом. orderId Prisma подставит сама.', notes: 'Голосование до объяснения.' },
      { self: 'Вложенная запись: items: { create: [...] } создаёт позиции вместе с заказом, orderId Prisma подставит сама.\n\nЦену храним в позиции: это цена на момент покупки, и старый заказ не изменится, когда товар подорожает.\n\nДля ответа позиции прикладывают через include.',
        id: 'nested', focus: [[5, 10], [7, 8], [13, 13]], type: 'theory', tag: 'тема 4 из 4', section: 'Заказ', title: 'Заказ <em>одним запросом</em>',
        lead: 'Заказ и позиции вместе.', minutes: 2, file: 'orders.service.ts',
        code: 'await tx.order.create({\n  data: {\n    customer: "Айпери",\n    total: 210,\n    items: {\n      create: [\n        { productId: 1, qty: 2, price: 60 },\n        { productId: 3, qty: 1, price: 90 },\n      ],\n    },\n  },\n});\n// orderId позиции Prisma подставит сама',
        items: [['items: { create }', 'Позиции вместе с заказом.', 'nested write — вложенная запись'], ['price в позиции', 'Цена на момент покупки.', 'snapshot — снимок'], ['include', 'Позиции в ответе.', 'nested include — вложенно']],
        notes: 'Вложенная запись сама атомарна, но списание склада всё равно делаем в той же транзакции.' },
      { self: 'Проверьте себя: зачем хранить цену в позиции заказа, если она есть у товара?', type: 'quiz', vote: true, tag: 'проверка', section: 'Заказ',
        title: 'Зачем <em>price</em>?', lead: 'Цена есть и у товара.', minutes: 2,
        code: 'items: { create: [\n  { productId: 1, qty: 2, price: 60 },\n] }\n// завтра чай подорожал до 70', question: 'Зачем price в позиции?',
        choices: ['Старый заказ не изменится задним числом', 'Так быстрее', 'Prisma требует', 'Незачем'], correct: 0,
        explain: 'Цена товара меняется, а заказ должен помнить цену на момент покупки.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки рефакторинга и транзакций.', minutes: 3,
        notes: 'Самые опасные ошибки видны только под нагрузкой.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>магазин переезжает на базу</em>',
        lead: 'Тот же API: товары, заказ в транзакции, одновременные покупки, отмена.', minutes: 30, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: запись на занятия. Места, уникальная пара «ученик и занятие», откат при повторной записи, отмена.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>запись на занятия</em>',
        lead: 'Места, @@unique, откат при повторной записи, отмена.', minutes: 10, notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в магазин можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Половина заказа', problem: 'Вторая позиция заказа упала — а первая уже списана со склада.', ask: 'Как сделать заказ «всё или ничего»?', bad: 'for (const i of items) {\n  await this.prisma.product.update(…);\n}\n// вторая позиция упала — первая списана', good: 'await this.prisma.$transaction(async (tx) => {\n  for (const i of items)\n    await tx.product.updateMany(…);\n});', why: 'Несколько связанных изменений — одна транзакция.' },
      { title: 'Мимо транзакции', problem: 'Используем транзакцию, а корзина очистилась, хотя заказ откатился.', ask: 'Через что должны идти все запросы внутри?', bad: '$transaction(async (tx) => {\n  await this.prisma.cartItem.deleteMany(…);\n})', good: '$transaction(async (tx) => {\n  await tx.cartItem.deleteMany(…);\n})', why: 'Только запросы через tx откатываются вместе.' },
      { title: 'Склад в минус', problem: 'Два заказа одновременно — и остаток на складе ушёл в минус.', ask: 'Где здесь гонка?', bad: 'const p = await tx.product.findUnique(…);\nif (p.stock >= qty)\n  await tx.product.update({ data: { stock: p.stock - qty } });', good: 'await tx.product.updateMany({\n  where: { id, stock: { gte: qty } },\n  data: { stock: { decrement: qty } },\n});', why: 'Проверка и запись в одном запросе — гонке негде случиться.' },
      { title: 'Ошибка проглочена', problem: 'Внутри транзакции ошибку поймали и вернули null — данные сохранились частично.', ask: 'Почему транзакция не откатилась?', bad: '$transaction(async (tx) => {\n  try { … } catch { return null; }\n})\n// всё сохранилось частично', good: '// ловим только конкретное — и бросаем дальше\ncatch (e) { if (P2002) throw new ConflictException(); throw e; }', why: 'Нет исключения — транзакция думает, что всё хорошо, и делает COMMIT.' },
      { title: 'Сломали контракт', problem: 'После рефакторинга корзины фронтенд сломался.', ask: 'Что изменилось в ответе?', bad: '// было { items, total }\nasync cart(user) {\n  return this.prisma.cartItem.findMany(…);\n}\n// фронтенд сломался', good: 'async cart(user) {\n  const items = await …findMany(…);\n  return { items: items.length, total };\n}', why: 'Рефакторинг не меняет формат ответа. Сравните check:api до и после.' },
      { title: 'Цена задним числом', problem: 'Товар подорожал — и суммы старых заказов изменились.', ask: 'Что позиция заказа должна хранить сама?', bad: '// в OrderItem нет price\ntotal = item.product.price * item.qty\n// подорожал товар — изменились старые заказы', good: 'items: { create: [{ productId, qty,\n  price: product.price }] }', why: 'Позиция хранит цену на момент покупки.' },
    ],

    practice: {
      joint: {
        title: 'Магазин: переезд на базу', files: 'src/TASK.ts',
        tasks: [
          ['Схема', '3 модели', 'migrate'],
          ['Товары', 'findMany', 'сид'],
          ['Заказ', '$transaction', 'НОВОЕ'],
          ['Откат', 'чай 38', 'ROLLBACK'],
          ['Позиции', 'include', 'product'],
          ['Гонка', 'gte + decrement', '201 и 409'],
          ['Отмена', 'increment', 'транзакция'],
          ['Контракт', 'check:api', 'тот же'],
        ],
      },
      solo: {
        title: 'Запись на занятия', files: 'src/TASK.ts',
        tasks: [
          ['Схема', '@@unique', 'Event · Booking'],
          ['Сид', 'upsert', '2 занятия'],
          ['Записаться', '$transaction', 'seats − 1'],
          ['Повтор', 'P2002', 'место вернулось'],
          ['Мест нет', 'count 0', '409'],
          ['Отмена', 'deleteMany + increment', '204'],
          ['Карточка', 'include', 'кто записан'],
          ['Итог', 'check:api', '11 строк'],
        ],
      },
    },

    glossary: [
      ['Рефакторинг', 'refactoring', '«рефакторинг»', 'внутри — по-новому'],
      ['Контракт API', 'API contract', '«контракт»', 'пути, поля, коды'],
      ['Транзакция', 'transaction', '«транзакция»', '$transaction'],
      ['Подтвердить', 'commit', '«коммит»', 'return'],
      ['Откатить', 'rollback', '«роллбэк»', 'throw'],
      ['Атомарность', 'atomicity', '«атомарность»', 'всё или ничего'],
      ['Гонка', 'race condition', '«рейс кондишн»', 'два запроса сразу'],
      ['Уменьшить', 'decrement', '«декремент»', '{ decrement: qty }'],
      ['Увеличить', 'increment', '«инкремент»', '{ increment: qty }'],
      ['Вложенная запись', 'nested write', '«нестед райт»', 'items: { create }'],
      ['Снимок цены', 'price snapshot', '«снапшот»', 'OrderItem.price'],
      ['Составной ключ', 'compound unique', '«компаунд»', 'user_productId'],
    ],

    summary: [
      ['Рефакторинг', 'refactoring', ['Меняем сервис, не контроллер и DTO.', 'Методы сервиса — async.', 'check:api до и после — одинаково.']],
      ['Транзакция', 'transaction', ['`prisma.$transaction(async (tx) => …)`.', 'return → COMMIT, throw → ROLLBACK.', 'Внутри — только `tx`.']],
      ['Склад', 'atomic', ['`updateMany({ where: { stock: { gte: qty } } })`.', '`data: { stock: { decrement: qty } }`.', '`count === 0` → 409.']],
      ['Заказ', 'nested', ['`order.create({ data: { items: { create: [...] } } })`.', 'Позиция хранит price.', '`include: { items: { include: { product } } }`.']],
      ['Корзина', 'upsert', ['`@@unique([user, productId])`.', '`upsert` + `{ increment: qty }`.', 'После заказа — `deleteMany`.']],
      ['Статусы', 'status', ['Таблица разрешённых переходов.', 'Нельзя → 409.', 'Отмена — вернуть на склад в транзакции.']],
    ],
    exceptions: [
      'Несколько связанных изменений без транзакции — часть сохранится, часть нет.',
      'this.prisma внутри $transaction — мимо транзакции.',
      'Пойманное и проглоченное исключение — транзакция сделает COMMIT.',
      '«Прочитать, проверить, записать» — гонка: склад уйдёт в минус.',
      'update не принимает условий по обычным полям — используйте updateMany и count.',
      '…Many-запросы не бросают ошибок — проверяйте count.',
      'Внутри транзакции — только быстрые запросы к базе, без fetch наружу.',
      'Рефакторинг не меняет формат ответов — иначе сломается фронтенд.',
      'Позиция заказа хранит цену — иначе старые заказы «подорожают».',
      'Составной @@unique в where — имя поле1_поле2: { … }.',
    ],
  };
})();
