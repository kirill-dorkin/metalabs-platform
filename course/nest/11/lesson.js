/* NestJS #11. Пользователи и хэширование паролей
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (пюре из блендера), у каждой темы вопрос до объяснения и действие после.
   Свой вид «путь пароля» в теме хэша; «одна ошибка входа» вошла в тему защиты от подбора. Задания прежние. */
(() => {
  const CODE = 'async create(email, name, password) {\n  const passwordHash = await bcrypt.hash(password, 10);\n  return this.prisma.user.create({\n    data: { email, name, passwordHash },\n    select: PUBLIC,              // без хэша\n  });\n}\nasync verify(email, password) {\n  const user = await this.findByEmail(email);\n  const ok = user\n    ? await bcrypt.compare(password, user.passwordHash)\n    : false;\n  if (!user || !ok)\n    throw new UnauthorizedException("Неверный email…");\n  return this.findOne(user.id);\n}';
  const H1 = '$2a$10$SVsrnjsiM0Jd…eVXx.Sy', H2 = '$2a$10$k7Qp1cM2aZx9…3Lw0pQe';
  // flow — [что, значение, класс]; rows — таблица User в базе
  const P = [
    { line: [1, 2], flow: [['пароль', 'secret123', ''], ['bcrypt.hash(…, 10)', 'соль SVsrnjsi… + 1024 раунда', 'work'], ['в базу', H1, 'ok']], rows: [['aiperi@mail.kg', H1]], res: 'пароль нигде не сохранён', say: 'bcrypt смешивает пароль со случайной солью и долго «перемешивает». В базу идёт только хэш — 60 символов.', term: 'hash' },
    { line: [2], flow: [['пароль', 'secret123', ''], ['bcrypt.hash(…, 10)', 'другая соль k7Qp1cM2…', 'work'], ['в базу', H2, 'ok']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: 'одинаковые пароли → разные хэши', say: 'У Бекзата тот же пароль, но соль другая — и хэш совсем другой. По базе не видно, у кого пароли совпали.', term: 'salt' },
    { line: [9, 10, 11], flow: [['вход', 'secret123', ''], ['bcrypt.compare', 'соль берём из хэша, считаем ещё раз', 'work'], ['сравнение', 'совпало ✓', 'ok']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: '200 · вход: Айпери', say: 'compare не «расшифровывает» хэш. Он считает хэш введённого пароля с той же солью и сравнивает.', term: 'compare' },
    { line: [10, 13, 14], flow: [['вход', 'secret124', ''], ['bcrypt.compare', 'та же соль, другой пароль', 'work'], ['сравнение', 'не совпало ✗', 'bad']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: '401 · Неверный email или пароль', err: true, say: 'Одна буква — совсем другой хэш. И один текст ошибки на «нет email» и «неверный пароль».', term: '401 Unauthorized' },
    { line: [], flow: [['утечка базы', 'хранили password', 'bad'], ['злоумышленник', 'видит secret123', 'bad'], ['итог', 'вход везде, где тот же пароль', 'bad']], rows: [['aiperi@mail.kg', 'secret123'], ['bek@mail.kg', 'secret123']], res: 'все аккаунты взломаны сразу', err: true, say: 'Если хранить пароли как есть, одна утечка — и злоумышленник входит во все аккаунты. И на других сайтах тоже: люди повторяют пароли.', term: 'plaintext' },
    { line: [2], flow: [['утечка базы', 'хранили bcrypt-хэш', 'ok'], ['подбор', '1 попытка ≈ 0,1 с', 'work'], ['итог', 'сложный пароль — годы перебора', 'ok']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: 'хэш нельзя обратить — только подбирать', say: 'Хэш нельзя превратить обратно в пароль. Подбор медленный нарочно — 10 = 2¹⁰ раундов. Простые пароли всё равно найдут — поэтому правила и блокировка.', term: 'one-way function' },
    { line: [5, 15], flow: [['ответ API', 'select: PUBLIC', 'ok'], ['в JSON', 'id, email, name, createdAt', 'ok'], ['passwordHash', 'никогда наружу', 'ok']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: '{ id: 1, email: "aiperi@mail.kg", name: "Айпери" }', say: 'Даже хэш не отдаём: по нему можно подбирать пароль у себя дома. select: PUBLIC — в каждом ответе.', term: 'select' },
  ];

  window.LESSON = {
    track: 'nest', n: 11, title: 'Пользователи и хэширование паролей', standard: 2,
    methods: ['bcrypt.hash', 'bcrypt.compare', 'select', 'Transform', 'IsEmail', 'MinLength', 'Matches', 'UnauthorizedException', 'ConflictException', 'HttpCode', 'HttpException'],
    materials: {
      joint: { title: 'Практика: регистрация и вход', files: ['src/TASK.ts', 'src/users/users.service.ts', 'src/auth/dto.ts', 'src/auth/auth.module.ts', 'prisma/schema.prisma', 'package.json'] },
      solo: { title: 'Дополнительно: клуб по приглашениям', files: ['src/TASK.ts', 'src/club/club.module.ts', 'prisma/schema.prisma', 'package.json'] },
      homework: { title: 'Домашнее задание: регистрация', files: ['src/TASK.ts', 'src/users/users.module.ts', 'prisma/schema.prisma', 'package.json'] },
    },
    platform: {
      homework: `«Регистрация»

Пользователи «Кинотеки»: регистрация с правилом пароля (буквы и цифры) и хэшем bcrypt, email в одном виде, 409 на повтор, вход с одной ошибкой на все случаи, блокировка после 5 неверных паролей на 15 минут (вторая миграция), публичный профиль только с именем, смена имени без возможности поменять email и смена пароля со старым паролем.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Миграция: npm run db:migrate -- --name init (шаг 1).
4. Проверка: npm run check:api (пересоздаёт базу) — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (5 шагов):
• миграция init;
• регистрация: правило пароля, bcrypt, select без хэша;
• вход с одной ошибкой;
• блокировка: миграция login_lock, 429;
• публичный профиль, смена имени и пароля.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Хранить пароль хэшем', 'hash', 'Из хэша пароль не получить; соль делает одинаковые пароли разными'],
        ['Сделать регистрацию и вход на bcrypt', 'bcrypt', '`bcrypt.hash(password, 10)` в базу, `bcrypt.compare` при входе'],
        ['Отдавать пользователя без хэша', 'select', '`select: PUBLIC` во всех ответах; пароль и хэш не пишем в журнал'],
        ['Привести email к одному виду', 'email', '`trim().toLowerCase()` в `Transform` до проверок, повтор даёт 409'],
        ['Защитить вход от подбора', 'brute', 'Правило пароля, одна ошибка на все случаи, блокировка и лимит'],
      ],
    },
    end: {
      next: 'NestJS #12: JWT-аутентификация, токен вместо пароля в каждом запросе.',
    },

    // «Без кода» (шаблон движка scene): из яблока пюре, обратно нельзя; специя делает пюре разным; проверка повтором; это bcrypt
    scene: { main: { steps: [{ art: 'machine', label: 'В одну сторону', input: 'яблоко', output: 'пюре', name: 'БЛЕНДЕР', say: 'Блендер делает из яблока пюре. Из пюре яблоко обратно не собрать.' }, { art: 'machine', label: 'Своя специя', input: 'яблоко', output: 'пюре ✦', name: 'СО СПЕЦИЕЙ', say: 'Повар бросает в блендер свою щепотку специи: из двух одинаковых яблок выходит разное пюре.' }, { art: 'machine', label: 'Проверка', input: 'яблоко?', output: '= образец', name: 'СРАВНИТЬ', say: 'Чтобы проверить яблоко, его снова пропускают через блендер с той же специей и сравнивают пюре с образцом.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['hash = bcrypt.hash(pass)', 'bcrypt.compare(pass, hash)'], bad: [2, 0, 26], tip: 'посчитать ещё раз', say: 'В коде блендер это bcrypt: hash делает хэш с солью, compare считает ещё раз и сравнивает. Пароль не хранится.' }], sum: 'Хэш в пароль не превратить: при входе считают ещё раз и сравнивают.', term: 'hash — хэш' } },

    views: {
      // Путь пароля: от ввода до базы и обратно
      hash(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[i];
        const flow = t.flow.map(([a, b, c]) => '<div class="hs-step ' + c + '"><span>' + h.esc(a) + '</span><b>' + h.esc(b) + '</b></div>').join('<i class="hs-arrow">↓</i>');
        const rows = t.rows.map(([e, p]) => '<tr><td>' + h.esc(e) + '</td><td class="' + (p.startsWith('$2a') ? 'hashed' : 'plain') + '">' + h.esc(p) + '</td></tr>').join('');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>users.service.ts</span><span>ШАГ ' + (i + 1) + ' / ' + P.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'users.service.ts' }) + h.stepButtons(i, P.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="hs-grid"><div class="hs-flow">' + flow + '</div><div class="db-table hs-table"><span class="caps">таблица User</span><table><thead><tr><th>email</th><th>passwordHash</th></tr></thead><tbody>' + rows + '</tbody></table></div></div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">итог</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: пользователи в базе. Пароль храним хэшем, регистрация и вход на bcrypt, хэш наружу не отдаём, email приводим к одному виду и защищаем вход от подбора.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1, notes: 'Прочитайте вслух пять пунктов. Главное правило урока: пароль нигде не хранится и не возвращается.' },
      { self: 'Разминка по уроку NestJS #8: @unique проверяет сама база, повтор даёт ошибку P2002, её переводят в 409.\n\nСегодня так же поймаем второй аккаунт с тем же email.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>@unique</em>', lead: 'Урок NestJS #8: коды ошибок.', minutes: 2,
        code: 'model User {\n  id    Int    @id @default(autoincrement())\n  email String @unique\n}\n// второй пользователь с тем же email',
        question: 'Что ответит база?', choices: ['P2002, отвечаем 409', 'Создаст второго', 'P2025, отвечаем 404', 'Заменит первого'], correct: 0,
        explain: '@unique проверяет база: повтор даёт P2002, а мы отвечаем 409 «Email уже занят».', notes: 'Голосование.' },
      { self: 'Разминка по уроку NestJS #9: select отдаёт только перечисленные поля.\n\nСегодня так спрячем хэш пароля из всех ответов.', type: 'quiz',
        vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>select</em>', lead: 'Урок NestJS #9: только нужные поля.', minutes: 2,
        code: 'prisma.product.findMany({\n  select: { id: true, title: true },\n});', question: 'Какие поля будут в ответе?',
        choices: ['Только id и title', 'Все поля', 'Все, кроме id и title', 'Ошибка'], correct: 0,
        explain: 'select отдаёт только перечисленные поля. Остальные в ответ не попадут.', notes: 'Голосование.' },
      { self: 'Хэш пароля похож на пюре из блендера: из яблока пюре сделать можно, обратно нельзя. Своя специя делает пюре разным даже из одинаковых яблок. Проверяют так: снова пропускают через блендер и сравнивают.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Хэширование: <em>пюре из блендера</em>',
        lead: 'В одну сторону, проверка повтором.', minutes: 2, notes: 'Без кода. Спросите: «можно ли из пюре узнать, какое было яблоко?»' },
      { self: 'Проверьте себя до объяснения: пароли лежат в базе как есть, и злоумышленник скачал таблицу. Что он сможет?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Хэш', title: 'База <em>утекла</em>', lead: 'Так бывает даже у больших компаний.', minutes: 2,
        code: 'model User {\n  email    String @unique\n  password String          // как есть\n}\n\n// злоумышленник скачал таблицу User',
        question: 'Что он сможет?', choices: ['Войти везде, и на других сайтах', 'Ничего: пароли в базе', 'Только прочитать email', 'Изменить дизайн сайта'],
        correct: 0, explain: 'Пароль «как есть» это подарок злоумышленнику. Люди повторяют пароли, поэтому пострадают и другие сайты. Храним только хэш.',
        notes: 'Голосование до объяснения. Расскажите про свежую утечку из новостей.' },
      { self: 'Хэш получают из пароля, а пароль из хэша получить нельзя. Это не шифрование: шифр расшифровывают ключом, хэш никак.\n\nСоль это случайная добавка: одинаковые пароли дают разные хэши. Соль хранится внутри хэша.\n\nСтоимость 10 делает bcrypt медленным нарочно: подбор миллионов паролей займёт годы.',
        id: 'hash', focus: [[8, 9], [7, 7], [4, 4]], type: 'theory', tag: 'тема 1 из 5', section: 'Хэш', title: 'Хэш: <em>в одну сторону</em>',
        lead: 'Из пароля хэш можно, из хэша пароль нельзя.', minutes: 2, file: 'bcrypt',
        code: 'bcrypt.hash("secret123", 10)\n// "$2a$10$SVsrnjsiM0JdtV26BgNTwO…X/eVXx.Sy"\n//   ↑  ↑  ↑ соль (22 символа), потом хэш\n//   │  └ стоимость: 2¹⁰ раундов\n//   └ версия bcrypt\n\nbcrypt.hash("secret123", 10)   // ещё раз: другой хэш\nbcrypt.compare("secret123", hash)  // true\nbcrypt.compare("secret124", hash)  // false',
        items: [['В одну сторону', 'Из хэша пароль не получить.', 'one-way — в одну сторону'], ['Соль', 'Одинаковые пароли, разные хэши.', 'salt — соль'], ['Медленно нарочно', 'Стоимость 10: подбор займёт годы.', 'cost factor — стоимость']],
        notes: 'Не используйте md5 и sha256 для паролей: они быстрые, и подбор тоже быстрый.' },
      { self: 'Пройдите по шагам путь пароля: регистрация, второй человек с тем же паролем, вход с верным и неверным паролем, утечка базы с паролями и с хэшами, ответ API без хэша.', type: 'hash', tag: 'путь пароля', section: 'Хэш', title: 'Путь <em>пароля</em>', lead: 'Нажимайте «Следующий шаг»: регистрация, вход, утечка.', minutes: 2, steps: P.length, notes: 'Главное: compare не расшифровывает, а считает ещё раз. Хэш тоже не отдаём.' },
      { self: 'Проверьте себя: два человека придумали одинаковый пароль. Одинаковые ли у них хэши?', type: 'quiz', vote: true, tag: 'проверка', section: 'Хэш',
        title: 'Одинаковые <em>пароли</em>', lead: 'secret123 у двоих.', minutes: 2,
        code: 'const a = await bcrypt.hash("secret123", 10);\nconst b = await bcrypt.hash("secret123", 10);\na === b   // ?', question: 'Одинаковые ли хэши?',
        choices: ['Разные: у каждого своя соль', 'Одинаковые', 'Ошибка: пароль занят', 'Зависит от email'], correct: 0,
        explain: 'Соль случайная, поэтому хэши разные. compare всё равно узнает пароль: соль он берёт из хэша.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: в базе только хэш. Как проверить пароль при входе?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'bcrypt', title: 'Проверить <em>пароль</em>', lead: 'В базе только хэш.', minutes: 2,
        code: '// в базе: passwordHash = "$2a$10$SVs…Sy"\n// вход: { email, password: "secret123" }', question: 'Как проверить пароль?',
        choices: ['bcrypt.compare(password, hash)', 'Расшифровать хэш', 'hash === password', 'Сравнить длину'], correct: 0,
        explain: 'compare берёт соль из хэша, считает хэш введённого пароля ещё раз и сравнивает. Ничего не расшифровывается.',
        notes: 'Голосование до объяснения.' },
      { self: 'При регистрации bcrypt.hash делает хэш, и в базу идёт только он, в поле passwordHash. При входе находим пользователя по email, и bcrypt.compare сравнивает пароль с хэшем.\n\nhash и compare асинхронные и медленные: всегда await.\n\nВход ничего не создаёт: @HttpCode(200) вместо 201.',
        id: 'bcrypt', focus: [[3, 3], [10, 11], [14, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'bcrypt', title: 'Регистрация и <em>вход</em>',
        lead: 'Два вызова bcrypt.', minutes: 2, file: 'auth.service.ts',
        code: 'import * as bcrypt from "bcryptjs";\n// регистрация\nconst passwordHash = await bcrypt.hash(dto.password, 10);\nawait this.prisma.user.create({\n  data: { email, name, passwordHash } });\n\n// вход\nconst user = await this.prisma.user\n  .findUnique({ where: { email } });\nconst ok = user &&\n  (await bcrypt.compare(dto.password, user.passwordHash));\nif (!ok) throw new UnauthorizedException("Неверный…");\n\n@Post("auth/login") @HttpCode(200)  // вход не создаёт',
        items: [['hash', 'Регистрация: в базу только хэш.', 'bcrypt — хэширование'], ['compare', 'Вход: посчитать ещё раз.', 'compare — сравнить'], ['200 на вход', 'POST даёт 201, а вход не создаёт.', 'HttpCode — код ответа']],
        notes: 'bcryptjs написан на чистом JS и ставится везде без компиляции. Токен после входа в уроке 12.' },
      { self: 'Попробуйте сами: допишите регистрацию и вход.', type: 'try', tag: 'пропуски', section: 'bcrypt', title: 'Допишите <em>вход</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// регистрация: в базу хэш\n// вход: сравнить с хэшем\n// не совпало: 401']], file: 'auth.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '// регистрация\nconst passwordHash = await bcrypt.___(password, 10);\n// вход\nconst ok = await bcrypt\n  .___(password, user.passwordHash);\nif (!ok) throw new ___Exception(\n  "Неверный email или пароль");',
        answer: '// регистрация\nconst passwordHash = await bcrypt.hash(password, 10);\n// вход\nconst ok = await bcrypt\n  .compare(password, user.passwordHash);\nif (!ok) throw new UnauthorizedException(\n  "Неверный email или пароль");',
        lines: [['hash', 'сделать хэш с солью.'], ['compare', 'сравнить пароль с хэшем.'], ['UnauthorizedException', '401: не узнали.']],
        notes: 'Доп. вопрос: «а если user не нашёлся?» Та же ошибка 401, об этом последняя тема.' },
      { self: 'Проверьте себя до объяснения: регистрация вернула созданного пользователя целиком. Что не так?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Без хэша', title: 'Ответ <em>целиком</em>', lead: 'return user.', minutes: 2,
        code: 'const user = await this.prisma.user.create({\n  data: { email, name, passwordHash },\n});\nreturn user;', question: 'Что не так с ответом?',
        choices: ['В ответе passwordHash', 'Всё верно', 'Нет id', 'Нужен 204'], correct: 0,
        explain: 'Хэш тоже нельзя отдавать: по нему пароль подбирают у себя, без лимитов. Отдаём только безопасные поля через select.',
        notes: 'Голосование до объяснения.' },
      { self: 'Список безопасных полей задают один раз: PUBLIC. Его ставят в select во всех запросах, которые идут в ответ.\n\nПароль и хэш не пишут и в журнал: console.log с dto выдаст пароль открытым текстом.\n\nИмя поля passwordHash напоминает: это не пароль.',
        id: 'select', focus: [[1, 3], [9, 9], [10, 10]], type: 'theory', tag: 'тема 3 из 5', section: 'Без хэша', title: 'Хэш <em>не наружу</em>',
        lead: 'Ни в ответе, ни в журнале.', minutes: 2, file: 'users.service.ts',
        code: 'export const PUBLIC = {\n  id: true, email: true, name: true, createdAt: true,\n} satisfies Prisma.UserSelect;\n\nthis.prisma.user.create({ data, select: PUBLIC });\nthis.prisma.user.findMany({ select: PUBLIC });\n\n// ✗ так нельзя\nconsole.log("Регистрация", dto);   // пароль в журнале!\nreturn user;                              // хэш в ответе',
        items: [['select', 'Один список «можно показывать».', 'select — выбор полей'], ['Журнал', 'Пароль в console.log: утечка.', 'logging — журнал'], ['passwordHash', 'Имя напоминает: это не пароль.', 'naming — имена']],
        notes: 'satisfies Prisma.UserSelect: TypeScript проверит, что такие поля есть в модели.' },
      { self: 'Проверьте себя: где здесь утечка?', type: 'quiz', vote: true, tag: 'проверка', section: 'Без хэша', title: 'Где <em>утечка</em>?',
        lead: 'Контроллер регистрации.', minutes: 2,
        code: '@Post("register")\nasync register(@Body() dto: RegisterDto) {\n  console.log("Регистрация", dto);\n  return this.users.create(dto);    // select: PUBLIC\n}',
        question: 'Где утечка?', choices: ['console.log пишет пароль в журнал', 'Нет await у create', '@Body не нужен', 'Нигде'], correct: 0,
        explain: 'В dto пароль открытым текстом, и он попадёт в журнал сервера. Пароли и хэши в журнал не пишут.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: email уникальный. Пропустит ли база « Aiperi@Mail.kg » и «aiperi@mail.kg»?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Email', title: 'Один <em>человек</em>?', lead: 'Пробелы и большие буквы.', minutes: 2,
        code: 'model User {\n  email String @unique\n}\n// регистрация: " Aiperi@Mail.kg "\n// регистрация: "aiperi@mail.kg"',
        question: 'Пропустит ли база обоих?',
        choices: ['Да: для базы это разные строки', 'Нет: база сравнит без регистра', 'Ошибка 400', 'Второй заменит первого'], correct: 0,
        explain: 'Для базы это разные строки, и человек зарегистрируется дважды, а войти не сможет. Email приводят к одному виду до проверок.',
        notes: 'Голосование до объяснения.' },
      { self: 'Email приводят к одному виду до проверок: убрать пробелы и сделать маленькие буквы. Это делает Transform в DTO.\n\nТот же normalize ставят и в LoginDto, иначе при входе email не найдётся.\n\nПовтор ловит @unique в базе: P2002, ответ 409 «Email уже занят».',
        id: 'email', focus: [[1, 3], [11, 12], [6, 6]], type: 'theory', tag: 'тема 4 из 5', section: 'Email', title: 'Email: <em>один вид</em>',
        lead: '« Aiperi@Mail.kg » и «aiperi@mail.kg» это один человек.', minutes: 2, file: 'register.dto.ts',
        code: 'const normalize = () => Transform(({ value }) =>\n  typeof value === "string"\n    ? value.trim().toLowerCase() : value);\n\nexport class RegisterDto {\n  @normalize()\n  @IsEmail({}, { message: "$property: неверный email" })\n  email: string;\n}\n\n// в схеме: email String @unique\n// повтор: P2002, ответ 409 «Email уже занят»',
        items: [['Transform', 'Один вид до проверок.', 'normalization — нормализация'], ['@unique', 'Повтор ловит база: 409.', 'unique — уникальность'], ['И при входе', 'Тот же normalize в LoginDto.', 'consistency — одинаково']],
        notes: 'Без нормализации человек зарегистрируется дважды и не сможет войти.' },
      { self: 'Попробуйте сами: приведите email к одному виду.', type: 'try', tag: 'пропуски', section: 'Email', title: 'Один <em>вид</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// " Aiperi@Mail.kg "\n//   → "aiperi@mail.kg"\n// без пробелов, маленькие буквы']], file: 'register.dto.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const normalize = () => Transform(({ value }) =>\n  typeof value === "string"\n    ? value.___().___() : value);',
        answer: 'const normalize = () => Transform(({ value }) =>\n  typeof value === "string"\n    ? value.trim().toLowerCase() : value);',
        lines: [['trim()', 'убрать пробелы по краям.'], ['toLowerCase()', 'все буквы маленькие.']],
        notes: 'Доп. вопрос: «зачем проверка typeof?» Если пришло число или null, у него нет trim, и сервер упадёт.' },
      { self: 'Проверьте себя до объяснения: чем опасен этот код входа?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Защита',
        title: 'Что <em>не так</em>?', lead: 'Код входа.', minutes: 2,
        code: 'const user = await this.prisma.user\n  .findUnique({ where: { email } });\nif (!user) throw new NotFoundException("Такого email нет");\nif (!(await bcrypt.compare(password, user.passwordHash)))\n  throw new UnauthorizedException("Неверный пароль");',
        question: 'Чем опасен этот код?', choices: ['Разные ошибки выдают, какие email есть', 'compare не работает с хэшем', 'Нужен findMany', 'Ничем'],
        correct: 0, explain: 'Злоумышленник проверит список email: 404 значит нет, 401 значит есть. Нужна одна ошибка: «Неверный email или пароль».',
        notes: 'Голосование до объяснения.' },
      { self: 'Медленный хэш не спасает простые пароли: 12345678 найдут первым. Поэтому правило пароля: от 8 символов, буквы и цифры.\n\nОшибка входа одна на все случаи: «Неверный email или пароль». Иначе по разным ответам узнают, какие email есть.\n\nПосле 5 ошибок вход блокируют на 15 минут, а на /auth/login лимит запросов из урока 6.',
        id: 'brute', focus: [[2, 3], [6, 7], [10, 11]], type: 'theory', tag: 'тема 5 из 5', section: 'Защита', title: 'Против <em>подбора</em>',
        lead: 'Хэш медленный, но простые пароли найдут.', minutes: 3, file: 'auth.service.ts',
        code: '// 1. правило пароля: от 8, буквы и цифры\n@MinLength(8)\n@Matches(/(?=.*\\p{L})(?=.*\\d)/u)\n\n// 2. одна ошибка на всё\nthrow new UnauthorizedException(\n  "Неверный email или пароль");\n\n// 3. блокировка: 5 ошибок, и 15 минут ждать\nif (user.lockedUntil > new Date())\n  throw new HttpException("Подождите 15 минут", 429);\n\n// 4. лимит запросов на /auth/login: @Throttle',
        items: [['Правило', '12345678 первым в любом словаре.', 'password policy — правило пароля'], ['Одна ошибка', 'Не подсказываем, какие email есть.', 'user enumeration — перебор email'], ['Блокировка', 'Во время блока даже верный пароль: 429.', 'lockout — блокировка']],
        notes: 'Подробнее о правах и ролях в уроке 13.' },
      { self: 'Проверьте себя: пять неверных паролей подряд, а шестой верный, но во время блокировки. Что ответить?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Защита', title: 'Верный <em>во время блока</em>', lead: 'Шестая попытка.', minutes: 2,
        code: '// aiperi: 5 неверных паролей за минуту\n// lockedUntil = сейчас + 15 минут\n// 6-я попытка: пароль верный', question: 'Что ответить?',
        choices: ['429: подождите', '200: пароль же верный', '401', '403'], correct: 0,
        explain: 'Во время блокировки пароль не проверяем вовсе: иначе подбор продолжится. Ответ 429.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры в регистрации и входе.', minutes: 3,
        notes: 'Каждая ошибка это настоящая уязвимость из учебных и не только проектов.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>регистрация и вход</em>',
        lead: 'Модель, bcrypt, select без хэша, email в одном виде, одна ошибка, смена пароля.', minutes: 30, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: клуб по приглашениям. Код приглашения, первый пользователь становится админом, список без хэшей, удаление с паролем.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>клуб по приглашениям</em>',
        lead: 'Код приглашения, первый это админ, список без хэшей, удаление с паролем.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в практику урока можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Пароль в базе', problem: 'Пароли пользователей лежат в базе открытым текстом.', ask: 'Что нужно хранить вместо пароля?', bad: 'await prisma.user.create({\n  data: { email, password: dto.password },\n});', good: 'const passwordHash = await bcrypt.hash(dto.password, 10);\nawait prisma.user.create({ data: { email, passwordHash } });', why: 'Утечка базы = утечка всех паролей. Храним только хэш.' },
      { title: 'Хэш в ответе', problem: 'Регистрация возвращает passwordHash.', ask: 'Какие поля можно отдавать наружу?', bad: 'return this.prisma.user.create({ data });\n// { id, email, passwordHash: "$2a$10$…" }', good: 'return this.prisma.user.create({\n  data, select: PUBLIC });', why: 'По хэшу можно подбирать пароль офлайн. Наружу — только безопасные поля.' },
      { title: 'Сравнили строки', problem: 'Хотели проверить пароль при входе, а проверка всегда false.', ask: 'Можно ли сравнивать хэш с паролем как строки?', bad: 'if (user.passwordHash === dto.password)\n// всегда false', good: 'await bcrypt.compare(dto.password, user.passwordHash)', why: 'Хэш и пароль — разные строки. Сравнивает только bcrypt.compare.' },
      { title: 'Хэш без await', problem: 'Хотели сохранить хэш, а в базе «[object Promise]».', ask: 'Чего не хватает перед bcrypt.hash?', bad: 'const passwordHash = bcrypt.hash(p, 10);\n// в базу ушёл "[object Promise]"', good: 'const passwordHash = await bcrypt.hash(p, 10);', why: 'hash асинхронный. Без await в базе окажется не хэш.' },
      { title: 'Два аккаунта на одного', problem: 'Один человек зарегистрировался дважды: « Aiperi@Mail.kg » и «aiperi@mail.kg».', ask: 'Что сделать с email до сохранения?', bad: '// « Aiperi@Mail.kg » и «aiperi@mail.kg»\n// — @unique не сработал', good: '@Transform(({ value }) =>\n  value.trim().toLowerCase())', why: 'Для базы это разные строки. Нормализуйте email до сохранения.' },
      { title: 'Пароль в логах', problem: 'В логах сервера видны пароли пользователей.', ask: 'Что нельзя писать в логи?', bad: 'console.log("Регистрация:", dto);\n// { email, name, password: "secret123" }', good: 'console.log("Регистрация:", dto.email);', why: 'Логи читают многие и хранят долго. Пароли туда не пишут.' },
    ],

    practice: {
      joint: {
        title: 'Регистрация и вход', files: 'src/TASK.ts',
        tasks: [
          ['Модель', 'passwordHash', '@unique'],
          ['Хэш', 'bcrypt.hash', 'НОВОЕ'],
          ['Наружу', 'select: PUBLIC', 'без хэша'],
          ['Email', 'Transform', 'один вид'],
          ['Соль', 'одинаковые пароли', 'разные хэши'],
          ['Вход', 'bcrypt.compare', 'одна ошибка'],
          ['Смена', 'старый пароль', '204'],
          ['Итог', 'check:api', '14 строк'],
        ],
      },
      solo: {
        title: 'Клуб по приглашениям', files: 'src/TASK.ts',
        tasks: [
          ['Модель', 'role', 'Member'],
          ['Код', 'приглашение', '403'],
          ['Первый', 'admin', 'count'],
          ['Хэш', 'bcrypt', '409'],
          ['Список', 'select', 'без хэшей'],
          ['Вход', 'compare', '401'],
          ['Удалить', 'с паролем', '204'],
          ['Итог', 'check:api', '11 строк'],
        ],
      },
    },

    glossary: [
      ['Хэш', 'hash', '«хэш»', '$2a$10$…'],
      ['Хэширование', 'hashing', '«хэширование»', 'bcrypt.hash'],
      ['Соль', 'salt', '«солт»', '22 случайных символа'],
      ['Стоимость', 'cost factor', '«кост»', '10 → 2¹⁰ раундов'],
      ['Односторонняя функция', 'one-way function', '«ван вэй»', 'обратно нельзя'],
      ['Шифрование', 'encryption', '«энкрипшн»', 'можно расшифровать'],
      ['Открытый текст', 'plaintext', '«плейнтекст»', 'пароль как есть'],
      ['Аутентификация', 'authentication', '«аутентификация»', 'кто вы?'],
      ['Учётные данные', 'credentials', '«кредс»', 'email + пароль'],
      ['Перебор', 'brute force', '«брутфорс»', 'подбор паролей'],
      ['Блокировка', 'lockout', '«локаут»', '5 ошибок → 15 минут'],
      ['Раскрытие пользователей', 'user enumeration', '«энумерейшн»', 'разные ошибки входа'],
      ['Нормализация', 'normalization', '«нормализация»', 'trim().toLowerCase()'],
      ['Утечка', 'data breach', '«брич»', 'база в чужих руках'],
    ],

    summary: [
      ['Хэш', 'hash', ['Обратно в пароль — нельзя.', 'Соль: одинаковые пароли → разные хэши.', 'bcrypt медленный нарочно.']],
      ['bcrypt', 'bcryptjs', ['`await bcrypt.hash(password, 10)`.', '`await bcrypt.compare(password, hash)`.', 'Поле — `passwordHash`.']],
      ['Наружу', 'select', ['`select: PUBLIC` во всех ответах.', 'Ни пароля, ни хэша.', 'Не логировать dto с паролем.']],
      ['Email', 'email', ['`@Transform` → trim + lowerCase.', '`@unique` → P2002 → 409.', 'И в регистрации, и во входе.']],
      ['Вход', 'login', ['Одна ошибка: «Неверный email или пароль».', '`@HttpCode(200)`.', 'Смена пароля — со старым паролем.']],
      ['Подбор', 'brute force', ['Правило: буквы и цифры, от 8.', 'Блокировка после 5 ошибок → 429.', 'Лимит запросов на вход.']],
    ],
    exceptions: [
      'Пароль «как есть» в базе — утечка всех аккаунтов сразу.',
      'Хэш тоже не отдаём — select без passwordHash.',
      'bcrypt.hash и compare асинхронные — без await в базе «Promise».',
      'Хэш и пароль не сравнивают через === — только bcrypt.compare.',
      'md5 и sha256 для паролей не годятся — слишком быстрые.',
      'Email без нормализации — два аккаунта у одного человека.',
      'Разные ошибки входа выдают, какие email есть.',
      'POST входа — @HttpCode(200), он ничего не создаёт.',
      'Во время блокировки даже верный пароль — 429.',
      'Пароли и dto целиком в console.log не пишем.',
    ],
  };
})();
