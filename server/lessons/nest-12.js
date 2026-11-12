/* NestJS #12. JWT-аутентификация */
(() => {
  const CODE = 'async canActivate(ctx) {\n  if (isPublic(ctx)) return true;      // @Public\n  const req = ctx.switchToHttp().getRequest();\n  const [type, token] =\n    (req.headers.authorization ?? "").split(" ");\n  if (type !== "Bearer" || !token)\n    throw new UnauthorizedException("Нужен токен");\n  try {\n    req.user = await this.jwt.verifyAsync(token);\n  } catch (e) {\n    throw new UnauthorizedException(\n      e instanceof TokenExpiredError\n        ? "Токен истёк" : "Токен недействителен");\n  }\n  return true;                         // пускаем\n}';
  // три части настоящего токена (секрет — "s")
  const HD = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9', PL = 'eyJzdWIiOjEsImVtYWlsIjoiYWlwZXJp…', PF = 'eyJzdWIiOjIsImVtYWlsIjoiYWlwZXJp…', SG = '7LBdeQS79Jy9qFxy-H_lueZE6XP7…';
  const DATA = '{ sub: 1, email: "aiperi@mail.kg",\n  iat: 10:00, exp: 10:15 }';
  // tok — [header, payload, signature, что подсвечено красным]; flow — [где, что, класс]
  const P = [
    { line: [2], req: 'POST /auth/login', tok: [HD, PL, SG, ''], data: DATA, flow: [['@Public', 'охранник пропускает', 'ok'], ['AuthService.login', 'bcrypt.compare ✓ (урок 11)', 'work'], ['jwt.signAsync', 'данные + подпись секретом', 'ok']], res: '200 · { accessToken: "eyJhbGci…" }', say: 'Пароль проверяем ОДИН раз — при входе. В ответ сервер выдаёт токен: данные о пользователе, подписанные секретом сервера.', term: 'JWT' },
    { line: [5, 6, 7], req: 'GET /notes', tok: null, data: 'заголовка Authorization нет', flow: [['JwtGuard', 'ищем Authorization', 'work'], ['заголовок', 'пусто', 'bad'], ['контроллер', 'не вызывается', 'bad']], res: '401 · Нужен токен', err: true, say: 'Охранник глобальный — стоит перед каждым маршрутом. Нет токена — дальше не пускаем.', term: 'guard' },
    { line: [4, 5, 9, 15], req: 'GET /notes\nAuthorization: Bearer eyJhbGci…', tok: [HD, PL, SG, ''], data: 'req.user = ' + DATA, flow: [['JwtGuard', 'Bearer + токен', 'work'], ['verifyAsync', 'подпись верна ✓, срок не вышел ✓', 'ok'], ['контроллер', '@CurrentUser() → { sub: 1 }', 'ok']], res: '200 · заметки Айпери', say: 'Клиент прикладывает токен к каждому запросу. Сервер проверяет подпись — в базу за паролем не ходит. Кто пришёл — берём из req.user.', term: 'Bearer' },
    { line: [9, 11, 13], req: 'GET /notes\nAuthorization: Bearer eyJ…(sub: 2)', tok: [HD, PF, SG, 'p'], data: '{ sub: 2, … }  ← поменяли руками', flow: [['JwtGuard', 'Bearer + токен', 'work'], ['verifyAsync', 'подпись не сходится ✗', 'bad'], ['контроллер', 'не вызывается', 'bad']], res: '401 · Токен недействителен', err: true, say: 'Данные в токене может прочитать и поменять кто угодно. Но подпись считалась от СТАРЫХ данных и секрета. Без секрета новую подпись не сделать.', term: 'signature' },
    { line: [9, 12, 13], req: 'GET /notes  (в 10:16)', tok: [HD, PL, SG, ''], data: '{ …, exp: 10:15 }  ← уже прошло', flow: [['JwtGuard', 'Bearer + токен', 'work'], ['verifyAsync', 'подпись ✓, срок вышел ✗', 'bad'], ['контроллер', 'не вызывается', 'bad']], res: '401 · Токен истёк', err: true, say: 'В токене записано, до какого времени он действует. Украли токен — у вора максимум 15 минут.', term: 'exp' },
    { line: [2], req: 'POST /auth/refresh\n{ refreshToken: "kQ9…" }', tok: null, data: 'в базе: sha256("kQ9…") — найден ✓\nстарую строку удалили', flow: [['@Public', 'охранник пропускает', 'ok'], ['refresh', 'ищем хэш в базе', 'work'], ['новая пара', 'access 15 мин + refresh 7 дней', 'ok']], res: '200 · новый accessToken и новый refreshToken', say: 'Чтобы не вводить пароль каждые 15 минут, есть второй — долгий — токен. Его храним в базе (хэш) и можно отозвать: выход, смена пароля.', term: 'refresh token' },
    { line: [], req: 'jwt.io — вставили токен', tok: [HD, PL, SG, ''], data: DATA + '\n// пароля нет — и не должно быть', flow: [['header', 'алгоритм HS256', 'ok'], ['payload', 'читает любой — это base64', 'work'], ['signature', 'проверить можно только с секретом', 'ok']], res: 'токен не шифрует, а подписывает', say: 'Средняя часть — просто base64. Её видят все, у кого есть токен. Внутрь кладём только id и email — никаких паролей и секретов.', term: 'payload' },
  ];

  window.LESSON = {
    track: 'nest', n: 12, title: 'JWT-аутентификация',
    methods: ['JwtModule.register', 'jwt.signAsync', 'jwt.verifyAsync', 'APP_GUARD', 'SetMetadata', 'Reflector', 'createParamDecorator', 'TokenExpiredError', 'randomBytes', 'createHash'],
    materials: {
      joint: { title: 'Вместе: токен вместо пароля', files: ['src/TASK.ts', 'src/auth/auth.module.ts', 'src/notes/notes.module.ts', 'src/app.module.ts', '.env', 'package.json'] },
      solo: { title: 'Самостоятельно: личный дневник', files: ['src/TASK.ts', 'src/auth/auth.module.ts', 'src/app.module.ts', 'prisma/schema.prisma', 'package.json'] },
      homework: { title: 'Домашнее задание: вход и профиль', files: ['src/TASK.ts', 'src/auth/auth.module.ts', 'src/auth/dto.ts', 'prisma/schema.prisma', 'package.json'] },
    },
    platform: {
      homework: `«Вход и профиль»

Вход выдаёт два токена: короткий accessToken (JWT, 15 минут) и долгий refreshToken (случайная строка на 7 дней, в базе — только её хэш sha256). Обновление пары с ротацией (старым refresh второй раз не войти), выход, истёкшая сессия — 401, профиль GET и PATCH /me, смена пароля закрывает все входы на других устройствах.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Модель RefreshToken и миграция: npm run db:migrate -- --name init (шаг 1).
4. Проверка: npm run check:api (пересоздаёт базу) — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (4 шага):
• два токена, refresh с ротацией;
• выход и срок сессии;
• профиль GET и PATCH /me;
• смена пароля закрывает все сессии.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Вход —<br><span>это токен</span>',
      sub: 'Пароль проверяем один раз, дальше клиент ходит с JWT. Глобальный охранник, @Public для открытых маршрутов, @CurrentUser для «кто пришёл» — и данные только владельца.',
      pills: ['JWT', 'Bearer', 'JwtGuard', '@Public', '@CurrentUser', 'refresh-токен'],
      console: [['без токена', '401', 'error'], ['с токеном', '200', 'boolean'], ['подделали sub', '401', 'error'], ['через 15 минут', 'Токен истёк', 'error']],
      input: 'Authorization: Bearer …',
      caption: 'nestjs',
    },
    end: {
      h1: 'Пароль — один раз,<br><em>дальше токен.</em>',
      p: 'Вход выдаёт подписанный токен. Глобальный охранник проверяет его перед каждым маршрутом, кроме @Public. Владельца берём только из токена. Короткий access + долгий refresh в базе — удобно и можно отозвать.',
      tags: ['jwt.signAsync', 'verifyAsync', 'APP_GUARD', '@Public()', '@CurrentUser()', 'refresh в базе'],
      next: 'Роли и права доступа: админ, автор и обычный пользователь.',
    },

    views: {
      // Путь токена: выдача, проверка охранником, подделка, срок, refresh
      jwt(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[i];
        const flow = t.flow.map(([a, b, c]) => '<div class="hs-step ' + c + '"><span>' + h.esc(a) + '</span><b>' + h.esc(b) + '</b></div>').join('<i class="hs-arrow">↓</i>');
        const tok = t.tok
          ? '<div class="jt-token"><span class="h">' + h.esc(t.tok[0]) + '</span>.<span class="p' + (t.tok[3] === 'p' ? ' bad' : '') + '">' + h.esc(t.tok[1]) + '</span>.<span class="s">' + h.esc(t.tok[2]) + '</span></div>'
          : '<div class="jt-token none">access-токена в запросе нет</div>';
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>jwt.guard.ts</span><span>ШАГ ' + (i + 1) + ' / ' + P.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'jwt.guard.ts' }) + h.stepButtons(i, P.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="jt-req"><span class="caps">запрос</span><b>' + h.esc(t.req) + '</b></div>' + tok
          + '<div class="hs-grid"><div class="hs-flow">' + flow + '</div><div class="jt-data"><span class="caps">данные</span><pre>' + h.esc(t.data) + '</pre></div></div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">итог</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['GET /notes без токена', '401', 'error'], ['GET /health без токена', '200 (@Public)', 'boolean'], ['поменяли sub в токене', '401', 'error'], ['токен через 16 минут', 'Токен истёк', 'error'],
          ['пароль в payload', 'виден всем', 'error'], ['чужая заметка', '403 или 404', 'error'], ['refresh второй раз', '401', 'error'], ['смена пароля', 'все refresh удалены', 'boolean']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #12. Вход с токеном. Главная мысль: пароль проверяем один раз, дальше — подписанный токен. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Кто <em>пришёл</em>?', lead: 'Заметки с прошлого урока.', minutes: 2,
        code: '@Get("notes")\nmine(@Headers("x-user-id") userId: string) {\n  return this.notes.mine(Number(userId));\n}\n\n// curl -H "x-user-id: 2" /notes', question: 'Что не так?', choices: ['Любой впишет чужой id и прочитает чужие заметки', 'Заголовки нельзя читать в Nest', 'Number не работает со строкой', 'Всё в порядке'], correct: 0,
        explain: 'Заголовок пишет клиент — подделать его может кто угодно. Сервер должен сам убедиться, кто пришёл. Для этого и нужен токен.', notes: 'Покажите curl с чужим id — группа сама увидит дыру.' },
      { type: 'theory', tag: 'jwt', section: 'Токен', title: 'Токен — <em>пропуск</em>', lead: 'Пароль проверили один раз — выдали пропуск на 15 минут.', minutes: 5,
        code: 'eyJhbGciOiJIUzI1NiJ9   // header: алгоритм\n.eyJzdWIiOjEsImVtYW…   // payload: данные\n.7LBdeQS79Jy9qFxy-H…   // signature: подпись\n\n// payload — просто base64:\n{ "sub": 1, "email": "aiperi@mail.kg",\n  "iat": 1793297190,    // выдан\n  "exp": 1793298090 }   // истекает\n\n// подпись = HMAC(header.payload, СЕКРЕТ)',
        items: [['Три части', 'Через точку: заголовок, данные, подпись.', 'JWT'], ['Читают все', 'Данные не шифруются — секреты не кладём.', 'base64url'], ['Подделать нельзя', 'Без секрета сервера подпись не сделать.', 'signature']],
        notes: 'Откройте jwt.io и вставьте токен с практики — данные видны всем. Это не ошибка, так задумано.' },
      { type: 'jwt', tag: 'путь токена', section: 'Токен', title: 'Путь <em>токена</em>', lead: 'Нажимайте «Следующий шаг»: вход, запрос, подделка, срок, refresh.', minutes: 7, steps: P.length, notes: 'Главное: сервер не ходит в базу за паролем на каждый запрос — только проверяет подпись.' },
      { type: 'theory', tag: 'выдать', section: 'Nest', title: 'Выдать <em>токен</em>', lead: 'JwtModule + signAsync.', minutes: 4,
        code: '// auth.module.ts\nJwtModule.register({\n  global: true,\n  secret: process.env.JWT_SECRET,\n  signOptions: { expiresIn: "15m" },\n})\n\n// AuthService.login — после bcrypt.compare\nreturn {\n  accessToken: await this.jwt.signAsync(\n    { sub: user.id, email: user.email }),\n};',
        items: [['sub', 'Стандартное имя для id пользователя.', 'subject'], ['Секрет', 'Только в .env — не в коде и не в git.', 'JWT_SECRET'], ['Срок', 'Короткий: украдут — недолго попользуются.', 'expiresIn']],
        notes: 'npm i @nestjs/jwt. Node 20+: process.loadEnvFile(".env") — уже в main.ts.' },
      { type: 'theory', tag: 'охрана', section: 'Nest', title: 'Охранник <em>для всех</em>', lead: 'Закрыто всё, открываем явно.', minutes: 5,
        code: '// всем маршрутам — JwtGuard\nproviders: [{ provide: APP_GUARD, useClass: JwtGuard }]\n\n// исключения — помечаем\nexport const Public = () => SetMetadata(IS_PUBLIC, true);\n@Public() @Post("auth/login") login() {}\n\n// кто пришёл — из проверенного токена\nexport const CurrentUser = createParamDecorator(\n  (_, ctx) => ctx.switchToHttp().getRequest().user);\n\n@Get("auth/me") me(@CurrentUser() user) {}',
        items: [['APP_GUARD', 'Новый маршрут закрыт сам — забыть нельзя.', 'secure by default'], ['@Public', 'Метка через Reflector (урок 5).', 'metadata'], ['@CurrentUser', 'Короче, чем @Req() и req.user.', 'param decorator']],
        notes: 'Спросите: что безопаснее — открыто всё и закрываем, или закрыто всё и открываем?' },
      { type: 'theory', tag: 'владелец', section: 'Nest', title: 'Только <em>свои</em>', lead: 'Владелец — только из токена.', minutes: 4,
        code: '// ✗ клиент выбирает, чьё смотреть\n@Get(":userId/notes") list(@Param("userId") id) {}\n\n// ✓ id из проверенного токена\n@Get() list(@CurrentUser() user: TokenUser) {\n  return this.prisma.note.findMany({\n    where: { userId: user.sub } });\n}\n\n// чужая запись: 403 «Чужая» или 404 «Нет»\nfindFirst({ where: { id, userId: user.sub } })',
        items: [['Не из тела', 'userId в body, в адресе и в заголовках — подделка.', 'IDOR'], ['403', 'Знаем, что есть, но нельзя.', 'Forbidden'], ['404', 'Даже не выдаём, что запись есть.', 'Not Found']],
        notes: 'IDOR — самая частая дыра в API. На собеседованиях спрашивают.' },
      { type: 'theory', tag: 'refresh', section: 'Сессии', title: 'Два <em>токена</em>', lead: 'Короткий для запросов, долгий — чтобы обновить.', minutes: 4,
        code: '// вход → пара\n{ accessToken: "eyJ…",   // JWT, 15 минут\n  refreshToken: "kQ9…" }  // случайный, 7 дней\n\n// в базе — только хэш refresh\nmodel RefreshToken {\n  tokenHash String @unique  // sha256\n  expiresAt DateTime\n}\n\n// POST /auth/refresh: нашли → УДАЛИЛИ → новая пара',
        items: [['Ротация', 'Старый refresh второй раз не работает.', 'rotation'], ['Отзыв', 'Выход и смена пароля удаляют строки.', 'revoke'], ['sha256', 'Для случайного токена быстрый хэш — норм.', 'hash']],
        notes: 'access нельзя отозвать до конца срока — поэтому он короткий. refresh отзываем удалением строки.' },
      { type: 'quiz', tag: 'проверка', section: 'Сессии', title: 'Что <em>не так</em>?', lead: 'Создание заметки.', minutes: 2,
        code: '@Post("notes")\ncreate(@Body() dto: { text: string; userId: number }) {\n  return this.prisma.note.create({ data: dto });\n}', question: 'Чем опасен этот код?', choices: ['Клиент сам пишет userId — создаст заметку от чужого имени', 'Нельзя передавать число в body', 'Нужен findMany', 'Ничем — охранник же стоит'], correct: 0,
        explain: 'Охранник проверил токен, но владельца берут из тела. Правильно: userId = user.sub из @CurrentUser().', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: подпись, @Public, срок, ротация.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры во входе с токеном.', minutes: 4, notes: 'Каждая встречается в учебных и реальных проектах.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>токен вместо пароля</em>', lead: 'JwtModule, токен при входе, глобальный охранник, @Public, @CurrentUser, заметки владельца.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>личный дневник</em>', lead: 'Записи с владельцем, чужие — 404, счётчик в профиле.', minutes: 15, notes: 'Подглядывать в совместную практику можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: вход и профиль.' },
    ],

    bugs: [
      { title: 'Пароль в токене', problem: 'В токен положили пароль пользователя.', ask: 'Кто может прочитать данные токена?', bad: 'this.jwt.signAsync({\n  sub: user.id, password: dto.password });', good: 'this.jwt.signAsync({\n  sub: user.id, email: user.email });', why: 'Данные токена читает любой — это base64, не шифр.' },
      { title: 'Секрет в коде', problem: 'Секрет JWT «123» записан в коде и лежит в git.', ask: 'Где хранить секрет?', bad: 'JwtModule.register({ secret: "123" })\n// и в git', good: 'JwtModule.register({\n  secret: process.env.JWT_SECRET })', why: 'Знаешь секрет — выпускаешь токены за любого. Только в .env.' },
      { title: 'Вход закрыт', problem: 'Включили JwtGuard для всех — и войти больше невозможно: 401 «Нужен токен».', ask: 'Каким должен быть маршрут входа?', bad: '// APP_GUARD есть, а @Public забыли\n@Post("auth/login") login() {}\n// 401 «Нужен токен»', good: '@Public() @Post("auth/login") login() {}', why: 'Токен выдают при входе — сам вход должен быть открыт.' },
      { title: 'decode вместо verify', problem: 'Поддельный токен проходит проверку.', ask: 'Чем decode отличается от verify?', bad: 'req.user = this.jwt.decode(token);', good: 'req.user = await this.jwt.verifyAsync(token);', why: 'decode только читает — подделку не заметит. verify проверяет подпись и срок.' },
      { title: 'Владелец из тела', problem: 'Хотели создать заметку для текущего пользователя, а владелец берётся из тела запроса.', ask: 'Откуда брать владельца?', bad: 'create(@Body() dto) {\n  return prisma.note.create({ data: dto });\n} // dto.userId', good: 'create(@CurrentUser() user, @Body() dto) {\n  data: { ...dto, userId: user.sub }', why: 'Тело пишет клиент. Владелец — только из проверенного токена.' },
      { title: 'Вечный токен', problem: 'Украденный токен работает бесконечно.', ask: 'Чего не хватает при выпуске токена?', bad: 'signOptions: {}   // без expiresIn', good: 'signOptions: { expiresIn: "15m" }', why: 'Украденный токен без срока работает всегда. access — короткий.' },
    ],

    practice: {
      joint: {
        title: 'Токен вместо пароля', files: 'src/TASK.ts',
        tasks: [
          ['Модуль', 'JwtModule', 'НОВОЕ'],
          ['Вход', 'signAsync', 'accessToken'],
          ['jwt.io', 'payload', 'виден всем'],
          ['Охрана', 'APP_GUARD', '401'],
          ['Открыто', '@Public', 'health, вход'],
          ['Кто я', '@CurrentUser', '/auth/me'],
          ['Владелец', 'user.sub', '403'],
          ['Итог', 'check:api', '16 строк'],
        ],
      },
      solo: {
        title: 'Личный дневник', files: 'src/TASK.ts',
        tasks: [
          ['Модель', 'Entry', 'userId'],
          ['Миграция', 'init', 'db:migrate'],
          ['Создать', 'user.sub', '201'],
          ['Настроение', '@Min @Max', '400'],
          ['Только свои', 'findFirst', '404'],
          ['Счётчик', '_count', 'профиль'],
          ['Итог', 'check:api', '12 строк'],
        ],
      },
    },

    glossary: [
      ['Аутентификация', 'authentication', '«аутентификейшн»', 'кто вы?'],
      ['Токен', 'token', '«токен»', 'пропуск после входа'],
      ['JWT', 'JSON Web Token', '«джей-дабл-ю-ти»', 'header.payload.signature'],
      ['Полезная нагрузка', 'payload', '«пэйлоуд»', '{ sub, email, exp }'],
      ['Подпись', 'signature', '«сигнэче»', 'HMAC с секретом'],
      ['Секрет', 'secret', '«сикрет»', 'JWT_SECRET в .env'],
      ['Носитель', 'Bearer', '«бэарер»', 'Authorization: Bearer …'],
      ['Охранник', 'guard', '«гард»', 'JwtGuard'],
      ['Срок действия', 'expiration', '«экспирейшн»', 'exp, expiresIn'],
      ['Токен доступа', 'access token', '«аксес»', '15 минут'],
      ['Токен обновления', 'refresh token', '«рефреш»', '7 дней, в базе'],
      ['Ротация', 'rotation', '«ротейшн»', 'старый refresh — в мусор'],
      ['Отзыв', 'revoke', '«ривоук»', 'выход, смена пароля'],
      ['Чужой объект по id', 'IDOR', '«ай-дор»', 'userId из тела запроса'],
    ],

    summary: [
      ['Токен', 'JWT', ['Три части: header.payload.signature.', 'Payload читают все — без секретов.', 'Подделать без секрета нельзя.']],
      ['Выдать', 'signAsync', ['`JwtModule.register({ secret, expiresIn })`.', '`signAsync({ sub, email })` после compare.', 'Секрет — из .env.']],
      ['Проверить', 'JwtGuard', ['`Authorization: Bearer <токен>`.', '`verifyAsync` — подпись и срок.', 'Ошибка → 401.']],
      ['Для всех', 'APP_GUARD', ['Глобальный охранник — закрыто всё.', '`@Public()` — вход, регистрация, health.', '`@CurrentUser()` → `{ sub, email }`.']],
      ['Владелец', 'owner', ['userId — только `user.sub`.', 'Чужое → 403 или 404.', '`findFirst({ where: { id, userId } })`.']],
      ['Сессии', 'refresh', ['access 15 мин + refresh 7 дней.', 'refresh в базе — хэш, ротация.', 'Выход и смена пароля — удалить.']],
    ],
    exceptions: [
      'Токен не шифрует, а подписывает — пароли и секреты внутрь не кладём.',
      'Секрет только в .env: кто знает секрет, выпускает токены за любого.',
      'С глобальным охранником вход и регистрация — обязательно @Public.',
      'decode не проверяет подпись — только verifyAsync.',
      'Заголовок — "Bearer " и токен, через пробел.',
      'Владельца берём из токена, не из тела, адреса или заголовков.',
      'access нельзя отозвать до конца срока — поэтому 15 минут.',
      'refresh хранится в базе хэшем, после использования удаляется.',
      'Смена пароля удаляет все refresh пользователя.',
      'Nest сам не читает .env — process.loadEnvFile до загрузки модулей.',
    ],
  };
})();
