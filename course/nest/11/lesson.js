/* NestJS #11. Пользователи и хэширование паролей
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (пюре из блендера), у каждой темы вопрос до объяснения и действие после.
   Свой вид «путь пароля» в теме хэша; «одна ошибка входа» вошла в тему защиты от подбора. Задания прежние.
   23.12: код тем из настоящего проекта практики (register и login сервиса, оба DTO, вход с блокировкой), у темы 3 минуты;
   «путь пароля» стал повторением после темы 3 (он показывает compare и select, их до этого не было), необязательным;
   в «без кода» специя стала солью: так и называется то, что делает хэши разными.
   01.01: вместо набора кода проект «Стена граффити» (project/), домашнее по программе docs/PRACTICE.md;
   практика про читательский билет и PIN: email и пароль с теми же шагами остались только в домашнем. */
(() => {
  const CODE = 'async register(dto: RegisterDto) {\n  const passwordHash = await bcrypt.hash(dto.password, 10);\n  return this.prisma.user.create({\n    data: { email: dto.email, name: dto.name, passwordHash },\n    select: PUBLIC,              // без хэша\n  });\n}\nasync login(dto: LoginDto) {\n  const user = await this.prisma.user.findUnique({\n    where: { email: dto.email } });\n  const ok = user !== null &&\n    (await bcrypt.compare(dto.password, user.passwordHash));\n  if (!user || !ok)\n    throw new UnauthorizedException("Неверный email или пароль");\n  return { id: user.id, name: user.name };\n}';
  const H1 = '$2a$10$SVsrnjsiM0Jd…eVXx.Sy', H2 = '$2a$10$k7Qp1cM2aZx9…3Lw0pQe';
  // flow — [что, значение, класс]; rows — таблица User в базе
  const P = [
    { line: [2, 3, 4], flow: [['пароль', 'secret123', ''], ['bcrypt.hash(…, 10)', 'соль SVsrnjsi… + 1024 раунда', 'work'], ['в базу', H1, 'ok']], rows: [['aiperi@mail.kg', H1]], res: 'пароль нигде не сохранён', say: 'bcrypt смешивает пароль со случайной солью и долго «перемешивает». В базу идёт только хэш: 60 символов.', term: 'hash' },
    { line: [2], flow: [['пароль', 'secret123', ''], ['bcrypt.hash(…, 10)', 'другая соль k7Qp1cM2…', 'work'], ['в базу', H2, 'ok']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: 'одинаковые пароли → разные хэши', say: 'У Бекзата тот же пароль, но соль другая, и хэш совсем другой. По базе не видно, у кого пароли совпали.', term: 'salt' },
    { line: [9, 11, 12], flow: [['вход', 'secret123', ''], ['bcrypt.compare', 'соль берём из хэша, считаем ещё раз', 'work'], ['сравнение', 'совпало ✓', 'ok']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: '200 · вход: Айпери', say: 'compare не «расшифровывает» хэш. Он считает хэш введённого пароля с той же солью и сравнивает.', term: 'compare' },
    { line: [12, 13, 14], flow: [['вход', 'secret124', ''], ['bcrypt.compare', 'та же соль, другой пароль', 'work'], ['сравнение', 'не совпало ✗', 'bad']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: '401 · Неверный email или пароль', err: true, say: 'Одна буква, и хэш совсем другой. И один текст ошибки на «нет email» и «неверный пароль».', term: '401 Unauthorized' },
    { line: [], flow: [['утечка базы', 'хранили password', 'bad'], ['злоумышленник', 'видит secret123', 'bad'], ['итог', 'вход везде, где тот же пароль', 'bad']], rows: [['aiperi@mail.kg', 'secret123'], ['bek@mail.kg', 'secret123']], res: 'все аккаунты взломаны сразу', err: true, say: 'Если хранить пароли как есть, после одной утечки злоумышленник входит во все аккаунты. И на других сайтах тоже: люди повторяют пароли.', term: 'plaintext' },
    { line: [2], flow: [['утечка базы', 'хранили bcrypt-хэш', 'ok'], ['подбор', '1 попытка ≈ 0,1 с', 'work'], ['итог', 'сложный пароль: годы перебора', 'ok']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: 'хэш не обратить, только подбирать', say: 'Хэш нельзя превратить обратно в пароль. Подбор медленный нарочно: стоимость 10 это 2¹⁰ раундов. Простые пароли всё равно найдут, поэтому есть правило пароля и блокировка.', term: 'one-way function' },
    { line: [5], flow: [['ответ API', 'select: PUBLIC', 'ok'], ['в JSON', 'id, email, name, createdAt', 'ok'], ['passwordHash', 'никогда наружу', 'ok']], rows: [['aiperi@mail.kg', H1], ['bek@mail.kg', H2]], res: '{ id: 1, email: "aiperi@mail.kg", name: "Айпери" }', say: 'Даже хэш не отдаём: по нему можно подбирать пароль у себя дома. select: PUBLIC стоит в каждом ответе.', term: 'select' },
  ];

  window.LESSON = {
    track: 'nest', n: 11, title: 'Пользователи и хэширование паролей', standard: 2,
    methods: ['bcrypt.hash', 'bcrypt.compare', 'select', 'Transform', 'IsEmail', 'MinLength', 'Matches', 'UnauthorizedException', 'ConflictException', 'HttpCode', 'HttpException'],
    materials: {
      joint: { title: 'Практика: читательский билет', files: ['src/TASK.ts', 'src/readers/readers.service.ts', 'src/auth/dto.ts', 'src/auth/auth.module.ts', 'prisma/schema.prisma', 'package.json'] },
      solo: { title: 'Дополнительно: клуб по приглашениям', files: ['src/TASK.ts', 'src/club/club.module.ts', 'prisma/schema.prisma', 'package.json'] },
      homework: { title: 'Домашнее задание: регистрация', files: ['src/TASK.ts', 'src/users/users.module.ts', 'prisma/schema.prisma', 'package.json'] },
    },
    platform: {
      homework: `«Регистрация»

«Кинотека» до сих пор никого не узнаёт. Вы заводите в ней пользователей: регистрация с хэшем bcrypt, вход с одной ошибкой на все случаи, закрытый на 15 минут вход после пяти неверных паролей, публичный профиль и смена email по паролю. Сам пароль не хранится нигде и не попадает ни в один ответ.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Первая миграция: npm run db:migrate -- --name init (это шаг 1).
4. Проверка: npm run check:api (пересоздаёт базу). Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (7 шагов):
• поле passwordHash и миграция init;
• регистрация: хэш в базу, в ответ только поля из PUBLIC, 409 на занятый email;
• правила: email в одном виде, в пароле буквы и цифры;
• вход: bcrypt.compare и один ответ 401 на любую ошибку;
• пять ошибок подряд: миграция login_lock, вход закрыт на 15 минут, 429;
• публичный профиль и смена имени;
• смена email: свой DTO, путь и проверка пароля.

В шагах с новой темой есть «Как» с пропусками, остальное вы пишете сами. В конце есть бонус по желанию: запасной код на случай, если пароль забыли.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Хранить пароль хэшем', 'hash', 'Из хэша пароль не получить; соль делает одинаковые пароли разными'],
        ['Сделать регистрацию и вход на bcrypt', 'bcrypt', '`await bcrypt.hash` при регистрации, `await bcrypt.compare` при входе'],
        ['Отдавать пользователя без хэша', 'select', '`select: PUBLIC` во всех ответах; пароль и хэш не пишем в журнал'],
        ['Привести email к одному виду', 'email', '`normalize()` в обоих DTO: без пробелов, маленькие буквы'],
        ['Защитить вход от подбора', 'brute', 'Одна ошибка 401 на всё, после 5 ошибок 429 на 15 минут'],
      ],
    },
    end: {
      next: 'NestJS #12: JWT-аутентификация, токен вместо пароля в каждом запросе.',
    },

    // «Без кода» (шаблон движка scene): из яблока пюре, обратно нельзя; щепотка соли делает пюре разным (соль так и называется
    // в bcrypt, слово запомнится); проверка повтором с той же солью; это bcrypt. Свой рисунок блендера заказан (отчёт 23.12)
    scene: { main: { steps: [{ art: 'blender', label: 'В одну сторону', input: 'яблоко', output: 'пюре', say: 'Блендер за секунду делает из яблока пюре. Собрать яблоко обратно из пюре нельзя никаким способом.' }, { art: 'blender', label: 'Щепотка соли', input: 'яблоко', output: 'пюре', salt: 'соль', say: 'Повар добавляет щепотку соли, каждому гостю свою. Из двух одинаковых яблок выходит разное пюре.' }, { art: 'blender', label: 'Проверка', input: 'яблоко?', salt: 'та же', check: true, say: 'Для проверки яблоко снова кладут в блендер с той же солью. Пюре совпало с образцом: яблоко то же.' }, { art: 'editor', label: 'В коде', ok: true, lines: ['hash = bcrypt.hash(pass)', 'bcrypt.compare(pass, hash)'], bad: [2, 0, 26], tip: 'посчитать ещё раз', say: 'В коде блендер это bcrypt. hash делает хэш с солью, compare считает ещё раз и сравнивает. Сам пароль не хранится.' }], sum: 'Из хэша пароль не получить: при входе считают ещё раз и сравнивают.', term: 'hash — хэш, salt — соль' } },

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
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>@unique</em>', file: 'schema.prisma', lead: 'Урок NestJS #8: коды ошибок.', minutes: 2,
        code: 'model User {\n  id    Int    @id @default(autoincrement())\n  email String @unique\n}\n// второй пользователь с тем же email',
        question: 'Что ответит база?', choices: ['P2002, отвечаем 409', 'Создаст второго', 'P2025, отвечаем 404', 'Заменит первого'], correct: 0,
        explain: '@unique проверяет база: повтор даёт P2002, а мы отвечаем 409 «Email уже занят».', notes: 'Голосование.' },
      { self: 'Разминка по уроку NestJS #9: select отдаёт только перечисленные поля.\n\nСегодня так спрячем хэш пароля из всех ответов.', type: 'quiz',
        vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>select</em>', file: 'products.service.ts', lead: 'Урок NestJS #9: только нужные поля.', minutes: 2,
        code: 'prisma.product.findMany({\n  select: { id: true, title: true },\n});', question: 'Какие поля будут в ответе?',
        choices: ['Только id и title', 'Все поля', 'Все, кроме id и title', 'Ошибка'], correct: 0,
        explain: 'select отдаёт только перечисленные поля. Остальные в ответ не попадут.', notes: 'Голосование.' },
      { self: 'Хэш пароля похож на пюре из блендера. Из яблока пюре сделать можно, а обратно нельзя. Щепотка соли делает пюре разным даже из одинаковых яблок. Проверяют так: снова кладут в блендер с той же солью и сравнивают.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Хэширование: пароль в хэш можно, <em>обратно нельзя</em>',
        lead: 'Пример из кухни: блендер и щепотка соли.', minutes: 2, notes: 'Без кода. На первом шаге спросите: «можно ли по пюре узнать, какое было яблоко?» На третьем: «зачем та же соль?» Без неё пюре выйдет другим, и проверка не сойдётся. Слово «соль» (salt) в bcrypt настоящее, его запомнят по кухне.' },
      { self: 'Проверьте себя до объяснения: пароли лежат в базе как есть, и злоумышленник скачал таблицу. Что он сможет?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Хэш', title: 'База <em>утекла</em>', file: 'schema.prisma', lead: 'Так бывает даже у больших компаний.', minutes: 2,
        code: 'model User {\n  email    String @unique\n  password String          // как есть\n}\n\n// злоумышленник скачал таблицу User',
        question: 'Что он сможет?', choices: ['Войти везде, и на других сайтах', 'Ничего: пароли в базе', 'Только прочитать email', 'Изменить дизайн сайта'],
        correct: 0, explain: 'Пароль «как есть» это подарок злоумышленнику. Люди повторяют пароли, поэтому пострадают и другие сайты. Храним только хэш.',
        notes: 'Голосование до объяснения. Расскажите про свежую утечку из новостей.' },
      { self: 'Хэш получают из пароля, а пароль из хэша получить нельзя. У библиотеки bcrypt есть `hash` и `compare`, а функции «расшифровать» нет. Это не шифрование: шифр открывают ключом, хэш открыть нечем.\n\nВ строке хэша лежат версия bcrypt, стоимость 10 и соль. Стоимость 10 значит 2¹⁰ = 1024 раунда перемешивания: одна попытка на обычном компьютере идёт около 0,1 секунды. Миллион вариантов это уже больше суток, а у длинного пароля из букв и цифр вариантов в миллиарды раз больше.\n\nСоль это 22 случайных знака, у каждого вызова свои. Поэтому один и тот же пароль дважды даёт два разных хэша.',
        id: 'hash', focus: [[1, 2], [4, 7], [9, 10]], type: 'theory', tag: 'тема 1 из 5', section: 'Хэш', title: 'Хэш: <em>в одну сторону</em>',
        lead: 'Из хэша пароль не достать.', minutes: 3, file: 'bcrypt',
        code: 'const a = await bcrypt.hash("secret123", 10);\n// bcrypt.decrypt(a)   ✗ такой функции нет\n\n// a = "$2a$10$SVsrnjsiM0JdtV26BgNTwO…X/eVXx.Sy"\n//       ↑  ↑  ↑ соль: 22 знака, потом сам хэш\n//       │  └ стоимость 10: 2¹⁰ = 1024 раунда\n//       └ версия bcrypt\n\nconst b = await bcrypt.hash("secret123", 10);\nconsole.log(a === b);   // false: у b своя соль',
        items: [['В одну сторону', 'Есть hash, «расшифровать» нечем.', 'one-way function — односторонняя функция'], ['Что внутри', 'Версия, стоимость 10 и соль.', 'cost factor — стоимость'], ['Соль', 'Один пароль дважды: разные хэши.', 'salt — соль']],
        notes: 'Шаг 1: спросите «а где функция decrypt?» Её нет. Шаг 2: покажите пальцем на $2a, 10 и начало соли. Шаг 3: соль поэтому и нужна: по базе не видно, у кого пароли совпали. md5 и sha256 для паролей не годятся: они быстрые, и подбор быстрый.' },
      { self: 'Проверьте себя: теперь в базе только хэши bcrypt, и таблицу снова скачали. Что сможет злоумышленник?', type: 'quiz', vote: true, tag: 'проверка', section: 'Хэш',
        title: 'Утекли <em>хэши</em>', file: 'таблица User', lead: 'Та же утечка, но в базе хэши.', minutes: 2,
        code: '// скачанная таблица User:\n// aiperi@mail.kg  $2a$10$SVsrnjsiM0Jd…eVXx.Sy\n// bek@mail.kg     $2a$10$k7Qp1cM2aZx9…3Lw0pQe', question: 'Что он сможет?',
        choices: ['Только подбирать пароли, и медленно', 'Расшифровать хэши ключом', 'Войти, вставив хэш вместо пароля', 'Узнать, у кого пароли совпали'], correct: 0,
        explain: 'Хэш не расшифровать. Вставить хэш вместо пароля тоже нельзя: сервер сам сделает из него хэш, и он не совпадёт. Остаётся перебор: около 0,1 секунды на каждую попытку.',
        notes: 'Голосование. Последний вариант про соль: у Айпери и Бекзата одинаковые пароли, но хэши разные, поэтому совпадения не видно.' },
      { self: 'Проверьте себя до объяснения: в базе только хэш. Как проверить пароль при входе?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'bcrypt', title: 'Проверить <em>пароль</em>', file: 'вход', lead: 'В базе только хэш.', minutes: 2,
        code: '// в базе: passwordHash = "$2a$10$SVs…Sy"\n// вход: { email, password: "secret123" }', question: 'Как проверить пароль?',
        choices: ['bcrypt.compare(password, hash)', 'Расшифровать хэш', 'hash === password', 'Сравнить длину'], correct: 0,
        explain: 'compare берёт соль из хэша, считает хэш введённого пароля ещё раз и сравнивает. Ничего не расшифровывается.',
        notes: 'Голосование до объяснения.' },
      { self: 'Это регистрация и вход в сервисе пользователей. При регистрации пароль сначала проходит через `bcrypt.hash`, и в базу идёт только поле `passwordHash`. Самого пароля в базе нет.\n\nПри входе находим пользователя по email. Если его нет, `user` равен `null`, и сравнивать нечего. Если есть, `bcrypt.compare` сравнивает введённый пароль с хэшем.\n\n`hash` и `compare` медленные и возвращают обещание (Promise): перед ними всегда `await`, иначе в базу уйдёт «[object Promise]».\n\nНет такого email или не тот пароль: ответ один, 401 «Неверный email или пароль».',
        id: 'bcrypt', focus: [[2, 4], [7, 10], [11, 12]], type: 'theory', tag: 'тема 2 из 5', section: 'bcrypt', title: 'Регистрация и <em>вход</em>',
        lead: 'Два вызова bcrypt.', minutes: 3, file: 'users.service.ts',
        code: 'async register(dto: RegisterDto) {\n  const passwordHash = await bcrypt.hash(dto.password, 10);\n  await this.prisma.user.create({\n    data: { email: dto.email, name: dto.name, passwordHash } });\n}\nasync login(dto: LoginDto) {\n  const user = await this.prisma.user.findUnique({\n    where: { email: dto.email } });\n  const ok = user !== null &&\n    (await bcrypt.compare(dto.password, user.passwordHash));\n  if (!user || !ok)\n    throw new UnauthorizedException("Неверный email или пароль");\n  return { id: user.id, name: user.name };\n}',
        items: [['hash', 'С await, иначе в базе «[object Promise]».', 'bcrypt — хэширование паролей'], ['compare', 'Соль берёт из хэша, считает ещё раз.', 'compare — сравнить'], ['401', 'Один ответ на любую ошибку входа.', 'Unauthorized — не узнали']],
        notes: 'Шаг 1: «где здесь пароль?» Только в dto, в базу он не попадает. Шаг 2: user может быть null, тогда compare не зовём. Шаг 3: почему один текст, разберём в теме 5. В контроллере у входа @HttpCode(200): POST по умолчанию отвечает 201, а вход ничего не создаёт. bcryptjs написан на чистом JS и ставится без компиляции. Токен после входа в уроке 12.' },
      { self: 'Попробуйте сами: допишите регистрацию и вход.', type: 'try', tag: 'пропуски', section: 'bcrypt', title: 'Допишите <em>вход</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// регистрация: в базу хэш\n// вход: сравнить с хэшем\n// не совпало: 401']], file: 'users.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '// регистрация\nconst passwordHash = await bcrypt.___(dto.password, 10);\n// вход\nconst ok = user !== null &&\n  (await bcrypt.___(dto.password, user.passwordHash));\nif (!user || !ok)\n  throw new ___Exception("Неверный email или пароль");',
        answer: '// регистрация\nconst passwordHash = await bcrypt.hash(dto.password, 10);\n// вход\nconst ok = user !== null &&\n  (await bcrypt.compare(dto.password, user.passwordHash));\nif (!user || !ok)\n  throw new UnauthorizedException("Неверный email или пароль");',
        lines: [['hash', 'сделать хэш с солью.'], ['compare', 'сравнить пароль с хэшем.'], ['UnauthorizedException', '401: не узнали.']],
        notes: 'Доп. вопрос: «а если убрать await у hash?» В базу уйдёт «[object Promise]», и войти не сможет никто.' },
      { self: 'Проверьте себя до объяснения: регистрация вернула созданного пользователя целиком. Что не так?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Без хэша', title: 'Ответ <em>целиком</em>', file: 'users.service.ts', lead: 'return user.', minutes: 2,
        code: 'const user = await this.prisma.user.create({\n  data: { email, name, passwordHash },\n});\nreturn user;', question: 'Что не так с ответом?',
        choices: ['В ответе passwordHash', 'Всё верно', 'Нет id', 'Нужен 204'], correct: 0,
        explain: 'Хэш тоже нельзя отдавать: по нему пароль подбирают у себя, без лимитов. Отдаём только безопасные поля через select.',
        notes: 'Голосование до объяснения.' },
      { self: '`select` вы знаете с урока NestJS #9: он отдаёт только перечисленные поля. Список полей, которые можно показывать, пишут один раз и называют `PUBLIC`. В нём всё, кроме `passwordHash`.\n\n`select: PUBLIC` ставят в каждый запрос, результат которого уходит в ответ: создание, поиск, обновление.\n\nПароль и хэш не пишут и в журнал сервера: `console.log` с dto покажет пароль открытым текстом.',
        id: 'select', focus: [[2, 4], [6, 7], [10, 11]], type: 'theory', tag: 'тема 3 из 5', section: 'Без хэша', title: 'Хэш <em>не наружу</em>',
        lead: 'Ни в ответе, ни в журнале.', minutes: 3, file: 'users.service.ts',
        code: '// что можно показывать: всё, кроме passwordHash\nexport const PUBLIC = {\n  id: true, email: true, name: true, createdAt: true,\n};\n\nthis.prisma.user.create({ data, select: PUBLIC });\nthis.prisma.user.findUnique({ where: { id }, select: PUBLIC });\n\n// ✗ так нельзя\nconsole.log("Регистрация", dto);   // пароль в журнале!\nreturn user;                       // хэш в ответе',
        items: [['PUBLIC', 'Поля «можно показывать», один список.', 'select — выбор полей'], ['В каждом ответе', 'create, findUnique, update.', 'response — ответ'], ['Журнал', 'console.log(dto) выдаст пароль.', 'logging — журнал']],
        notes: 'В коде практики после списка стоит satisfies Prisma.UserSelect: TypeScript проверит, что такие поля есть в модели. Спросите: «кто читает журнал сервера?» Все, у кого есть доступ к хостингу, и он хранится месяцами.' },
      { self: 'Проверьте себя: где здесь утечка?', type: 'quiz', vote: true, tag: 'проверка', section: 'Без хэша', title: 'Где <em>утечка</em>?', file: 'auth.controller.ts',
        lead: 'Контроллер регистрации.', minutes: 2,
        code: '@Post("register")\nasync register(@Body() dto: RegisterDto) {\n  console.log("Регистрация", dto);\n  return this.users.create(dto);    // select: PUBLIC\n}',
        question: 'Где утечка?', choices: ['console.log пишет пароль в журнал', 'Нет await у create', '@Body не нужен', 'Нигде'], correct: 0,
        explain: 'В dto пароль открытым текстом, и он попадёт в журнал сервера. Пароли и хэши в журнал не пишут.', notes: 'Голосование.' },
      { optional: true, self: 'Повторение тем 1–3 на одном экране. Пройдите по шагам путь пароля: регистрация, второй человек с тем же паролем, вход с верным и неверным паролем, утечка базы с паролями и с хэшами, ответ API без хэша.', type: 'hash', tag: 'путь пароля', section: 'Без хэша', title: 'Путь <em>пароля</em>', lead: 'Нажимайте «Следующий шаг»: регистрация, вход, утечка.', minutes: 2, steps: P.length, notes: 'Повторение, если осталось время. Главное: compare не расшифровывает, а считает ещё раз. Хэш тоже не отдаём.' },
      { self: 'Проверьте себя до объяснения: email уникальный. Пропустит ли база « Aiperi@Mail.kg » и «aiperi@mail.kg»?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Email', title: 'Один <em>человек</em>?', file: 'schema.prisma', lead: 'Пробелы и большие буквы.', minutes: 1,
        code: 'model User {\n  email String @unique\n}\n// регистрация: " Aiperi@Mail.kg "\n// регистрация: "aiperi@mail.kg"',
        question: 'Пропустит ли база обоих?',
        choices: ['Да: для базы это разные строки', 'Нет: база сравнит без регистра', 'Ошибка 400', 'Второй заменит первого'], correct: 0,
        explain: 'Для базы это разные строки, и человек зарегистрируется дважды, а войти не сможет. Email приводят к одному виду до проверок.',
        notes: 'Быстрое голосование, минута.' },
      { self: 'Новое: декоратор `@Transform` из библиотеки class-transformer. Он меняет значение поля до проверок class-validator. Здесь он убирает пробелы по краям (`trim`) и делает все буквы маленькими (`toLowerCase`). Проверка `typeof` нужна, если вместо строки пришло число: у числа нет `trim`.\n\n`normalize` это функция, которая возвращает такой декоратор. Её пишут один раз и ставят в оба DTO: при регистрации и при входе. Без неё при входе « Aiperi@Mail.kg » не найдётся.\n\nСтрока `password` задаёт правило пароля: от 8 знаков, хотя бы одна буква и одна цифра. Зачем оно, разберём в теме 5.\n\nВторой аккаунт с тем же email ловит `@unique` в базе: ошибка P2002, ответ 409 «Email уже занят».',
        id: 'email', focus: [[2, 3], [6, 6], [12, 12]], type: 'theory', tag: 'тема 4 из 5', section: 'Email', title: 'Email <em>в одном виде</em>',
        lead: '« Aiperi@Mail.kg » и «aiperi@mail.kg» это один человек.', minutes: 3, file: 'dto.ts',
        code: 'import { Transform } from "class-transformer";\nconst normalize = () => Transform(({ value }) =>\n  typeof value === "string" ? value.trim().toLowerCase() : value);\n\nexport class RegisterDto {\n  @normalize() @IsEmail() email: string;\n  @IsString() name: string;\n  @MinLength(8) @Matches(/(?=.*\\p{L})(?=.*\\d)/u) password: string;\n}\n\nexport class LoginDto {\n  @normalize() @IsEmail() email: string;\n  @IsString() password: string;\n}',
        items: [['Transform', 'Меняет значение до проверок.', 'normalization — нормализация'], ['Регистрация', 'В базу email уходит в одном виде.', 'unique — уникальность'], ['Вход', 'Тот же normalize, иначе не найдём.', 'consistency — одинаково']],
        notes: 'Transform срабатывает, потому что в app.module.ts у ValidationPipe стоит transform: true. Строку password прочитайте вслух: от 8 знаков, (?=.*\\p{L}) значит «где-то есть буква», (?=.*\\d) «где-то есть цифра». Это готовый рецепт, его копируют; к нему вернёмся в теме 5.' },
      { self: 'Попробуйте сами: приведите email к одному виду.', type: 'try', tag: 'пропуски', section: 'Email', title: 'Один <em>вид</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// " Aiperi@Mail.kg "\n//   → "aiperi@mail.kg"\n// без пробелов, маленькие буквы']], file: 'dto.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const normalize = () => Transform(({ value }) =>\n  typeof value === "string"\n    ? value.___().___() : value);',
        answer: 'const normalize = () => Transform(({ value }) =>\n  typeof value === "string"\n    ? value.trim().toLowerCase() : value);',
        lines: [['trim()', 'убрать пробелы по краям.'], ['toLowerCase()', 'все буквы маленькие.']],
        notes: 'Доп. вопрос: «зачем проверка typeof?» Если пришло число или null, у него нет trim, и сервер упадёт.' },
      { self: 'Проверьте себя до объяснения: чем опасен этот код входа?', type: 'quiz', vote: true, tag: 'как думаете', section: 'Защита',
        title: 'Что <em>не так</em>?', file: 'users.service.ts', lead: 'Код входа.', minutes: 2,
        code: 'const user = await this.prisma.user\n  .findUnique({ where: { email } });\nif (!user) throw new NotFoundException("Такого email нет");\nif (!(await bcrypt.compare(password, user.passwordHash)))\n  throw new UnauthorizedException("Неверный пароль");',
        question: 'Чем опасен этот код?', choices: ['Разные ошибки выдают, какие email есть', 'compare не работает с хэшем', 'Нужен findMany', 'Ничем'],
        correct: 0, explain: 'Злоумышленник проверит список email: 404 значит нет, 401 значит есть. Нужна одна ошибка: «Неверный email или пароль».',
        notes: 'Голосование до объяснения.' },
      { self: 'Медленный хэш не спасает простые пароли: 12345678 стоит в начале любого списка для подбора. Поэтому в RegisterDto из темы 4 правило: от 8 знаков, буква и цифра.\n\nЭто вход из домашнего задания. Нет такого email и не тот пароль дают одну ошибку 401 с одним текстом: по ответам не узнать, какие email есть.\n\nЕсли аккаунт заблокирован (`lockedUntil` ещё в будущем), пароль даже не проверяем: сразу 429.\n\nКаждый неверный пароль добавляет 1 к счётчику `failedLogins`. На пятой ошибке `lockedUntil` ставят на 15 минут вперёд, и ответ уже 429. Верный пароль обнуляет счётчик. Ещё на /auth/login ставят лимит запросов `@Throttle` из урока NestJS #6.',
        id: 'brute', focus: [[2, 5], [6, 7], [8, 12]], type: 'theory', tag: 'тема 5 из 5', section: 'Защита', title: 'Защита <em>от подбора</em>',
        lead: 'Простые пароли найдут и медленным хэшем.', minutes: 3, file: 'users.service.ts',
        code: 'async login(dto: LoginDto) {\n  const user = await this.prisma.user.findUnique({\n    where: { email: dto.email } });\n  if (!user)\n    throw new UnauthorizedException("Неверный email или пароль");\n  if (user.lockedUntil && user.lockedUntil > new Date())\n    throw new HttpException("Подождите 15 минут", 429);\n  if (!(await bcrypt.compare(dto.password, user.passwordHash))) {\n    const locked = await this.addFail(user);   // +1; пятая: блок\n    if (locked) throw new HttpException("Подождите 15 минут", 429);\n    throw new UnauthorizedException("Неверный email или пароль");\n  }\n  return this.resetFails(user.id);   // верный: счётчик с нуля\n}',
        items: [['Одна ошибка', 'Не подсказываем, какие email есть.', 'user enumeration — перебор email'], ['Блокировка', 'Пока блок, даже верный пароль: 429.', 'lockout — блокировка'], ['Счётчик', '5 ошибок: 15 минут ждать.', 'brute force — перебор']],
        notes: 'addFail и resetFails это два коротких update в той же модели (поля failedLogins и lockedUntil добавляет вторая миграция ДЗ). addFail возвращает true, когда ошибок стало 5: тогда ставит lockedUntil и обнуляет счётчик. Так и в проверке ДЗ: 401, 401, 401, 401, 429. Спросите на шаге 2: «почему блок проверяем до compare?» Иначе подбор продолжится: на верном варианте придёт 200. Права и роли в уроке 13.' },
      { self: 'Проверьте себя: пять неверных паролей подряд, а шестой верный, но во время блокировки. Что ответить?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Защита', title: 'Верный <em>во время блока</em>', file: 'вход', lead: 'Шестая попытка.', minutes: 2,
        code: '// aiperi: 5 неверных паролей за минуту\n// lockedUntil = сейчас + 15 минут\n// 6-я попытка: пароль верный', question: 'Что ответить?',
        choices: ['429: подождите', '200: пароль же верный', '401', '403'], correct: 0,
        explain: 'Во время блокировки пароль не проверяем вовсе: иначе подбор продолжится. Ответ 429.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры в регистрации и входе.', minutes: 3,
        notes: 'Каждая ошибка это настоящая уязвимость из учебных и не только проектов.' },
      { type: 'type', project: 'Стена граффити', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Стена граффити»</em>', lead: 'Друзья пишут на стене, а исправить надпись может только её автор: сервер узнаёт его по хэшу.', minutes: 14, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать, дать стене своё имя и писать на ней красками на http://localhost:3000.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После третьего шага спросите: «почему Айдане ответили 401, хотя слово верное?» Ник пришёл как « Aidana », такого в базе нет; это исправит четвёртый шаг. После пятого: «почему шутнику 429, если слово он угадал?» Слово даже не проверяли. Откройте таблицу Tag в Prisma Studio: там только хэш.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз). Дальше шаг 1 из src/TASK.ts: модель и первая миграция. До неё сервер не запустится: базы ещё нет. После каждого шага запускайте npm run check:api. Сам сервер включает npm start.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>читательский билет</em>',
        lead: 'Вход по номеру и PIN: bcrypt, select без хэша, один вид номера, одна ошибка, смена PIN.', minutes: 21, notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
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
      { title: 'Хэш в ответе', problem: 'Регистрация возвращает passwordHash.', ask: 'Какие поля можно отдавать наружу?', bad: 'return this.prisma.user.create({ data });\n// { id, email, passwordHash: "$2a$10$…" }', good: 'return this.prisma.user.create({\n  data, select: PUBLIC });', why: 'По хэшу можно подбирать пароль у себя на компьютере. Наружу отдаём только безопасные поля.' },
      { title: 'Сравнили строки', problem: 'Хотели проверить пароль при входе, а проверка всегда false.', ask: 'Можно ли сравнивать хэш с паролем как строки?', bad: 'if (user.passwordHash === dto.password)\n// всегда false', good: 'await bcrypt.compare(dto.password, user.passwordHash)', why: 'Хэш и пароль это разные строки. Сравнивает только bcrypt.compare.' },
      { title: 'Хэш без await', problem: 'Хотели сохранить хэш, а в базе «[object Promise]».', ask: 'Чего не хватает перед bcrypt.hash?', bad: 'const passwordHash = bcrypt.hash(p, 10);\n// в базу ушёл "[object Promise]"', good: 'const passwordHash = await bcrypt.hash(p, 10);', why: 'hash асинхронный. Без await в базе окажется не хэш.' },
      { title: 'Два аккаунта на одного', problem: 'Один человек зарегистрировался дважды: « Aiperi@Mail.kg » и «aiperi@mail.kg».', ask: 'Что сделать с email до сохранения?', bad: '// « Aiperi@Mail.kg » и «aiperi@mail.kg»\n// @unique не сработал', good: '@Transform(({ value }) =>\n  value.trim().toLowerCase())', why: 'Для базы это разные строки. Нормализуйте email до сохранения.' },
      { title: 'Пароль в логах', problem: 'В логах сервера видны пароли пользователей.', ask: 'Что нельзя писать в логи?', bad: 'console.log("Регистрация:", dto);\n// { email, name, password: "secret123" }', good: 'console.log("Регистрация:", dto.email);', why: 'Логи читают многие и хранят долго. Пароли туда не пишут.' },
    ],

    practice: {
      joint: {
        title: 'Читательский билет', files: 'src/TASK.ts',
        tasks: [
          ['Модель', 'pinHash', '@unique'],
          ['Хэш', 'bcrypt.hash', 'НОВОЕ'],
          ['Наружу', 'select: PUBLIC', 'без хэша'],
          ['Билет', 'Transform', 'один вид'],
          ['Соль', 'одинаковые PIN', 'разные хэши'],
          ['Вход', 'bcrypt.compare', 'одна ошибка'],
          ['Смена', 'старый PIN', '204'],
          ['Итог', 'check:api', '15 строк'],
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
      ['Хэш', 'hash', ['Обратно в пароль нельзя.', 'Соль: одинаковые пароли → разные хэши.', 'bcrypt медленный нарочно.']],
      ['bcrypt', 'bcryptjs', ['`await bcrypt.hash(password, 10)`.', '`await bcrypt.compare(password, hash)`.', 'Поле называется `passwordHash`.']],
      ['Наружу', 'select', ['`select: PUBLIC` во всех ответах.', 'Ни пароля, ни хэша.', 'Не логировать dto с паролем.']],
      ['Email', 'email', ['`@Transform` → trim + lowerCase.', '`@unique` → P2002 → 409.', 'И в регистрации, и во входе.']],
      ['Вход', 'login', ['Одна ошибка: «Неверный email или пароль».', '`@HttpCode(200)`: вход ничего не создаёт.', 'Смена пароля только со старым паролем.']],
      ['Подбор', 'brute force', ['Правило: буквы и цифры, от 8.', 'Блокировка после 5 ошибок → 429.', 'Лимит запросов на вход.']],
    ],
    exceptions: [
      'Пароль «как есть» в базе: одна утечка, и взломаны все аккаунты.',
      'Хэш тоже не отдаём: select без passwordHash.',
      'bcrypt.hash и compare асинхронные: без await в базе «[object Promise]».',
      'Хэш и пароль не сравнивают через ===, только bcrypt.compare.',
      'md5 и sha256 для паролей не годятся: они слишком быстрые.',
      'Email без нормализации: два аккаунта у одного человека.',
      'Разные ошибки входа выдают, какие email есть.',
      'POST входа отвечает 200 через @HttpCode(200): он ничего не создаёт.',
      'Во время блокировки даже на верный пароль ответ 429.',
      'Пароли и dto целиком в console.log не пишем.',
    ],
  };
})();
