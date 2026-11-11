/* NestJS #10. Рефакторинг API на базу данных */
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
    track: 'nest', n: 10, title: 'Рефакторинг API на базу данных',
    methods: ['$transaction', 'updateMany', 'decrement', 'increment', 'gte', 'create', 'include', 'deleteMany', 'upsert', 'ConflictException', 'BadRequestException'],
    materials: {
      joint: { title: 'Вместе: магазин — переезд на базу', files: ['src/TASK.ts', 'src/shop/shop.service.ts', 'src/shop/shop.module.ts', 'prisma/schema.prisma', 'package.json'] },
      solo: { title: 'Самостоятельно: запись на занятия', files: ['src/TASK.ts', 'src/events/events.module.ts', 'prisma/schema.prisma', 'package.json'] },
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
      h1: 'Всё<br><span>или ничего</span>',
      sub: 'Переносим API с массивов на базу так, что фронтенд ничего не замечает. И делаем заказ надёжным: транзакции и списание без ухода в минус.',
      pills: ['рефакторинг', 'контракт API', '$transaction', 'ROLLBACK', 'decrement', 'гонка запросов'],
      console: [['исключение', 'ROLLBACK', 'error'], ['return', 'COMMIT', 'boolean'], ['stock: { gte }', 'не в минус', 'number'], ['items: { create }', 'одним запросом', 'element']],
      input: 'prisma.$transaction(…)',
      caption: 'prisma',
    },
    end: {
      h1: 'Контракт тот же,<br><em>данные — надёжнее.</em>',
      p: 'Рефакторинг меняет внутренности сервиса, не трогая контроллер и DTO. Действия из нескольких шагов — в одной транзакции: ошибка откатывает всё. Проверку остатка и списание — в одном запросе.',
      tags: ['$transaction(async (tx) => …)', 'throw → ROLLBACK', 'updateMany + gte', '{ decrement: qty }', 'items: { create }'],
      next: 'пользователи и хэширование паролей.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['throw внутри $transaction', 'ROLLBACK', 'error'], ['return из $transaction', 'COMMIT', 'boolean'], ['this.prisma внутри tx', 'мимо транзакции', 'error'], ['updateMany не нашёл строк', 'count: 0', 'number'],
          ['прочитать → проверить → записать', 'гонка, минус', 'error'], ['stock: { gte: qty } в where', 'не уйдёт в минус', 'boolean'], ['items: { create: [...] }', 'заказ + позиции', 'element'], ['поменяли сервис, не контроллер', 'фронт не заметил', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #10. Два дела: перенести готовое API на базу, не ломая контракт, и сделать заказы надёжными. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Где <em>пропал</em> чай?', lead: 'Магазин в памяти, на складе чая 38, кофе 5.', minutes: 2,
        code: 'for (const item of dto.items) {\n  const p = this.products.find(…);\n  if (p.stock < item.qty) throw new ConflictException(…);\n  p.stock -= item.qty;\n}\n\n// заказ: Чай × 1, Кофе × 10', question: 'Сколько чая на складе после ошибки 409?', choices: ['38', '37', '0', 'ошибка'], correct: 1,
        explain: 'Чай успели списать до того, как кофе упал. Заказа нет, а чая меньше. Сегодня это лечится транзакцией.', notes: 'Это мотивация урока.' },
      { type: 'theory', tag: 'рефакторинг', section: 'Рефакторинг', title: 'Поменять <em>внутри</em>', lead: 'Контроллер и DTO не трогаем — меняем только сервис.', minutes: 4,
        code: '// было: массив\nasync products() { return this.list; }\n\n// стало: база\nasync products() {\n  return this.prisma.product.findMany({ orderBy: { id: "asc" } });\n}\n\n// контроллер — без изменений\n@Get("products") products() { return this.shop.products(); }\n\n// npm run check:api до и после — те же строки',
        items: [['Контракт', 'Пути, поля и коды остаются прежними.', 'API contract'], ['Сервис', 'Меняем только, как он хранит данные.', 'refactoring'], ['Проверка', 'Одинаковый вывод check:api — всё цело.', 'regression test']],
        notes: 'Методы сервиса сразу делаем async — тогда контроллеру всё равно, массив внутри или база.' },
      { type: 'theory', tag: 'транзакция', section: 'Транзакции', title: 'Транзакция — <em>всё или ничего</em>', lead: 'Несколько запросов как один.', minutes: 5,
        code: 'return this.prisma.$transaction(async (tx) => {\n  await tx.product.updateMany(…);   // списать\n  await tx.promo.updateMany(…);     // промокод\n  const order = await tx.order.create(…);\n  await tx.cartItem.deleteMany(…);  // очистить корзину\n  return order;          // всё прошло → COMMIT\n});                       // throw где угодно → ROLLBACK\n\n// внутри — только tx, не this.prisma!',
        items: [['$transaction', 'Функция получает tx — клиент «внутри» транзакции.', 'interactive transaction'], ['throw', 'Любое исключение откатывает всё.', 'rollback'], ['return', 'Значение функции — ответ, изменения сохранены.', 'commit']],
        notes: 'Запрос через this.prisma внутри транзакции пройдёт мимо неё и не откатится.' },
      { type: 'tx', tag: 'всё или ничего', section: 'Транзакции', title: 'Всё <em>или ничего</em>', lead: 'Нажимайте «Следующий шаг»: журнал транзакции и склад.', minutes: 7, steps: T.length, notes: 'Главное: шаг 6 — ROLLBACK вернул чай; шаг 7 — то же без транзакции; шаг 8 — гонка.' },
      { type: 'theory', tag: 'гонка', section: 'Транзакции', title: 'Гонка <em>запросов</em>', lead: 'Два покупателя за последним кофе.', minutes: 4,
        code: '// ✗ прочитать → проверить → записать\nconst p = await tx.product.findUnique({ where: { id } });\nif (p.stock < qty) throw …;          // оба видят 5\nawait tx.product.update({ data: { stock: p.stock - qty } });\n\n// ✓ проверка и списание — один запрос\nconst { count } = await tx.product.updateMany({\n  where: { id, stock: { gte: qty } },\n  data: { stock: { decrement: qty } },\n});\nif (count === 0) throw new ConflictException("Мало на складе");',
        items: [['Гонка', 'Между чтением и записью успевает другой запрос.', 'race condition'], ['Условие в where', 'База проверит и спишет атомарно.', 'atomic update'], ['decrement', 'Отнять от текущего значения в базе.', 'decrement']],
        notes: 'update не принимает условий по не-уникальным полям — поэтому updateMany и проверка count.' },
      { type: 'theory', tag: 'вложенная запись', section: 'Связи', title: 'Заказ <em>с позициями</em>', lead: 'Родитель и дети — одним запросом.', minutes: 3,
        code: 'await tx.order.create({\n  data: {\n    customer: "Айпери",\n    total: 210,\n    items: {\n      create: [\n        { productId: 1, qty: 2, price: 60 },\n        { productId: 3, qty: 1, price: 90 },\n      ],\n    },\n  },\n});\n// orderId позиции Prisma подставит сам',
        items: [['items: { create }', 'Создать связанные записи вместе с родителем.', 'nested write'], ['price в позиции', 'Цена на момент покупки — заказ не меняется задним числом.', 'snapshot'], ['include', 'items: { include: { product: true } } — для ответа.', 'nested include']],
        notes: 'Вложенная запись сама по себе атомарна — но списание склада всё равно нужно в той же транзакции.' },
      { type: 'theory', tag: 'два вида', section: 'Связи', title: 'Два вида <em>$transaction</em>', lead: 'Список запросов или функция.', minutes: 3,
        code: '// 1. список независимых запросов (урок 8)\nconst [items, total] = await prisma.$transaction([\n  prisma.movie.findMany({ … }),\n  prisma.movie.count({ … }),\n]);\n\n// 2. функция — когда следующий шаг зависит от предыдущего\nawait prisma.$transaction(async (tx) => {\n  const promo = await tx.promo.findUnique(…);\n  if (!promo) throw new BadRequestException(…);\n  …\n});',
        items: [['Список', 'Запросы не зависят друг от друга.', 'batch transaction'], ['Функция', 'Есть проверки и ветвления.', 'interactive'], ['Коротко', 'Внутри — только быстрые запросы, без внешних API.', 'keep it short']],
        notes: 'Пока транзакция открыта, другие записи ждут. Не делайте внутри fetch к чужим сервисам.' },
      { type: 'quiz', tag: 'проверка', section: 'Связи', title: 'Почему <em>не откатилось</em>?', lead: 'Промокод неверный — 400, а корзина пуста.', minutes: 2,
        code: 'return this.prisma.$transaction(async (tx) => {\n  await this.prisma.cartItem.deleteMany({ where: { user } });\n  const promo = await tx.promo.findUnique(…);\n  if (!promo) throw new BadRequestException("Промокод");\n  …\n});', question: 'Почему корзина очистилась?', choices: ['deleteMany через this.prisma — мимо транзакции', 'BadRequestException не откатывает', 'deleteMany нельзя в транзакции', 'Нужен COMMIT вручную'], correct: 0,
        explain: 'Внутри транзакции все запросы — через tx. this.prisma — отдельное подключение, его изменения сразу сохраняются.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: this.prisma внутри tx, гонка, ROLLBACK.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки рефакторинга и транзакций.', minutes: 4, notes: 'Самые опасные — те, что проявляются только под нагрузкой.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>магазин — переезд на базу</em>', lead: 'Тот же API: товары, заказ в транзакции, одновременные покупки, отмена.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>запись на занятия</em>', lead: 'Места, @@unique, откат при повторной записи, отмена.', minutes: 15, notes: 'Подглядывать в магазин можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: заказы в транзакции.' },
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
