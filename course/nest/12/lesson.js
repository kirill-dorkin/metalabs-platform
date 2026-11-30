/* NestJS #12. JWT-аутентификация
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (пропуск с печатью), у каждой темы вопрос до объяснения и действие после.
   Свой вид «путь токена» в первой теме. Задания прежние. */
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
    track: 'nest', n: 12, title: 'JWT-аутентификация', standard: 2,
    methods: ['JwtModule.register', 'jwt.signAsync', 'jwt.verifyAsync', 'APP_GUARD', 'SetMetadata', 'Reflector', 'createParamDecorator', 'TokenExpiredError', 'randomBytes', 'createHash'],
    materials: {
      joint: { title: 'Практика: токен вместо пароля', files: ['src/TASK.ts', 'src/auth/auth.module.ts', 'src/notes/notes.module.ts', 'src/app.module.ts', '.env', 'package.json'] },
      solo: { title: 'Дополнительно: личный дневник', files: ['src/TASK.ts', 'src/auth/auth.module.ts', 'src/app.module.ts', 'prisma/schema.prisma', 'package.json'] },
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
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Разобрать JWT по частям', 'jwt', 'Три части через точку: данные видны всем, подделать мешает подпись'],
        ['Выдать токен при входе', 'sign', '`signAsync({ sub, email })` с секретом из .env, срок 15 минут'],
        ['Закрыть все маршруты охранником', 'guard', '`APP_GUARD` с `JwtGuard`, открытые через `@Public()`'],
        ['Показывать только свои записи', 'owner', 'Владелец только из токена: `where: { userId: user.sub }`'],
        ['Обновлять вход refresh-токеном', 'refresh', 'Короткий access и долгий refresh в базе: нашли, удалили, новая пара'],
      ],
    },
    end: {
      next: 'NestJS #13: роли и права доступа.',
    },

    // «Без кода» (шаблон движка scene): пароль на кассе один раз, пропуск с печатью, подделка не проходит; это JWT
    scene: { main: { steps: [{ art: 'form', label: 'Касса', title: 'ВХОД', rows: [['Email', 'aiperi@…'], ['Пароль', '••••••'], ['Проверка', 'один раз']], edit: 2, say: 'На входе пароль проверяют один раз, как билет на кассе.' }, { art: 'board', label: 'Пропуск', screen: true, title: 'ПРОПУСК', rows: [['Айпери', 'sub 1'], ['до', '10:15'], ['печать', '✓']], say: 'Взамен выдают пропуск: на нём имя, срок и печать. Дальше показывают пропуск, а не пароль.' }, { art: 'board', label: 'Подделка', screen: true, title: 'ПРОПУСК', rows: [['Бекзат', 'sub 2'], ['до', '10:15'], ['печать', '✗']], bad: 3, say: 'Имя на пропуске можно переписать, но печать тогда не сойдётся, и охрана не пустит.' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['jwt.signAsync({ sub: 1 })', 'jwt.verifyAsync(token)'], bad: [2, 0, 22], tip: 'проверить печать', say: 'В Nest пропуск это JWT: signAsync выдаёт его при входе, verifyAsync проверяет подпись в каждом запросе.' }], sum: 'Пароль проверяют один раз, дальше пропуск с печатью, его не подделать.', term: 'token — токен' } },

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

    slides: [
      { self: 'Тема урока: вход с токеном. Пароль проверяем один раз, дальше подписанный токен: как он устроен, как его выдать, как закрыть все маршруты охранником, показывать только свои записи и обновлять вход.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Главная мысль: пароль проверяем один раз, дальше подписанный токен.' },
      { self: 'Разминка по уроку NestJS #5: в самостоятельной практике guard пускал по заголовку x-user. Заголовок пишет клиент, подделать его может кто угодно.\n\nСегодня сервер сам будет знать, кто пришёл: по токену с подписью.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Кто <em>пришёл</em>?', lead: 'Урок NestJS #5: guard по заголовку.', minutes: 2,
        code: '@Get("notes")\nmine(@Headers("x-user-id") userId: string) {\n  return this.notes.mine(Number(userId));\n}\n\n// curl -H "x-user-id: 2" /notes',
        question: 'Что не так?', choices: ['Любой впишет чужой id', 'Заголовки нельзя читать в Nest', 'Number не работает со строкой', 'Всё в порядке'],
        correct: 0, explain: 'Заголовок пишет клиент: подделать его может кто угодно. Сервер должен сам убедиться, кто пришёл. Для этого и нужен токен.',
        notes: 'Голосование. Покажите curl с чужим id: группа сама увидит дыру.' },
      { self: 'Разминка по уроку NestJS #11: в базе только хэш пароля, при входе его сравнивает bcrypt.compare.\n\nСегодня после этой проверки сервер выдаст токен, чтобы не присылать пароль в каждом запросе.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>вход</em>', lead: 'Урок NestJS #11: bcrypt.', minutes: 2,
        code: 'const ok = user &&\n  (await bcrypt.compare(dto.password, user.passwordHash));\nif (!ok) throw new UnauthorizedException(\n  "Неверный email или пароль");',
        question: 'Что хранится в базе?', choices: ['Только хэш пароля', 'Сам пароль', 'Пароль и хэш', 'Ничего'], correct: 0,
        explain: 'В базе только хэш. compare считает хэш ещё раз и сравнивает.', notes: 'Голосование.' },
      { self: 'Токен похож на пропуск с печатью. Пароль проверяют один раз, как билет на кассе, и выдают пропуск с именем и сроком. Имя переписать можно, но печать тогда не сойдётся.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Токен: <em>пропуск с печатью</em>',
        lead: 'Пароль один раз, дальше пропуск.', minutes: 2, notes: 'Без кода. Спросите: «зачем охране печать, если имя и так написано?»' },
      { self: 'Проверьте себя до объяснения: можно ли прочитать данные внутри токена, не зная секрета сервера?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Токен', title: 'Что <em>внутри</em>?', lead: 'Токен без секрета.', minutes: 2,
        code: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOjEsImVtYW….7LBdeQS79Jy…\n// три части через точку', question: 'Можно ли прочитать данные без секрета?',
        choices: ['Да: данные просто в base64', 'Нет: они зашифрованы', 'Только с паролем', 'Только на сервере'], correct: 0,
        explain: 'Данные в токене не шифруются: их прочитает кто угодно, например на jwt.io. Поэтому секреты туда не кладут. Подделать мешает подпись.',
        notes: 'Голосование до объяснения.' },
      { self: 'JWT это три части через точку: заголовок с алгоритмом, данные и подпись.\n\nДанные просто закодированы в base64: прочитать их может любой, поэтому пароли и секреты туда не кладут. sub это id пользователя, exp время, когда токен истечёт.\n\nПодпись считается секретом сервера: без него подделать токен нельзя.',
        id: 'jwt', focus: [[1, 3], [5, 8], [10, 10]], type: 'theory', tag: 'тема 1 из 5', section: 'Токен', title: 'Токен: <em>пропуск</em>',
        lead: 'Пароль проверили, выдали пропуск на 15 минут.', minutes: 2, file: 'JWT',
        code: 'eyJhbGciOiJIUzI1NiJ9   // header: алгоритм\n.eyJzdWIiOjEsImVtYW…   // payload: данные\n.7LBdeQS79Jy9qFxy-H…   // signature: подпись\n\n// payload, просто base64:\n{ "sub": 1, "email": "aiperi@mail.kg",\n  "iat": 1793297190,    // выдан\n  "exp": 1793298090 }   // истекает\n\n// подпись = HMAC(header.payload, СЕКРЕТ)',
        items: [['Три части', 'Заголовок, данные, подпись.', 'JWT — токен'], ['Читают все', 'Данные не шифруются.', 'base64url — кодировка'], ['Подделать нельзя', 'Подпись делают секретом сервера.', 'signature — подпись']],
        notes: 'Откройте jwt.io и вставьте токен с практики: данные видны всем. Это не ошибка, так задумано.' },
      { self: 'Пройдите по шагам путь токена: вход и выдача, запрос без токена, запрос с токеном, подделанный токен, истёкший токен, обновление через refresh и что видно на jwt.io.', type: 'jwt', tag: 'путь токена', section: 'Токен', title: 'Путь <em>токена</em>', lead: 'Нажимайте «Следующий шаг»: вход, запрос, подделка, срок, refresh.', minutes: 2, steps: P.length, notes: 'Главное: сервер не ходит в базу за паролем на каждый запрос — только проверяет подпись.' },
      { self: 'Проверьте себя: в токене руками поменяли sub с 1 на 2, подпись старая. Что ответит сервер?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Токен', title: 'Чужой <em>sub</em>', lead: 'Данные поменяли, подпись старая.', minutes: 2,
        code: '// payload: { "sub": 1 } → { "sub": 2 }\n// подпись осталась старой\nAuthorization: Bearer eyJ…(sub: 2)…', question: 'Что ответит сервер?',
        choices: ['401: подпись не сошлась', '200 с заметками sub 2', '403', '500'], correct: 0,
        explain: 'Сервер заново считает подпись своим секретом. Данные другие, и подпись не сходится: 401.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: где хранить секрет, которым сервер подписывает токены?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Выдача', title: 'Где <em>секрет</em>?', lead: 'Ключ для подписи.', minutes: 2,
        code: 'JwtModule.register({\n  secret: ???,\n  signOptions: { expiresIn: "15m" },\n})', question: 'Где хранить секрет?',
        choices: ['В .env: process.env.JWT_SECRET', 'Прямо в коде: "secret"', 'В самом токене', 'В базе у пользователя'], correct: 0,
        explain: 'Кто знает секрет, тот подделает любой токен. Секрет только в .env: не в коде и не в git.', notes: 'Голосование до объяснения.' },
      { self: 'JwtModule подключают с секретом из .env и сроком действия. После bcrypt.compare сервис подписывает токен: signAsync({ sub, email }).\n\nsub это стандартное имя для id пользователя. Срок короткий: украдут, и попользуются недолго.',
        id: 'sign', focus: [[10, 10], [4, 4], [5, 5]], type: 'theory', tag: 'тема 2 из 5', section: 'Выдача', title: 'Выдать <em>токен</em>',
        lead: 'JwtModule и signAsync.', minutes: 2, file: 'auth.module.ts · auth.service.ts',
        code: '// auth.module.ts\nJwtModule.register({\n  global: true,\n  secret: process.env.JWT_SECRET,\n  signOptions: { expiresIn: "15m" },\n})\n\n// AuthService.login, после bcrypt.compare\nreturn {\n  accessToken: await this.jwt.signAsync(\n    { sub: user.id, email: user.email }),\n};',
        items: [['sub', 'Стандартное имя для id.', 'subject — чей токен'], ['Секрет', 'Только в .env, не в git.', 'JWT_SECRET — секрет'], ['Срок', 'Короткий: 15 минут.', 'expiresIn — срок']],
        notes: 'npm i @nestjs/jwt. Node 20+: process.loadEnvFile(".env") уже в main.ts.' },
      { self: 'Попробуйте сами: выдайте токен после проверки пароля.', type: 'try', tag: 'пропуски', section: 'Выдача', title: 'Выдайте <em>токен</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// пароль верный\n// вернуть accessToken\n// внутри: id и email']], file: 'auth.service.ts', task: 'Что вписать вместо каждого ___?',
        how: 'return {\n  accessToken: await this.jwt.___(\n    { ___: user.id, email: user.email }),\n};',
        answer: 'return {\n  accessToken: await this.jwt.signAsync(\n    { sub: user.id, email: user.email }),\n};',
        lines: [['signAsync', 'подписать данные секретом.'], ['sub', 'стандартное имя для id пользователя.']],
        notes: 'Доп. вопрос: «а положить в токен passwordHash?» Нельзя: данные токена видны всем.' },
      { self: 'Проверьте себя до объяснения: что безопаснее для API, где завтра добавят новые маршруты?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Охранник', title: 'Закрыто <em>или открыто</em>?', lead: '30 маршрутов, завтра ещё 5.', minutes: 2,
        code: '// A: @UseGuards(JwtGuard) на каждом закрытом\n// B: охранник для всех, @Public() на открытых\n\n// завтра добавят ещё 5 маршрутов',
        question: 'Что безопаснее?', choices: ['B: новый маршрут закрыт сам', 'A: так нагляднее', 'Одинаково', 'Охранник не нужен'], correct: 0,
        explain: 'В варианте A достаточно один раз забыть @UseGuards, и маршрут открыт всем. В B новый маршрут закрыт сам, открывают явно.',
        notes: 'Голосование до объяснения.' },
      { self: 'JwtGuard ставят для всех маршрутов через APP_GUARD: новый маршрут закрыт сам, забыть нельзя.\n\nОткрытые маршруты помечают @Public(): метка через SetMetadata, охранник читает её Reflector-ом, как в уроке 5.\n\nКто пришёл, охранник кладёт в req.user. Свой декоратор @CurrentUser() достаёт его короче.',
        id: 'guard', focus: [[2, 2], [5, 6], [9, 12]], type: 'theory', tag: 'тема 3 из 5', section: 'Охранник', title: 'Охранник <em>для всех</em>',
        lead: 'Закрыто всё, открываем явно.', minutes: 3, file: 'app.module.ts · auth.decorators.ts',
        code: '// всем маршрутам JwtGuard\nproviders: [{ provide: APP_GUARD, useClass: JwtGuard }]\n\n// исключения помечаем\nexport const Public = () => SetMetadata(IS_PUBLIC, true);\n@Public() @Post("auth/login") login() {}\n\n// кто пришёл: из проверенного токена\nexport const CurrentUser = createParamDecorator(\n  (_, ctx) => ctx.switchToHttp().getRequest().user);\n\n@Get("auth/me") me(@CurrentUser() user) {}',
        items: [['APP_GUARD', 'Новый маршрут закрыт сам.', 'secure by default — закрыто сразу'], ['@Public', 'Метка через Reflector.', 'metadata — метка'], ['@CurrentUser', 'Короче, чем req.user.', 'param decorator — декоратор']],
        notes: 'Внутри JwtGuard: достать Bearer из Authorization, verifyAsync, положить данные в req.user. Нет токена или он плохой: 401.' },
      { self: 'Проверьте себя: добавили новый маршрут и не поставили на нём ничего. Что ответит запрос без токена?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Охранник', title: 'Новый <em>маршрут</em>', lead: 'Без меток и декораторов.', minutes: 2,
        code: '// APP_GUARD: JwtGuard для всех\n@Delete("notes/:id")\nremove(@Param("id", ParseIntPipe) id: number) {}\n\n// DELETE /notes/7 без Authorization',
        question: 'Что ответит сервер?', choices: ['401: охранник для всех', '200', '404', '500'], correct: 0,
        explain: 'Охранник стоит на всех маршрутах. Без @Public() новый маршрут закрыт сам: 401.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: охранник стоит, токен проверен. Чем опасен этот код?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Свои записи', title: 'Что <em>не так</em>?', lead: 'Создание заметки.', minutes: 2,
        code: '@Post("notes")\ncreate(@Body() dto: { text: string; userId: number }) {\n  return this.prisma.note.create({ data: dto });\n}',
        question: 'Чем опасен этот код?', choices: ['Клиент сам пишет userId', 'Нельзя число в body', 'Нужен findMany', 'Ничем: охранник же стоит'], correct: 0,
        explain: 'Охранник проверил токен, но владельца берут из тела. Создать заметку можно от чужого имени. Правильно: userId из токена.',
        notes: 'Голосование до объяснения.' },
      { self: 'Владельца берём только из проверенного токена: user.sub из @CurrentUser(). userId в теле, в адресе или в заголовке может подделать кто угодно.\n\nЧужую запись не показываем: ищем сразу с условием userId: user.sub. Не нашли: 404 (не выдаём, что запись есть) или 403 (есть, но нельзя).',
        id: 'owner', focus: [[1, 2], [5, 7], [10, 11]], type: 'theory', tag: 'тема 4 из 5', section: 'Свои записи', title: 'Только <em>свои</em>',
        lead: 'Владелец только из токена.', minutes: 2, file: 'notes.controller.ts',
        code: '// ✗ клиент выбирает, чьё смотреть\n@Get(":userId/notes") list(@Param("userId") id) {}\n\n// ✓ id из проверенного токена\n@Get() list(@CurrentUser() user: TokenUser) {\n  return this.prisma.note.findMany({\n    where: { userId: user.sub } });\n}\n\n// чужая запись: 403 «Чужая» или 404 «Нет»\nfindFirst({ where: { id, userId: user.sub } })',
        items: [['Не от клиента', 'userId в теле или адресе это подделка.', 'IDOR — чужой объект по id'], ['Из токена', 'user.sub из @CurrentUser().', 'owner — владелец'], ['404 или 403', 'Чужое не показываем.', 'Not Found / Forbidden']],
        notes: 'IDOR самая частая дыра в API, о ней спрашивают на собеседованиях.' },
      { self: 'Попробуйте сами: список заметок только своих.', type: 'try', tag: 'пропуски', section: 'Свои записи', title: 'Только <em>мои</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /notes\n// только заметки того,\n// кто пришёл с токеном']], file: 'notes.controller.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '@Get()\nlist(@___() user: TokenUser) {\n  return this.prisma.note.findMany({\n    where: { userId: user.___ } });\n}',
        answer: '@Get()\nlist(@CurrentUser() user: TokenUser) {\n  return this.prisma.note.findMany({\n    where: { userId: user.sub } });\n}',
        lines: [['@CurrentUser()', 'кто пришёл: из токена.'], ['user.sub', 'id пользователя в токене.']],
        notes: 'Доп. вопрос: «а открыть одну чужую заметку по id?» findFirst с id и userId: не нашли, 404.' },
      { self: 'Проверьте себя до объяснения: токен живёт 15 минут, а пользователь пишет заметку час. Что делать?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Refresh', title: '15 минут <em>прошли</em>', lead: 'Токен истёк.', minutes: 2,
        code: '// accessToken выдан в 10:00, exp: 10:15\n// 10:16: POST /notes\n// 401 «Токен истёк»', question: 'Что делать?',
        choices: ['Обновить пару через refresh', 'Сделать токен на год', 'Просить пароль каждые 15 минут', 'Убрать срок'], correct: 0,
        explain: 'Долгий access опасен: его не отозвать до конца срока. Поэтому access короткий, а для обновления есть долгий refresh, который хранится в базе.',
        notes: 'Голосование до объяснения.' },
      { self: 'При входе выдают пару: короткий access (JWT на 15 минут) для запросов и долгий refresh (случайная строка на 7 дней) для обновления.\n\nВ базе хранится только хэш refresh. POST /auth/refresh: нашли, удалили и выдали новую пару. Старый refresh второй раз не сработает.\n\nВыход и смена пароля удаляют строки: refresh отозван.',
        id: 'refresh', focus: [[2, 3], [5, 8], [10, 10]], type: 'theory', tag: 'тема 5 из 5', section: 'Refresh', title: 'Два <em>токена</em>',
        lead: 'Короткий для запросов, долгий для обновления.', minutes: 2, file: 'auth.service.ts · schema.prisma',
        code: '// вход: пара\n{ accessToken: "eyJ…",   // JWT, 15 минут\n  refreshToken: "kQ9…" }  // случайный, 7 дней\n\n// в базе только хэш refresh\nmodel RefreshToken {\n  tokenHash String @unique  // sha256\n  expiresAt DateTime\n}\n\n// POST /auth/refresh: нашли → УДАЛИЛИ → новая пара',
        items: [['Ротация', 'Старый refresh второй раз не сработает.', 'rotation — ротация'], ['Отзыв', 'Выход удаляет строку.', 'revoke — отозвать'], ['sha256', 'Для случайной строки быстрый хэш годится.', 'hash — хэш']],
        notes: 'access нельзя отозвать до конца срока, поэтому он короткий. refresh отзываем удалением строки.' },
      { self: 'Проверьте себя: refresh украли, и он пришёл второй раз, уже после обновления. Что ответит сервер?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Refresh', title: 'Тот же <em>refresh</em>', lead: 'Второй раз после обновления.', minutes: 2,
        code: '// 10:20 POST /auth/refresh { "kQ9…" } → новая пара\n// 10:25 POST /auth/refresh { "kQ9…" }  // тот же', question: 'Что ответит сервер?',
        choices: ['401: строку уже удалили', 'Новую пару', '200 без токенов', '500'], correct: 0,
        explain: 'При обновлении строку удалили: старый refresh больше не найдётся. Это и есть ротация.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры во входе с токеном.', minutes: 3,
        notes: 'Каждая встречается в учебных и настоящих проектах.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>токен вместо пароля</em>',
        lead: 'JwtModule, токен при входе, глобальный охранник, @Public, @CurrentUser, заметки владельца.', minutes: 30,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: личный дневник. Записи с владельцем, чужие дают 404, счётчик записей в профиле.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>личный дневник</em>',
        lead: 'Записи с владельцем, чужие дают 404, счётчик в профиле.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в практику урока можно. Не успели: по желанию дома.' },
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
