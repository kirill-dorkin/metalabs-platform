/* NestJS #12. JWT-аутентификация
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (пропуск с печатью), у каждой темы вопрос до объяснения и действие после.
   23.12 (Кирилл: «чтобы темы понятно разберались даже для новичка»): у каждой темы настоящий код, который пишут в практике
   и ДЗ, и он проверен (tsc --strict с @nestjs/jwt; токен посчитан секретом "s"). Тема 3 теперь про сам охранник: Bearer,
   verifyAsync, 401 (раньше его кода не было ни на одной теме); «путь токена» стал разбором запросов через этот охранник.
   01.01.2027: вместо набора кода проект урока «Рейс на Марс», домашнее задание по ступени 3 (docs/PRACTICE.md). */
(() => {
  // Охранник темы 3: тот же код в слайде темы, в разборе по шагам и в практике (materials/*/src/auth/jwt.guard.ts)
  const CODE = `async canActivate(ctx: ExecutionContext) {
  if (this.reflector.get(IS_PUBLIC, ctx.getHandler())) return true;
  const req = ctx.switchToHttp().getRequest();
  const [type, token] = (req.headers.authorization ?? "").split(" ");
  if (type !== "Bearer" || !token)
    throw new UnauthorizedException("Нужен токен");
  try {
    req.user = await this.jwt.verifyAsync(token);   // подпись и срок
  } catch (e) {
    throw new UnauthorizedException(e instanceof TokenExpiredError
      ? "Токен истёк" : "Токен недействителен");
  }
  return true;                                      // пускаем дальше
}`;
  // три части настоящего токена (секрет "s"); PF — тот же токен, где в данных sub поменяли на 2
  const HD = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9', PL = 'eyJzdWIiOjEsImVtYWlsIjoiYWlwZXJp…', PF = 'eyJzdWIiOjIsImVtYWlsIjoiYWlwZXJp…', SG = '7LBdeQS79Jy9qFxy-H_lueZE6XP7…';
  const DATA = '{ sub: 1, email: "aiperi@mail.kg",\n  iat: 10:00, exp: 10:15 }';
  // Пять запросов через охранник. tok — [header, payload, signature, что подсвечено красным]; flow — [где, что, класс]
  const P = [
    { line: [2], req: 'POST /auth/login', tok: null, data: 'в токен пойдёт:\n' + DATA, flow: [['JwtGuard', '@Public(): пропускаем', 'ok'], ['AuthService.login', 'bcrypt.compare ✓ (урок 11)', 'work'], ['jwt.signAsync', 'данные + подпись секретом', 'ok']], res: '200 · { accessToken: "eyJhbGci…" }', say: 'Вход помечен `@Public()`, и строка 2 его пропускает. Пароль проверяют один раз, в ответе клиент получает токен.', term: 'Public — открытый маршрут' },
    { line: [4, 5, 6], req: 'GET /notes', tok: null, data: 'заголовка Authorization нет', flow: [['JwtGuard', 'ищем Authorization', 'work'], ['заголовок', 'пусто', 'bad'], ['контроллер', 'не вызывается', 'bad']], res: '401 · Нужен токен', err: true, say: 'Охранник стоит на всех маршрутах. Заголовка нет: 401, до контроллера запрос не доходит.', term: 'guard — охранник' },
    { line: [4, 8, 13], req: 'GET /notes\nAuthorization: Bearer eyJhbGci…', tok: [HD, PL, SG, ''], data: 'req.user = ' + DATA, flow: [['JwtGuard', 'Bearer + токен', 'work'], ['verifyAsync', 'подпись верна ✓, срок не вышел ✓', 'ok'], ['контроллер', '@CurrentUser() → { sub: 1 }', 'ok']], res: '200 · заметки Айпери', say: '`verifyAsync` пересчитал подпись секретом и сверил срок. В базу за паролем не ходили. Кто пришёл, теперь лежит в `req.user`.', term: 'Bearer — «предъявитель»' },
    { line: [8, 10, 11], req: 'GET /notes\nAuthorization: Bearer eyJ…(sub: 2)', tok: [HD, PF, SG, 'p'], data: '{ sub: 2, … }  ← поменяли руками', flow: [['JwtGuard', 'Bearer + токен', 'work'], ['verifyAsync', 'подпись не сходится ✗', 'bad'], ['контроллер', 'не вызывается', 'bad']], res: '401 · Токен недействителен', err: true, say: 'В данных поменяли sub на 2, а подпись старая: её считали от sub 1. `verifyAsync` бросает ошибку, `catch` отвечает 401.', term: 'signature — подпись' },
    { line: [8, 10, 11], req: 'GET /notes  (в 10:16)', tok: [HD, PL, SG, ''], data: '{ …, exp: 10:15 }  ← уже прошло', flow: [['JwtGuard', 'Bearer + токен', 'work'], ['verifyAsync', 'подпись ✓, срок вышел ✗', 'bad'], ['контроллер', 'не вызывается', 'bad']], res: '401 · Токен истёк', err: true, say: 'Подпись настоящая, но время из exp прошло. Ошибка `TokenExpiredError`, ответ «Токен истёк»: украденный токен работает не дольше 15 минут.', term: 'exp — срок действия' },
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

В приложение уже можно войти, но через 15 минут токен истекает, и человека выкидывает. Вы добавите второй, долгий токен (refresh) с обновлением и выходом, свой профиль и смену пароля, которая закрывает все входы.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Первая миграция: npm run db:migrate -- --name init (шаг 1).
4. Проверка: npm run check:api (каждый раз пересоздаёт базу). Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (6 шагов):
• профиль по адресу GET /me;
• новое имя: PATCH /me;
• второй токен при входе и таблица входов;
• новая пара токенов, старый refresh второй раз не подходит;
• выход с одного устройства;
• смена пароля закрывает все входы.

В шагах написано, что должно получиться, а код вы пишете сами. Бонус по желанию: список своих входов.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Разобрать JWT по частям', 'jwt', 'Три части через точку: данные видны всем, подделать мешает подпись'],
        ['Выдать токен при входе', 'sign', '`signAsync({ sub, email })` с секретом из .env, срок 15 минут'],
        ['Проверять токен в каждом запросе', 'guard', '`JwtGuard` на всех маршрутах: `Bearer`, `verifyAsync`, иначе 401'],
        ['Показывать только свои записи', 'owner', 'Владелец только из токена: `where: { userId: user.sub }`'],
        ['Обновлять вход refresh-токеном', 'refresh', 'Короткий access и долгий refresh в базе: нашли, удалили, новая пара'],
      ],
    },
    end: {
      next: 'NestJS #13: роли и права доступа.',
    },

    // «Без кода» (шаблон движка scene): пропуск в бизнес-центре. Документ проверяют один раз на входе, дальше пропуск
    // с именем, сроком и печатью поверх имени: переписали имя — печать не сходится; срок вышел — не пускают. Это JWT:
    // данные (имя), exp (срок), подпись (печать). Пока рисунка «пропуск» в библиотеке нет, пропуск нарисован бланком form
    scene: { main: { steps: [
      { art: 'badge', check: 'passport', label: 'Вход', say: 'В бизнес-центре на входе паспорт проверяют один раз. Так сервер один раз сверяет пароль при входе.' },
      { art: 'badge', name: 'Айпери', until: 'до 10:15', seal: 'ok', label: 'Пропуск', say: 'Взамен дают пропуск: имя, срок и печать охраны. На каждом этаже показывают пропуск, паспорт больше не спрашивают.' },
      { art: 'badge', name: 'Бекзат', until: 'до 10:15', seal: 'broken', label: 'Подделка', say: 'Имя на пропуске прочитает и перепишет кто угодно. Но печать стоит прямо на имени: исправление сразу видно, охрана не пустит.' },
      { art: 'badge', name: 'Айпери', until: 'до 10:15', seal: 'ok', expired: '10:16', label: 'Срок вышел', say: 'На пропуске написано «до 10:15», а сейчас 10:16. Такой пропуск не примут даже с настоящей печатью.' },
    ], sum: 'Пароль проверяют один раз, дальше пропуск: имя, срок и печать сервера.', term: 'JWT — пропуск с подписью сервера' } },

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
      { self: 'Тема урока: вход с токеном. Пароль проверяем один раз, дальше подписанный токен: как он устроен, как его выдать при входе, как охранник проверяет его в каждом запросе, как показывать только свои записи и как обновлять вход.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Главная мысль: пароль проверяем один раз, дальше подписанный токен.' },
      { self: 'Разминка по уроку NestJS #5: там guard пускал по заголовку x-user. Так же устроены заметки, с которых начнётся практика: id пользователя приходит в заголовке x-user-id. Заголовок пишет клиент, подделать его может кто угодно.\n\nСегодня сервер сам будет знать, кто пришёл: по токену с подписью.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Кто <em>пришёл</em>?', lead: 'Заметки по заголовку, как в уроке NestJS #5.', minutes: 2, file: 'notes.controller.ts',
        code: '@Get("notes")\nmine(@Headers("x-user-id") userId: string) {\n  return this.notes.mine(Number(userId));\n}\n\n// curl -H "x-user-id: 2" /notes',
        question: 'Что не так?', choices: ['Любой впишет чужой id', 'Заголовки нельзя читать в Nest', 'Number не работает со строкой', 'Всё в порядке'],
        correct: 0, explain: 'Заголовок пишет клиент: подделать его может кто угодно. Сервер должен сам убедиться, кто пришёл. Для этого и нужен токен.',
        notes: 'Голосование. Покажите curl с чужим id: группа сама увидит дыру.' },
      { self: 'Разминка по уроку NestJS #11: в базе только хэш пароля, при входе его сравнивает bcrypt.compare.\n\nСегодня после этой проверки сервер выдаст токен, чтобы не присылать пароль в каждом запросе.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>вход</em>', lead: 'Урок NestJS #11: bcrypt.', minutes: 1, file: 'auth.service.ts',
        code: 'const ok = user &&\n  (await bcrypt.compare(dto.password, user.passwordHash));\nif (!ok) throw new UnauthorizedException(\n  "Неверный email или пароль");',
        question: 'Что хранится в базе?', choices: ['Только хэш пароля', 'Сам пароль', 'Пароль и хэш', 'Ничего'], correct: 0,
        explain: 'В базе только хэш. compare считает хэш ещё раз и сравнивает.', notes: 'Голосование.' },
      { self: 'Токен похож на пропуск в бизнес-центре. На входе паспорт проверяют один раз и выдают пропуск: имя, срок и печать охраны. Дальше на этажах смотрят только пропуск.\n\nИмя на пропуске прочитает кто угодно, а переписать его незаметно не выйдет: печать стоит прямо на имени. И после срока пропуск не примут.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Токен: <em>пропуск вместо пароля</em>',
        lead: 'Паспорт проверяют один раз, дальше показывают пропуск.', minutes: 3,
        notes: 'Без кода. Спросите: «кто был в бизнес-центре с пропуском? что на нём написано?» На третьем шаге: «зачем охране печать, если имя и так написано?» Свяжите: паспорт это пароль, пропуск это токен, имя это данные (sub), «до 10:15» это exp, печать это подпись секретом сервера.' },

      // ── Тема 1. Устройство JWT
      { self: 'Проверьте себя до объяснения: можно ли прочитать данные внутри токена, не зная секрета сервера?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Токен', title: 'Что <em>внутри</em>?', lead: 'Токен, который сервер выдал Айпери.', minutes: 2, file: 'accessToken',
        code: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\n.eyJzdWIiOjEsImVtYWlsIjoiYWlwZXJpQG1haWwua2ci…\n.7LBdeQS79Jy9qFxy-H_lueZE6XP7LQhzhrf7bmuEJFw\n// три части через точку', question: 'Можно ли прочитать данные без секрета?',
        choices: ['Да: данные просто в base64', 'Нет: они зашифрованы', 'Только с паролем', 'Только на сервере'], correct: 0,
        explain: 'Данные в токене не шифруются: их прочитает кто угодно, например на jwt.io. Поэтому секреты туда не кладут. Подделать мешает подпись.',
        notes: 'Голосование до объяснения. Многие думают, что токен зашифрован: это и разберём на следующем слайде.' },
      { self: 'JWT (JSON Web Token) это строка из трёх частей через точку: заголовок (header) с названием алгоритма, данные (payload) и подпись (signature).\n\nДанные только закодированы в base64url: это способ записать JSON буквами и цифрами, а не шифр. Строки 4–5 раскодируют их без всякого секрета. Поэтому пароли и секреты в токен не кладут. sub это id пользователя, iat когда токен выдан, exp когда истечёт (в секундах с 1970 года, разница 900 секунд это 15 минут).\n\nПодпись сервер считает из заголовка, данных и своего секрета. Поменяли в данных хоть один символ: подпись уже не сходится, а новую без секрета не посчитать.',
        id: 'jwt', focus: [[1, 4], [5, 8], [10, 12]], type: 'theory', tag: 'тема 1 из 5', section: 'Токен', title: 'JWT: <em>три части</em>',
        lead: 'Читают все, подделать нельзя.', minutes: 3, file: 'что внутри accessToken',
        code: `// accessToken Айпери (сокращён): header.payload.signature
const token = "eyJhbGciOiJIUzI1NiIs….eyJzdWIiOjEsImVt….7LBdeQS79Jy9…";

const [header, payload, signature] = token.split(".");
JSON.parse(Buffer.from(payload, "base64url").toString());
// { sub: 1, email: "aiperi@mail.kg",
//   iat: 1793297190,    выдан
//   exp: 1793298090 }   истекает: +900 с = 15 минут

// signature = HMAC-SHA256(header + "." + payload, JWT_SECRET)
// поменяли payload: подпись уже не сходится,
// а новую без секрета не посчитать`,
        items: [['Три части', 'Заголовок, данные и подпись через точку.', 'JWT — JSON Web Token'], ['Видны всем', 'base64url это кодировка, а не шифр.', 'payload — данные токена'], ['Подпись', 'Её считают секретом сервера.', 'signature — подпись']],
        notes: 'Откройте jwt.io и вставьте токен с практики: данные видны сразу, а секрета сайт не знает. Спросите: «что изменится в токене, если поменять sub на 2?» (меняется вторая часть, а подпись остаётся старой и уже не подходит). HMAC запоминать не нужно: «подпись из данных и секрета».' },
      { self: 'Проверьте себя: в токене руками поменяли sub с 1 на 2, подпись старая. Что ответит сервер?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Токен', title: 'Чужой <em>sub</em>', lead: 'Данные поменяли, подпись старая.', minutes: 1, file: 'запрос',
        code: '// payload: { "sub": 1 } → { "sub": 2 }\n// подпись осталась старой\nAuthorization: Bearer eyJ…(sub: 2)…', question: 'Что ответит сервер?',
        choices: ['401: подпись не сошлась', '200 с заметками sub 2', '403', '500'], correct: 0,
        explain: 'Сервер заново считает подпись своим секретом. Данные другие, и подпись не сходится: 401.', notes: 'Голосование. Кто выбрал 200, верните к строкам 10–12 прошлого слайда.' },
      { self: 'Проверьте себя до объяснения: где хранить секрет, которым сервер подписывает токены?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Выдача', title: 'Где <em>секрет</em>?', lead: 'Ключ для подписи.', minutes: 2, file: 'auth.module.ts',
        code: 'JwtModule.register({\n  secret: ???,\n  signOptions: { expiresIn: "15m" },\n})', question: 'Где хранить секрет?',
        choices: ['В .env: process.env.JWT_SECRET', 'Прямо в коде: "secret"', 'В самом токене', 'В базе у пользователя'], correct: 0,
        explain: 'Кто знает секрет, тот подделает любой токен. Секрет только в .env: не в коде и не в git.', notes: 'Голосование до объяснения.' },
      { self: 'В уроке 11 вход проверял пароль через bcrypt.compare, и на этом всё. Теперь после проверки сервер выдаёт токен.\n\nJwtModule подключают один раз: секрет берут из .env (process.env.JWT_SECRET), срок пишут в expiresIn: "15m". global: true делает JwtService доступным во всех модулях.\n\nJwtService приходит в конструктор, как PrismaService. После проверки пароля сервис вызывает signAsync({ sub, email }): данные подписываются секретом, получается строка токена. sub это общепринятое имя для id пользователя. Клиент получает ответ { accessToken: "eyJ…" }.',
        id: 'sign', focus: [[2, 6], [9, 9], [12, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'Выдача', title: 'Выдать <em>токен</em>',
        lead: 'Вход из урока 11 плюс токен.', minutes: 3, file: 'auth.module.ts · auth.service.ts',
        code: `// auth.module.ts
JwtModule.register({
  global: true,                       // JwtService во всех модулях
  secret: process.env.JWT_SECRET,     // секрет из .env, не из кода
  signOptions: { expiresIn: "15m" },  // токен живёт 15 минут
}),

// auth.service.ts
constructor(private prisma: PrismaService, private jwt: JwtService) {}

// login: проверка пароля из урока 11, дальше новое
if (!ok) throw new UnauthorizedException("Неверный email или пароль");
return { accessToken:
  await this.jwt.signAsync({ sub: user.id, email: user.email }) };`,
        items: [['JwtModule', 'Секрет из .env и срок.', 'expiresIn — срок жизни'], ['JwtService', 'Приходит в конструктор, как PrismaService.', 'DI — внедрение зависимостей'], ['signAsync', 'Подписывает { sub, email } и отдаёт строку.', 'sub — subject, чей токен']],
        notes: 'npm i @nestjs/jwt. Nest сам не читает .env: в main.ts практики уже стоит process.loadEnvFile(".env") (Node 20+). Спросите: «что ещё можно положить в токен? а passwordHash?» Только то, что не жалко показать всем. Почему 15 минут: украденный токен проживёт недолго, подробно в теме 5.' },
      { self: 'Попробуйте сами: выдайте токен после проверки пароля.', type: 'try', tag: 'пропуски', section: 'Выдача', title: 'Выдайте <em>токен</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// пароль верный\n// вернуть accessToken\n// внутри: id и email']], file: 'auth.service.ts', task: 'Что вписать вместо каждого ___?',
        how: 'return {\n  accessToken: await this.jwt.___(\n    { ___: user.id, email: user.email }),\n};',
        answer: 'return {\n  accessToken: await this.jwt.signAsync(\n    { sub: user.id, email: user.email }),\n};',
        lines: [['signAsync', 'подписать данные секретом.'], ['sub', 'стандартное имя для id пользователя.']],
        notes: 'Доп. вопрос: «а положить в токен passwordHash?» Нельзя: данные токена видны всем.' },
      { self: 'Проверьте себя до объяснения: запрос пришёл с токеном в заголовке. Как сервер узнает, что это Айпери?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Охранник', title: 'Как сервер <em>узнает</em>, кто пришёл?', lead: 'Запрос к заметкам с токеном.', minutes: 2, file: 'запрос',
        code: 'GET /notes\nAuthorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\n  .eyJzdWIiOjEsImVtYWlsIjoiYWlwZXJp…\n  .7LBdeQS79Jy9qFxy-H_lueZE6XP7…',
        question: 'Что сервер сделает с токеном?', choices: ['Проверит подпись своим секретом', 'Найдёт пароль Айпери в базе', 'Поверит sub без проверки', 'Попросит пароль ещё раз'], correct: 0,
        explain: 'Пароль проверили один раз, при входе. Теперь сервер пересчитывает подпись своим секретом и смотрит срок exp. Всё сошлось: это Айпери, в базу за паролем не идём.',
        notes: 'Голосование до объяснения. Кто выбрал «пароль в базе», спросите: «а где в этом запросе пароль?»' },
      { self: 'В уроке 5 ApiKeyGuard пускал по ключу из заголовка x-api-key. JwtGuard устроен так же, только проверяет токен.\n\nКлиент присылает токен в заголовке Authorization: слово Bearer, пробел, токен. split(" ") делит строку на эти две части (строка 4). Нет слова Bearer или токена: 401 «Нужен токен».\n\nverifyAsync пересчитывает подпись секретом и сверяет срок. Всё верно: данные токена ({ sub, email }) попадают в req.user. Подпись не сошлась или срок вышел: verifyAsync бросает ошибку, catch превращает её в 401. Без try/catch клиент получил бы 500.\n\nОхранник включают для всех маршрутов через APP_GUARD, как в уроке 5: новый маршрут закрыт сам. Вход и регистрацию помечают @Public(), и строка 2 их пропускает: иначе токен было бы не получить. IS_PUBLIC в ней это имя метки "isPublic" из урока 5, записанное в константу.',
        id: 'guard', focus: [[3, 6], [7, 13], [2, 2]], type: 'theory', tag: 'тема 3 из 5', section: 'Охранник', title: 'Проверка <em>токена</em>',
        lead: 'Как в уроке 5, но с токеном.', minutes: 3, file: 'jwt.guard.ts',
        code: CODE,
        items: [['Bearer', 'Токен после слова Bearer. Нет его: 401.', 'Bearer — «предъявитель»'], ['verifyAsync', 'Всё верно: данные в req.user.', 'verify — проверить'], ['Для всех', 'APP_GUARD; вход открыт @Public().', 'APP_GUARD — на всех маршрутах']],
        notes: 'Покажите в Thunder Client три запроса к /auth/me: без заголовка, с токеном, с испорченной последней буквой токена. Спросите: «почему без try/catch был бы 500?» (ошибка библиотеки не HttpException). Подключение: providers: [{ provide: APP_GUARD, useClass: JwtGuard }] в AuthModule.' },
      { optional: true, self: 'Пять запросов через охранник по шагам: вход, запрос без токена, с токеном, с подделанным токеном и с истёкшим. Слева подсвечены строки охранника, которые решают судьбу запроса, справа запрос, токен и ответ.\n\nПеред каждым шагом угадайте ответ сервера.', type: 'jwt', id: 'path', tag: 'по шагам', section: 'Охранник', title: 'Пять запросов <em>через охранник</em>', lead: 'Перед шагом угадайте: пустит или 401?', minutes: 2, steps: P.length, notes: 'Перед каждым шагом спросите: «пустит или 401? какая строка решит?» Главное: в каждом запросе сервер проверяет только подпись и срок, в базу за паролем не ходит.' },
      { self: 'Попробуйте сами: допишите охранник. Токен приходит в заголовке Authorization после слова Bearer, его подпись и срок нужно проверить.', type: 'try', tag: 'пропуски', section: 'Охранник', title: 'Допишите <em>охранник</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// заголовок запроса:\n// Authorization: Bearer eyJ…\n// проверить подпись и срок,\n// иначе 401']], file: 'jwt.guard.ts', task: 'Что вписать вместо каждого ___?',
        how: 'const [type, token] = (req.headers.___ ?? "").split(" ");\nif (type !== "___" || !token)\n  throw new UnauthorizedException("Нужен токен");\ntry {\n  req.user = await this.jwt.___(token);\n} catch {\n  throw new UnauthorizedException("Токен недействителен");\n}',
        answer: 'const [type, token] = (req.headers.authorization ?? "").split(" ");\nif (type !== "Bearer" || !token)\n  throw new UnauthorizedException("Нужен токен");\ntry {\n  req.user = await this.jwt.verifyAsync(token);\n} catch {\n  throw new UnauthorizedException("Токен недействителен");\n}',
        lines: [['authorization', 'заголовок с токеном; Node хранит имена заголовков маленькими буквами.'], ['Bearer', 'слово перед токеном, через пробел.'], ['verifyAsync', 'проверяет подпись и срок; ошибка уходит в catch, ответ 401.']],
        notes: 'Доп. вопрос: «а если написать jwt.decode?» decode только читает данные и пропустит подделку (это есть в «Почему не так»).' },
      { optional: true, self: 'Проверьте себя: добавили новый маршрут и не поставили на нём ничего. Что ответит запрос без токена?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Охранник', title: 'Новый <em>маршрут</em>', lead: 'Без меток и декораторов.', minutes: 1, file: 'notes.controller.ts',
        code: '// APP_GUARD: JwtGuard для всех\n@Delete("notes/:id")\nremove(@Param("id", ParseIntPipe) id: number) {}\n\n// DELETE /notes/7 без Authorization',
        question: 'Что ответит сервер?', choices: ['401: охранник для всех', '200', '404', '500'], correct: 0,
        explain: 'Охранник стоит на всех маршрутах. Без @Public() новый маршрут закрыт сам: 401.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: охранник стоит, токен проверен. Чем опасен этот код?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Свои записи', title: 'Что <em>не так</em>?', lead: 'Создание заметки.', minutes: 2, file: 'notes.controller.ts',
        code: '@Post("notes")\ncreate(@Body() dto: { text: string; userId: number }) {\n  return this.prisma.note.create({ data: dto });\n}',
        question: 'Чем опасен этот код?', choices: ['Клиент сам пишет userId', 'Нельзя число в body', 'Нужен findMany', 'Ничем: охранник же стоит'], correct: 0,
        explain: 'Охранник проверил токен, но владельца берут из тела. Создать заметку можно от чужого имени. Правильно: userId из токена.',
        notes: 'Голосование до объяснения.' },
      { self: 'Охранник положил данные проверенного токена в req.user. Свой декоратор @CurrentUser() (как @User() из урока 5) достаёт их прямо в параметр метода: user это { sub, email }, его тип TokenUser.\n\nРаньше (разминка) владельца брали из заголовка x-user-id: его пишет клиент и впишет любой id. Теперь id владельца только user.sub: подделать его нельзя, подпись проверена.\n\nОдну запись ищем сразу с условием владельца: findFirst({ where: { id, userId: user.sub } }). Чужая заметка не найдётся: ответ 404, и никто не узнает, что такая запись есть. В практике удаление сделано иначе: заметку нашли по id, владелец не тот, ответ 403 «Чужая заметка».',
        id: 'owner', focus: [[1, 3], [5, 11], [13, 14]], type: 'theory', tag: 'тема 4 из 5', section: 'Свои записи', title: 'Только <em>свои</em>',
        lead: 'Владелец только из токена.', minutes: 3, file: 'current-user.decorator.ts · notes.controller.ts',
        code: `// current-user.decorator.ts: отдаёт req.user, его положил JwtGuard
export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest().user);

// ✗ было: id пишет клиент, впишет и чужой
@Get() list(@Headers("x-user-id") userId: string) {}

// ✓ стало: id из проверенного токена
@Get() list(@CurrentUser() user: TokenUser) {
  return this.prisma.note.findMany({ where: { userId: user.sub } });
}

// одна заметка: ищем вместе с владельцем, чужая даст null
this.prisma.note.findFirst({ where: { id, userId: user.sub } });`,
        items: [['@CurrentUser()', 'Отдаёт req.user из охранника.', 'param decorator — декоратор параметра'], ['user.sub', 'id владельца из токена.', 'owner — владелец'], ['Чужое', 'Ищем с userId: чужая не найдётся.', 'IDOR — доступ к чужому по id']],
        notes: 'IDOR (чужой объект по id) самая частая дыра в API, о ней спрашивают на собеседованиях. Спросите: «что вернёт findFirst, если заметка 7 чужая?» (null, значит 404 или 403). TokenUser в практике: type TokenUser = { sub: number; email: string }.' },
      { self: 'Попробуйте сами: список заметок только своих.', type: 'try', tag: 'пропуски', section: 'Свои записи', title: 'Только <em>мои</em>',
        lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /notes\n// только заметки того,\n// кто пришёл с токеном']], file: 'notes.controller.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '@Get()\nlist(@___() user: TokenUser) {\n  return this.prisma.note.findMany({\n    where: { userId: user.___ } });\n}',
        answer: '@Get()\nlist(@CurrentUser() user: TokenUser) {\n  return this.prisma.note.findMany({\n    where: { userId: user.sub } });\n}',
        lines: [['@CurrentUser()', 'кто пришёл: из токена.'], ['user.sub', 'id пользователя в токене.']],
        notes: 'Доп. вопрос: «а открыть одну чужую заметку по id?» findFirst с id и userId: не нашли, 404.' },
      { self: 'Проверьте себя до объяснения: токен живёт 15 минут, а пользователь пишет заметку час. Что делать?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Refresh', title: '15 минут <em>прошли</em>', lead: 'Токен истёк.', minutes: 2, file: 'запросы',
        code: '// accessToken выдан в 10:00, exp: 10:15\n// 10:16: POST /notes\n// 401 «Токен истёк»', question: 'Что делать?',
        choices: ['Обновить пару через refresh', 'Сделать токен на год', 'Просить пароль каждые 15 минут', 'Убрать срок'], correct: 0,
        explain: 'Долгий access опасен: его не отозвать до конца срока. Поэтому access короткий, а для обновления есть долгий refresh, который хранится в базе.',
        notes: 'Голосование до объяснения.' },
      { self: 'access (JWT) отозвать нельзя: сервер не хранит выданные токены, он только проверяет подпись. Поэтому access живёт 15 минут. Чтобы не вводить пароль каждые 15 минут, при входе выдают второй токен, refresh: случайную строку на 7 дней.\n\nrefresh хранят в базе, в таблице RefreshToken, и только хэш sha256: утечёт база, строку по хэшу не восстановить. bcrypt тут не нужен: 32 случайных байта перебором не подобрать.\n\nPOST /auth/refresh: нашли строку по хэшу и сразу удалили. Срок вышел (expiresAt уже прошёл): 401 «Сессия истекла». Иначе выдаём новую пару (issueTokens, как при входе). Старый refresh второй раз уже не найдётся: это ротация. Выход удаляет строку этого входа, смена пароля все строки пользователя.',
        id: 'refresh', focus: [[2, 3], [4, 6], [8, 14]], type: 'theory', tag: 'тема 5 из 5', section: 'Refresh', title: 'Refresh: <em>второй токен</em>',
        lead: 'Без пароля каждые 15 минут.', minutes: 3, file: 'auth.service.ts',
        code: `const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");
// вход: кроме access выдаём refresh, случайную строку на 7 дней
const refreshToken = randomBytes(32).toString("base64url");
await this.prisma.refreshToken.create({ data: {
  userId: user.id, tokenHash: sha256(refreshToken),   // в базе только хэш
  expiresAt: new Date(Date.now() + 7 * 24 * 3600 * 1000) } });

// POST /auth/refresh: нашли → удалили → выдали новую пару
const row = await this.prisma.refreshToken.findUnique({
  where: { tokenHash: sha256(dto.refreshToken) } });
if (!row) throw new UnauthorizedException("Сессия не найдена");
await this.prisma.refreshToken.delete({ where: { id: row.id } });
if (row.expiresAt < new Date()) throw new UnauthorizedException("Сессия истекла");
return this.issueTokens(row.userId);   // новый access + новый refresh`,
        items: [['Два токена', 'access 15 минут, refresh 7 дней.', 'refresh — токен обновления'], ['Хэш в базе', 'Утечёт база: строку не восстановить.', 'sha256 — быстрый хэш'], ['Ротация', 'Использованный refresh удаляем.', 'rotation — замена на новый']],
        notes: 'Спросите: «украли access, что делать?» Ждать до 15 минут: его не отозвать. «Украли refresh?» Выйти или сменить пароль: строку удалят. randomBytes и createHash из node:crypto, ставить ничего не нужно. Всё это делают в домашнем задании.' },
      { self: 'Проверьте себя: refresh украли, и он пришёл второй раз, уже после обновления. Что ответит сервер?', type: 'quiz', vote: true, tag: 'проверка',
        section: 'Refresh', title: 'Тот же <em>refresh</em>', lead: 'Второй раз после обновления.', minutes: 1, file: 'запросы',
        code: '// 10:20 POST /auth/refresh { "kQ9…" } → новая пара\n// 10:25 POST /auth/refresh { "kQ9…" }  // тот же', question: 'Что ответит сервер?',
        choices: ['401: строку уже удалили', 'Новую пару', '200 без токенов', '500'], correct: 0,
        explain: 'При обновлении строку удалили: старый refresh больше не найдётся. Это и есть ротация.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры во входе с токеном.', minutes: 3,
        notes: 'Каждая встречается в учебных и настоящих проектах.' },
      { type: 'type', project: 'Рейс на Марс', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Рейс на Марс»</em>', lead: 'Билет на ракету с подписью сервера: зайца и подделку охрана не пустит.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать: на http://localhost:3000 откроется ракета, где друзья покупают билеты, садятся у окон и пробуют билет подделать.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. После второго шага спросите: «почему Хитреца с поддельным билетом ещё пускают?» Слово Bearer и билет на месте, а подпись пока никто не проверил. После пятого: «у Бекзата билет настоящий. Почему 403, а не 401?» Сервер знает, кто он, но окно чужое.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале один раз: npm install, потом первая миграция из шага 1: npm run db:migrate -- --name init. После каждого шага проверяйте себя: npm run check:api, сервер он поднимет сам.\n\nВ классе успевают шаг 1 и начало шага 2. Остальное доделайте дома.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>токен вместо пароля</em>',
        lead: 'JwtModule, токен при входе, глобальный охранник, @Public, @CurrentUser, заметки владельца.', minutes: 20,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: личный дневник. Записи с владельцем, чужие дают 404, счётчик записей в профиле.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>личный дневник</em>',
        lead: 'Записи с владельцем, чужие дают 404, счётчик в профиле.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в практику урока можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Пароль в токене', problem: 'В токен положили пароль пользователя.', ask: 'Кто может прочитать данные токена?', bad: 'this.jwt.signAsync({\n  sub: user.id, password: dto.password });', good: 'this.jwt.signAsync({\n  sub: user.id, email: user.email });', why: 'Данные токена читает любой: это base64url, а не шифр.' },
      { title: '500 вместо 401', problem: 'С испорченным токеном сервер отвечает 500, а не 401.', ask: 'Кто ловит ошибку verifyAsync?', bad: 'req.user = await this.jwt.verifyAsync(token);\n// подпись не сошлась: 500', good: 'try {\n  req.user = await this.jwt.verifyAsync(token);\n} catch {\n  throw new UnauthorizedException("Токен недействителен");\n}', why: 'Ошибка библиотеки не HttpException, и Nest отвечает 500. Ловим её и бросаем 401.' },
      { title: 'Вход закрыт', problem: 'Включили JwtGuard для всех, и войти больше невозможно: 401 «Нужен токен».', ask: 'Каким должен быть маршрут входа?', bad: '// APP_GUARD есть, а @Public забыли\n@Post("auth/login") login() {}\n// 401 «Нужен токен»', good: '@Public() @Post("auth/login") login() {}', why: 'Токен выдают при входе, поэтому сам вход должен быть открыт.' },
      { title: 'decode вместо verify', problem: 'Поддельный токен проходит проверку.', ask: 'Чем decode отличается от verifyAsync?', bad: 'req.user = this.jwt.decode(token);', good: 'req.user = await this.jwt.verifyAsync(token);', why: 'decode только читает данные и подделку не заметит. verifyAsync проверяет подпись и срок.' },
      { title: 'Владелец из тела', problem: 'Хотели создать заметку для текущего пользователя, а владелец берётся из тела запроса.', ask: 'Откуда брать владельца?', bad: 'create(@Body() dto) {\n  return this.prisma.note.create({ data: dto });\n} // dto.userId', good: 'create(@CurrentUser() user, @Body() dto) {\n  return this.prisma.note.create({\n    data: { ...dto, userId: user.sub } });\n}', why: 'Тело пишет клиент. Владелец только из проверенного токена.' },
      { title: 'Вечный токен', problem: 'Украденный токен работает бесконечно.', ask: 'Чего не хватает при выпуске токена?', bad: 'signOptions: {}   // без expiresIn', good: 'signOptions: { expiresIn: "15m" }', why: 'Токен без срока работает всегда, а отозвать его нельзя. access живёт 15 минут.' },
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
          ['Итог', 'check:api', '15 строк'],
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
      ['Предъявитель', 'Bearer', '«бэарер»', 'Authorization: Bearer …'],
      ['Охранник', 'guard', '«гард»', 'JwtGuard'],
      ['Срок действия', 'expiration', '«экспирейшн»', 'exp, expiresIn'],
      ['Токен доступа', 'access token', '«аксес»', '15 минут'],
      ['Токен обновления', 'refresh token', '«рефреш»', '7 дней, в базе'],
      ['Ротация', 'rotation', '«ротейшн»', 'старый refresh удаляем'],
      ['Отзыв', 'revoke', '«ривоук»', 'выход, смена пароля'],
      ['Чужой объект по id', 'IDOR', '«ай-дор»', 'userId из тела запроса'],
    ],

    summary: [
      ['Токен', 'JWT', ['Три части: header.payload.signature.', 'Payload читают все: без секретов.', 'Подделать без секрета нельзя.']],
      ['Выдать', 'signAsync', ['`JwtModule.register({ secret, expiresIn })`.', '`signAsync({ sub, email })` после compare.', 'Секрет из .env.']],
      ['Проверить', 'JwtGuard', ['`Authorization: Bearer <токен>`.', '`verifyAsync`: подпись и срок.', 'Ошибка в `catch` → 401.']],
      ['Для всех', 'APP_GUARD', ['`APP_GUARD`: закрыто всё сразу.', '`@Public()`: вход, регистрация, health.', '`@CurrentUser()` → `{ sub, email }`.']],
      ['Владелец', 'owner', ['userId только из `user.sub`.', 'Чужое → 403 или 404.', '`findFirst({ where: { id, userId } })`.']],
      ['Сессии', 'refresh', ['access 15 мин + refresh 7 дней.', 'refresh в базе хэшем, ротация.', 'Выход и смена пароля удаляют.']],
    ],
    exceptions: [
      'Данные токена видны всем: пароли и секреты внутрь не кладём.',
      'Секрет только в .env: кто знает секрет, выпускает токены за любого.',
      'С глобальным охранником вход и регистрация помечены @Public().',
      'decode не проверяет подпись, проверяет только verifyAsync.',
      'Заголовок: слово Bearer, пробел и токен.',
      'Владельца берём из токена, не из тела, адреса или заголовков.',
      'access нельзя отозвать до конца срока, поэтому он живёт 15 минут.',
      'refresh хранится в базе хэшем, после использования удаляется.',
      'Смена пароля удаляет все refresh пользователя.',
      'Nest сам не читает .env: process.loadEnvFile до загрузки модулей.',
    ],
  };
})();
