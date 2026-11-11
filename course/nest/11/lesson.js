/* NestJS #11. Пользователи и хэширование паролей */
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
    track: 'nest', n: 11, title: 'Пользователи и хэширование паролей',
    methods: ['bcrypt.hash', 'bcrypt.compare', 'select', 'Transform', 'IsEmail', 'MinLength', 'Matches', 'UnauthorizedException', 'ConflictException', 'HttpCode', 'HttpException'],
    materials: {
      joint: { title: 'Вместе: регистрация и вход', files: ['src/TASK.ts', 'src/users/users.service.ts', 'src/auth/dto.ts', 'src/auth/auth.module.ts', 'prisma/schema.prisma', 'package.json'] },
      solo: { title: 'Самостоятельно: клуб по приглашениям', files: ['src/TASK.ts', 'src/club/club.module.ts', 'prisma/schema.prisma', 'package.json'] },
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
      h1: 'Пароль —<br><span>только хэш</span>',
      sub: 'Пользователи в базе: регистрация, вход и смена пароля. Пароль никогда не хранится и не возвращается — только bcrypt-хэш с солью, и только в базе.',
      pills: ['bcrypt', 'соль', 'compare', 'select без хэша', 'email в одном виде', 'блокировка'],
      console: [['secret123', '$2a$10$…', 'string'], ['тот же пароль', 'другой хэш', 'boolean'], ['неверный пароль', '401', 'error'], ['passwordHash', 'наружу — нет', 'error']],
      input: 'bcrypt.hash(password, 10)',
      caption: 'nestjs',
    },
    end: {
      h1: 'Хэш в базе,<br><em>наружу — ничего.</em>',
      p: 'bcrypt превращает пароль в хэш с солью — обратно не превратить. Вход сравнивает хэши. Ответы — через select без хэша, ошибка входа — одна на все случаи, подбор — медленный и ограниченный.',
      tags: ['bcrypt.hash(p, 10)', 'bcrypt.compare', 'select: PUBLIC', 'trim().toLowerCase()', 'одна ошибка входа'],
      next: 'JWT-аутентификация: токен вместо пароля в каждом запросе.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['два одинаковых пароля', 'разные хэши', 'boolean'], ['bcrypt.compare верного', 'true', 'boolean'], ['хэш → пароль', 'невозможно', 'error'], ['« Aiperi@Mail.kg »', 'aiperi@mail.kg', 'string'],
          ['повтор email', '409', 'error'], ['вход: нет такого email', '401, тот же текст', 'error'], ['ответ без select', 'хэш утёк', 'error'], ['6-я ошибка подряд', '429', 'error']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #11. Пользователи в базе. Главное правило урока: пароль нигде не хранится и не возвращается. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'База <em>утекла</em>', lead: 'Так бывает даже у больших компаний.', minutes: 2,
        code: 'model User {\n  email    String @unique\n  password String          // как есть\n}\n\n// злоумышленник скачал таблицу User', question: 'Что он сможет?', choices: ['Войти во все аккаунты — и на других сайтах с тем же паролем', 'Ничего — пароли в базе', 'Только прочитать email', 'Изменить дизайн сайта'], correct: 0,
        explain: 'Пароль «как есть» — подарок злоумышленнику. Люди повторяют пароли, поэтому пострадают и другие сайты. Храним только хэш.', notes: 'Расскажите про реальные утечки — поищите свежую новость.' },
      { type: 'theory', tag: 'хэш', section: 'Хэш', title: 'Хэш — <em>в одну сторону</em>', lead: 'Из пароля можно получить хэш, из хэша пароль — нет.', minutes: 5,
        code: 'bcrypt.hash("secret123", 10)\n// "$2a$10$SVsrnjsiM0JdtV26BgNTwOGAa8yRxIOgX1RhTasKAye.X/eVXx.Sy"\n//   ↑    ↑  ↑ соль (22 символа)    ↑ сам хэш\n//   │    └ стоимость: 2¹⁰ раундов\n//   └ версия bcrypt\n\nbcrypt.hash("secret123", 10)   // ещё раз — ДРУГОЙ хэш (новая соль)\nbcrypt.compare("secret123", hash)  // true\nbcrypt.compare("secret124", hash)  // false',
        items: [['Не шифрование', 'Шифр можно расшифровать ключом. Хэш — нельзя никак.', 'one-way'], ['Соль', 'Случайная добавка: одинаковые пароли → разные хэши.', 'salt'], ['Медленно нарочно', 'Стоимость 10 — подбор миллионов паролей займёт годы.', 'cost factor']],
        notes: 'Не используйте md5 и sha256 для паролей: они быстрые — подбор тоже быстрый.' },
      { type: 'hash', tag: 'путь пароля', section: 'Хэш', title: 'Путь <em>пароля</em>', lead: 'Нажимайте «Следующий шаг»: регистрация, вход, утечка.', minutes: 7, steps: P.length, notes: 'Главное: compare не расшифровывает, а считает ещё раз. Хэш тоже не отдаём.' },
      { type: 'theory', tag: 'bcrypt', section: 'Nest', title: 'Регистрация и <em>вход</em>', lead: 'Два вызова bcrypt — и пароль в безопасности.', minutes: 4,
        code: 'import * as bcrypt from "bcryptjs";\n\n// регистрация\nconst passwordHash = await bcrypt.hash(dto.password, 10);\nawait this.prisma.user.create({\n  data: { email, name, passwordHash } });\n\n// вход\nconst user = await this.prisma.user\n  .findUnique({ where: { email } });\nconst ok = user &&\n  (await bcrypt.compare(dto.password, user.passwordHash));\nif (!ok) throw new UnauthorizedException("Неверный…");\n\n@Post("auth/login") @HttpCode(200)  // вход не создаёт',
        items: [['bcryptjs', 'Версия на чистом JS — ставится везде без компиляции.', 'bcryptjs'], ['await', 'hash и compare асинхронные и медленные.', 'async'], ['200 на вход', 'POST по умолчанию 201 — для входа ставим 200.', 'HttpCode']],
        notes: 'Токен после входа — урок 12. Сегодня вход просто возвращает профиль.' },
      { type: 'theory', tag: 'не отдавать', section: 'Nest', title: 'Хэш — <em>не наружу</em>', lead: 'Ни в ответе, ни в логах.', minutes: 4,
        code: 'export const PUBLIC = {\n  id: true, email: true, name: true, createdAt: true,\n} satisfies Prisma.UserSelect;\n\nthis.prisma.user.create({ data, select: PUBLIC });\nthis.prisma.user.findMany({ select: PUBLIC });\n\n// ✗ так нельзя\nconsole.log("Новый пользователь", dto);   // пароль в логах!\nreturn user;                              // хэш в ответе',
        items: [['select', 'Один список «можно показывать» — везде.', 'select'], ['Логи', 'Пароли и хэши в console.log — утечка.', 'logging'], ['passwordHash', 'Имя поля напоминает: это не пароль.', 'naming']],
        notes: 'satisfies Prisma.UserSelect — TypeScript проверит, что поля есть в модели.' },
      { type: 'theory', tag: 'email', section: 'Nest', title: 'Email — <em>один вид</em>', lead: '« Aiperi@Mail.kg » и «aiperi@mail.kg» — один человек.', minutes: 3,
        code: 'const normalize = () => Transform(({ value }) =>\n  typeof value === "string" ? value.trim().toLowerCase() : value);\n\nexport class RegisterDto {\n  @normalize() @IsEmail({}, { message: "$property: неверный email" })\n  email: string;\n}\n\n// в схеме — email String @unique\n// повтор → P2002 → 409 «Email уже занят»',
        items: [['Transform', 'Привести к одному виду ДО проверок.', 'normalization'], ['@unique', 'Повтор ловит база — даже при гонке.', 'unique'], ['И при входе', 'Тот же normalize в LoginDto.', 'consistency']],
        notes: 'Без нормализации человек зарегистрируется дважды и не сможет войти.' },
      { type: 'theory', tag: 'перебор', section: 'Защита', title: 'Против <em>подбора</em>', lead: 'Хэш медленный, но простые пароли всё равно найдут.', minutes: 4,
        code: '// 1. правило пароля\n@MinLength(8) @Matches(/(?=.*\\p{L})(?=.*\\d)/u)   // буквы и цифры\n\n// 2. одна ошибка на всё\nthrow new UnauthorizedException("Неверный email или пароль");\n\n// 3. блокировка: 5 ошибок → 15 минут\nif (user.lockedUntil > new Date())\n  throw new HttpException("Подождите 15 минут", 429);\n\n// 4. лимит запросов на /auth/login — @Throttle (урок 6)',
        items: [['Правило', '12345678 — первым в любом словаре.', 'password policy'], ['Одна ошибка', 'Не подсказываем, какие email есть.', 'user enumeration'], ['Блокировка', 'Даже верный пароль во время блока — 429.', 'lockout']],
        notes: 'Подробнее о правах и ролях — урок 13.' },
      { type: 'quiz', tag: 'проверка', section: 'Защита', title: 'Что <em>не так</em>?', lead: 'Код входа.', minutes: 2,
        code: 'const user = await this.prisma.user.findUnique({ where: { email } });\nif (!user) throw new NotFoundException("Такого email нет");\nif (!(await bcrypt.compare(password, user.passwordHash)))\n  throw new UnauthorizedException("Неверный пароль");', question: 'Чем опасен этот код?', choices: ['Разные ошибки выдают, какие email зарегистрированы', 'compare не работает с хэшем', 'Нужен findMany', 'Ничем'], correct: 0,
        explain: 'Злоумышленник проверит список email: 404 — нет, 401 — есть. Нужна одна ошибка: «Неверный email или пароль».', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: соль, compare, одна ошибка, select.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры в регистрации и входе.', minutes: 4, notes: 'Каждая — реальная уязвимость из учебных и не только проектов.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>регистрация и вход</em>', lead: 'Модель, bcrypt, select без хэша, email в одном виде, одна ошибка, смена пароля.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>клуб по приглашениям</em>', lead: 'Код приглашения, первый — админ, список без хэшей, удаление с паролем.', minutes: 15, notes: 'Подглядывать в совместную практику можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: регистрация.' },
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
