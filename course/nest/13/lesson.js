/* NestJS #13. Роли и права доступа
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (ключи в гостинице), у каждой темы вопрос до объяснения и действие после.
   Свой вид «три проверки» в теме RolesGuard. Задания прежние. */
(() => {
  const CODE = '@Roles("admin")                  // метка на классе\n@Controller("admin/users")\nexport class AdminController { … }\n\n// RolesGuard — идёт ПОСЛЕ JwtGuard\ncanActivate(ctx) {\n  const need = this.reflector\n    .getAllAndOverride(ROLES, [handler, cls]);\n  if (!need) return true;          // метки нет\n  const { role } = req.user;       // из токена\n  if (!need.includes(role))\n    throw new ForbiddenException(\n      "Нужна роль: " + need.join(" или "));\n  return true;\n}';
  // таблица прав: [действие, user, admin]
  const M = [['свои заметки', '✓', '✓'], ['удалить чужую заметку', '✗', '✓'], ['список пользователей', '✗', '✓'], ['сменить роль', '✗', '✓']];
  // gates: [JwtGuard, RolesGuard, сервис] — 'ok' | 'bad' | 'skip' | '' (не дошли); hl: [строка, колонка] в таблице
  const P = [
    { line: [], req: 'GET /admin/users', who: 'без токена', gates: [['нет токена', 'bad'], ['', ''], ['', '']], hl: [2, 0], res: '401 · Нужен токен', err: true, say: 'Первым стоит JwtGuard: «кто вы?». Нет токена — до проверки роли даже не доходим.', term: '401 Unauthorized' },
    { line: [7, 8, 10, 11, 12, 13], req: 'GET /admin/users', who: 'Айпери · user', gates: [['токен ✓', 'ok'], ['нужна admin ✗', 'bad'], ['', '']], hl: [2, 1], res: '403 · Нужна роль: admin', err: true, say: 'Кто вы — известно. Но на классе метка @Roles("admin"), а у Айпери роль user. Значит «нельзя» — это 403.', term: '403 Forbidden' },
    { line: [1, 10, 11, 14], req: 'GET /admin/users', who: 'Админ · admin', gates: [['токен ✓', 'ok'], ['admin ✓', 'ok'], ['не нужен', 'skip']], hl: [2, 2], res: '200 · 3 шт. · admin, user, user', say: 'Роль совпала — пускаем. Метка на классе действует на все маршруты контроллера.', term: 'RBAC' },
    { line: [9], req: 'GET /notes', who: 'Айпери · user', gates: [['токен ✓', 'ok'], ['метки нет → пускаем', 'skip'], ['свои: userId = sub', 'ok']], hl: [0, 1], res: '200 · заметки Айпери', say: 'На заметках метки @Roles нет — RolesGuard пропускает всех, кто вошёл. А «чьи» — решает сервис по user.sub.', term: 'metadata' },
    { line: [9], req: 'DELETE /notes/1', who: 'Бекзат · user', gates: [['токен ✓', 'ok'], ['метки нет → пускаем', 'skip'], ['заметка Айпери ✗', 'bad']], hl: [1, 1], res: '403 · Чужая заметка', err: true, say: 'Роль у Бекзата та же, что у Айпери. @Roles тут не поможет — нужна проверка ВЛАДЕЛЬЦА в сервисе.', term: 'ownership' },
    { line: [9], req: 'DELETE /notes/1', who: 'Админ · admin', gates: [['токен ✓', 'ok'], ['метки нет → пускаем', 'skip'], ['не владелец, но admin ✓', 'ok']], hl: [1, 2], res: '204 · заметка удалена', say: 'Политика: удалить может владелец ИЛИ админ. Это одно условие в сервисе: note.userId === user.sub || user.role === "admin".', term: 'policy' },
    { line: [10, 11], req: 'GET /admin/users  (Бекзата повысили)', who: 'Бекзат · user  (старый токен)', gates: [['токен ✓', 'ok'], ['в токене user ✗', 'bad'], ['', '']], hl: [2, 1], res: '403 — в токене ещё user', err: true, say: 'В базе Бекзат уже admin, а в токене — старая роль. Поможет новый вход. Или охранник читает роль из базы на каждый запрос — это ДЗ.', term: 'stale token' },
  ];
  const NAMES = ['JwtGuard', 'RolesGuard', 'сервис'], ASK = ['кто вы?', 'какая роль?', 'чьё это?'];

  window.LESSON = {
    track: 'nest', n: 13, title: 'Роли и права доступа', standard: 2,
    methods: ['SetMetadata', 'Reflector.getAllAndOverride', 'APP_GUARD', 'ForbiddenException', 'UnauthorizedException', 'IsIn', 'upsert', 'BadRequestException', 'count'],
    materials: {
      joint: { title: 'Практика: роли и админка', files: ['src/TASK.ts', 'src/auth/auth.module.ts', 'src/notes/notes.module.ts', 'src/seed.ts', 'prisma/schema.prisma', 'package.json'] },
      solo: { title: 'Дополнительно: блог с модерацией', files: ['src/TASK.ts', 'src/auth/roles.guard.ts', 'src/app.module.ts', 'prisma/schema.prisma', 'package.json'] },
      homework: { title: 'Домашнее задание: админка и пользователи', files: ['src/TASK.ts', 'src/auth/jwt.guard.ts', 'src/admin/admin.module.ts', 'prisma/schema.prisma', 'package.json'] },
    },
    platform: {
      homework: `«Админка и пользователи»

Админка для приложения заметок: охранник берёт роль из базы на каждый запрос (права меняются сразу, без нового входа), админ не может менять роль, блокировать и удалять самого себя, блокировка пользователя (вторая миграция) закрывает ему и вход, и старые токены, удаление пользователя вместе с заметками и статистика в одной транзакции.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Миграция: npm run db:migrate -- --name init (шаг 1), потом -- --name ban (шаг 3).
4. Проверка: npm run check:api (пересоздаёт базу) — сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check — 0 ошибок.

Что нужно сделать (4 шага):
• роль из базы в JwtGuard;
• защита от действий над собой;
• блокировка: миграция ban, 403 при входе и по старому токену;
• удаление пользователя и статистика.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      goals: [
        // третье значение — главное по теме одной строкой: его учитель открывает в итоге урока (docs/STANDARD.md §2.6.3)
        ['Хранить роль в базе', 'role', '`role @default("user")`: первого админа создаёт сид, роль в токене'],
        ['Закрыть маршрут ролью', 'guard', '`@Roles("admin")` и `RolesGuard` после `JwtGuard` через `APP_GUARD`'],
        ['Выбрать между 401 и 403', 'status', '401 «кто вы?» без токена, 403 «нельзя» при не той роли'],
        ['Пускать владельца или админа', 'owner', '`@Roles` не знает, чья запись: владельца проверяет сервис'],
        ['Брать свежую роль из базы', 'fresh', 'Токен помнит роль при входе; бан и новая роль сразу только из базы'],
      ],
    },
    end: {
      next: 'NestJS #14: связка React и NestJS.',
    },

    // «Без кода» (шаблон движка scene): ресепшн узнаёт, кто вы; ключ по роли; карта гостя открывает только его номер; это три проверки в Nest
    scene: { main: { steps: [{ art: 'form', label: 'Ресепшн', title: 'РЕСЕПШН', rows: [['Гость', 'Айпери'], ['Документ', 'проверен ✓']], edit: 2, say: 'На ресепшн сначала узнают, кто вы. Без документа дальше не пустят.' }, { art: 'board', label: 'Ключи по роли', screen: true, title: 'КАРТА-КЛЮЧ', rows: [['Гость', 'свой номер'], ['Горничная', 'весь этаж'], ['Менеджер', 'все двери']], say: 'Карта-ключ у каждого своя по роли: гостю свой номер, горничной весь этаж, менеджеру все двери.' }, { art: 'cells', label: 'Свой номер', title: 'ЭТАЖ 1', items: ['101', '102', '103'], mark: 1, nums: false, say: 'Но и карта гостя открывает только его номер: чей номер, решает замок, а не слово «гость».' }, { art: 'editor', label: 'NestJS', ok: true, lines: ['@Roles("admin")', 'note.userId === user.sub'], bad: [2, 0, 24], tip: 'чья это запись?', say: 'В Nest три вопроса: JwtGuard узнаёт, кто вы, RolesGuard проверяет роль, а сервис решает, ваша ли запись.' }], sum: 'Три вопроса: кто вы, какая роль и ваша ли это запись.', term: 'authorization — авторизация' } },

    views: {
      // Три проверки: JwtGuard → RolesGuard → сервис + таблица прав
      roles(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[i];
        const gates = t.gates.map(([v, c], k) => '<div class="rl-gate ' + (c || 'idle') + '"><span>' + NAMES[k] + '</span><em>' + ASK[k] + '</em><b>' + h.esc(v || '—') + '</b></div>').join('<i class="rl-arrow">→</i>');
        const rows = M.map((r, ri) => '<tr><td>' + h.esc(r[0]) + '</td>' + [1, 2].map((ci) => '<td class="' + (r[ci] === '✓' ? 'yes' : 'no') + (t.hl[0] === ri && t.hl[1] === ci ? ' hl' : '') + '"><i>' + r[ci] + '</i></td>').join('') + '</tr>').join('');
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>roles.guard.ts</span><span>ШАГ ' + (i + 1) + ' / ' + P.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'roles.guard.ts' }) + h.stepButtons(i, P.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="jt-req"><span class="caps">запрос</span><b>' + h.esc(t.req) + '</b></div><div class="jt-req"><span class="caps">кто</span><b>' + h.esc(t.who) + '</b></div>'
          + '<div class="rl-gates">' + gates + '</div>'
          + '<div class="db-table rl-matrix"><span class="caps">кому что можно</span><table><thead><tr><th>действие</th><th>user</th><th>admin</th></tr></thead><tbody>' + rows + '</tbody></table></div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">итог</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    slides: [
      { self: 'Тема урока: роли и права. Роль хранится в базе, маршрут закрывают ролью, 401 и 403 значат разное, владельца проверяет сервис, а свежую роль берут из базы.\n\nНа обложке пять умений: в конце урока проверьте по ним себя.',
        type: 'cover', section: 'Начало', minutes: 1,
        notes: 'Прочитайте вслух пять пунктов. Главная мысль: три вопроса к каждому запросу: кто вы, какая роль, ваше ли это.' },
      { self: 'Разминка по уроку NestJS #12: метка @Public это просто данные на методе, охранник читает её через Reflector.\n\nСегодня так же сделаем метку @Roles.',
        type: 'quiz', vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>@Public</em>', lead: 'Урок NestJS #12: метка и охранник.',
        minutes: 2,
        code: 'export const Public = () => SetMetadata(IS_PUBLIC, true);\n\n// в JwtGuard\nconst open = this.reflector.getAllAndOverride(IS_PUBLIC,\n  [ctx.getHandler(), ctx.getClass()]);',
        question: 'Кто читает метку @Public?', choices: ['Reflector в охраннике', 'Контроллер', 'Prisma', 'Клиент'], correct: 0,
        explain: 'Метка это данные на методе или классе. Охранник читает её через Reflector и решает, пускать ли.', notes: 'Голосование.' },
      { self: 'Разминка по уроку NestJS #12: владельца берём только из проверенного токена, user.sub.\n\nСегодня к владельцу добавится роль.', type: 'quiz',
        vote: true, tag: 'разминка', section: 'Разминка', title: 'Вспомним <em>владельца</em>', lead: 'Урок NestJS #12: только свои.', minutes: 2,
        code: '@Get() list(@CurrentUser() user: TokenUser) {\n  return this.prisma.note.findMany({\n    where: { userId: ??? } });\n}',
        question: 'Что подставить вместо ???', choices: ['user.sub', 'req.body.userId', 'заголовок x-user-id', 'req.params.userId'], correct: 0,
        explain: 'Владелец только из проверенного токена: user.sub. Всё, что пишет клиент, можно подделать.', notes: 'Голосование.' },
      { self: 'Права доступа похожи на ключи в гостинице. Сначала на ресепшн узнают, кто вы. Потом карта-ключ по роли: гостю свой номер, горничной этаж, менеджеру все двери. И даже карта гостя открывает только его номер.\n\nЛистайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Права доступа: <em>ключи в гостинице</em>',
        lead: 'Кто вы, какая роль, чей номер.', minutes: 2, notes: 'Без кода. Спросите: «откроет ли карта гостя соседний номер?»' },
      { self: 'Проверьте себя до объяснения: нужна админка для заметок. Какой способ узнать админа надёжный?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Роль', title: 'Как узнать <em>админа</em>?', lead: 'Три варианта.', minutes: 2,
        code: '// вариант А\nif (user.email.includes("admin")) …\n// вариант Б\nif (req.headers["x-admin"] === "true") …\n// вариант В\nif (user.role === "admin") …   // поле в базе',
        question: 'Какой вариант надёжный?', choices: ['В: роль хранится в базе', 'А: email с admin', 'Б: заголовок x-admin', 'Все одинаковые'], correct: 0,
        explain: 'Email «admin@…» зарегистрирует кто угодно, заголовок подделает кто угодно. Роль это поле в базе, которое пользователь сам не меняет.',
        notes: 'Голосование до объяснения. Пусть группа «взломает» А и Б за минуту.' },
      { self: 'Роль это поле в базе: по умолчанию user. Регистрация роль не принимает: первого админа создаёт сид, остальных повышает админ.\n\nПри входе роль кладут в токен рядом с sub: охраннику не нужно идти в базу.',
        id: 'role', focus: [[3, 3], [6, 9], [11, 12]], type: 'theory', tag: 'тема 1 из 5', section: 'Роль', title: 'Роль: <em>поле в базе</em>',
        lead: 'Ставит сид или другой админ, не регистрация.', minutes: 2, file: 'schema.prisma · seed.ts',
        code: 'model User {\n  …\n  role String @default("user")   // "user" | "admin"\n}\n\n// seed.ts: первый админ\nprisma.user.upsert({\n  where: { email: "admin@metalabs.kg" }, update: {},\n  create: { …, role: "admin" } });\n\n// вход: роль в токен\nsignAsync({ sub: user.id, email, role: user.role })',
        items: [['@default', 'Каждый новый: обычный user.', 'default — по умолчанию'], ['Сид', 'Первого админа создаёт сид.', 'seed — начальные данные'], ['В токене', 'Охраннику не нужна база.', 'claims — данные токена']],
        notes: 'SQLite в Prisma не поддерживает enum: храним строку, проверяем @IsIn.' },
      { self: 'Проверьте себя: чем опасен этот DTO регистрации?', type: 'quiz', vote: true, tag: 'проверка', section: 'Роль', title: 'Что <em>не так</em>?',
        lead: 'Регистрация.', minutes: 2,
        code: 'export class RegisterDto {\n  @IsEmail() email: string;\n  @IsString() password: string;\n  @IsOptional() @IsString() role?: string;\n}\n// create({ data: { ...dto, passwordHash } })',
        question: 'Чем опасен этот код?', choices: ['Любой пришлёт role: "admin"', 'IsOptional не работает', 'Пароль не захэшируется', 'Ничем'], correct: 0,
        explain: 'Поля, которые решают права, от клиента не принимают. role ставит только сид или админ своим маршрутом.',
        notes: 'Голосование. Это называют mass assignment: частая дыра.' },
      { self: 'Проверьте себя до объяснения: охранников поставили в таком порядке. Что сломается?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'RolesGuard', title: 'Порядок <em>охранников</em>', lead: 'RolesGuard первым.', minutes: 2,
        code: 'providers: [\n  { provide: APP_GUARD, useClass: RolesGuard },\n  { provide: APP_GUARD, useClass: JwtGuard },\n]', question: 'Что сломается?',
        choices: ['RolesGuard не знает user', 'Ничего', 'JwtGuard не сработает', 'Ошибка компиляции'], correct: 0,
        explain: 'Охранники идут по порядку. req.user кладёт JwtGuard, поэтому он первый, а RolesGuard второй.', notes: 'Голосование до объяснения.' },
      { self: '@Roles это метка, как @Public: SetMetadata со списком ролей. RolesGuard читает её через Reflector: метки нет, пускаем; есть, сравниваем с ролью из токена.\n\nОба охранника для всех через APP_GUARD, и порядок важен: сначала JwtGuard (кто вы), потом RolesGuard (можно ли).',
        id: 'guard', focus: [[1, 2], [5, 7], [9, 10]], type: 'theory', tag: 'тема 2 из 5', section: 'RolesGuard', title: '@Roles и <em>RolesGuard</em>',
        lead: 'Метка и второй охранник.', minutes: 2, file: 'roles.decorator.ts · auth.module.ts',
        code: 'export const Roles = (...roles: string[]) =>\n  SetMetadata(ROLES, roles);\n\n// AuthModule: порядок важен!\nproviders: [\n  { provide: APP_GUARD, useClass: JwtGuard },   // кто\n  { provide: APP_GUARD, useClass: RolesGuard }, // можно\n]\n\n@Roles("moderator", "admin")   // любая из ролей\n@Post(":id/hide") hide() {}',
        items: [['SetMetadata', 'Как @Public: просто метка.', 'metadata — метка'], ['Порядок', 'Сначала JwtGuard, потом RolesGuard.', 'guard order — порядок'], ['Несколько ролей', 'Пускает любую из списка.', 'roles — роли']],
        notes: 'Сравните с @Public из урока 12: та же механика.' },
      { self: 'Пройдите по шагам три проверки: без токена, обычный пользователь и админ в админке, свои заметки, чужая заметка у пользователя и у админа, старый токен после повышения.', type: 'roles', tag: 'три проверки', section: 'RolesGuard', title: 'Три <em>проверки</em>', lead: 'Нажимайте «Следующий шаг»: кто вы → какая роль → чьё это.', minutes: 2, steps: P.length, notes: 'Главное: 401 и 403 — разные вопросы. Владельца проверяет сервис, не @Roles.' },
      { self: 'Попробуйте сами: закройте маршрут ролью и допишите проверку в RolesGuard.', type: 'try', tag: 'пропуски', section: 'RolesGuard',
        title: 'Только <em>админ</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /admin/users: только admin\n// маршрут без метки: всем,\n// кто вошёл']], file: 'admin.controller.ts · roles.guard.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '@___("admin")\n@Get("admin/users")\nlist() {}\n\n// в RolesGuard\nconst need = this.reflector.getAllAndOverride(ROLES,\n  [ctx.getHandler(), ctx.getClass()]);\nif (!need) return true;           // метки нет: пускаем\nreturn need.includes(req.user.___);',
        answer: '@Roles("admin")\n@Get("admin/users")\nlist() {}\n\n// в RolesGuard\nconst need = this.reflector.getAllAndOverride(ROLES,\n  [ctx.getHandler(), ctx.getClass()]);\nif (!need) return true;           // метки нет: пускаем\nreturn need.includes(req.user.role);',
        lines: [['@Roles("admin")', 'метка на маршруте.'], ['req.user.role', 'роль из токена.']],
        notes: 'Доп. вопрос: «а вернуть false?» Nest ответит 403 сам. Своё сообщение: throw new ForbiddenException(…).' },
      { self: 'Проверьте себя до объяснения: у Айпери верный токен, но роль user, и она идёт в админку. Какой код ответа?', type: 'quiz', vote: true,
        tag: 'как думаете', section: '401 и 403', title: 'Не та <em>роль</em>', lead: 'Токен верный, роль user.', minutes: 2,
        code: '// Айпери: токен верный, role: "user"\nGET /admin/users\n// @Roles("admin")', question: 'Какой код ответа?',
        choices: ['403: знаем, кто вы, но нельзя', '401', '404', '500'], correct: 0,
        explain: '401 значит «кто вы?», а Айпери мы узнали. 403 значит «знаем, кто вы, но нельзя».', notes: 'Голосование до объяснения.' },
      { self: '401 Unauthorized: «кто вы?». Нет токена, подпись не та, срок вышел. Это аутентификация: проверить, кто пришёл.\n\n403 Forbidden: «вы известны, но нельзя». Не та роль, чужая запись, блокировка. Это авторизация: решить, что ему можно.\n\nФронтенд по 401 отправит на вход, по 403 покажет «нет доступа».',
        id: 'status', focus: [[1, 3], [5, 7], [9, 9]], type: 'theory', tag: 'тема 3 из 5', section: '401 и 403', title: '401 или <em>403</em>?',
        lead: 'Аутентификация и авторизация.', minutes: 2, file: 'коды ответа',
        code: '// 401 Unauthorized: «кто вы?»\n//   нет токена, подпись не та, срок вышел\nthrow new UnauthorizedException("Нужен токен");\n\n// 403 Forbidden: «вы известны, но нельзя»\n//   не та роль, чужая запись, блокировка\nthrow new ForbiddenException("Нужна роль: admin");\n\n// 404: когда секрет даже то, что запись есть',
        items: [['Аутентификация', 'Проверить, кто пришёл: 401.', 'authentication — кто вы'], ['Авторизация', 'Решить, что можно: 403.', 'authorization — что можно'], ['Фронтенд', '401 на вход, 403 «нет доступа».', 'UX — интерфейс']],
        notes: 'Фронтенд по 401 отправит на страницу входа: это урок 15.' },
      { self: 'Проверьте себя: токен истёк, а запрос идёт в админку. Какой код?', type: 'quiz', vote: true, tag: 'проверка', section: '401 и 403',
        title: 'Токен <em>истёк</em>', lead: 'Админ со старым токеном.', minutes: 2, code: '// accessToken админа: exp 10:15\n// 10:16 GET /admin/users',
        question: 'Какой код ответа?', choices: ['401: токен не годится', '403', '404', '200'], correct: 0,
        explain: 'Токен истёк, и сервер больше не знает, кто пришёл: 401, даже у админа. Фронтенд отправит на вход или обновит токен.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: Бекзат (user) удаляет заметку Айпери. @Roles на маршруте нет. Кто его остановит?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Владелец', title: 'Чужая <em>заметка</em>', lead: 'Бекзат удаляет заметку Айпери.', minutes: 2,
        code: '// Бекзат: role "user", токен верный\nDELETE /notes/1      // заметка Айпери\n// @Roles на маршруте нет', question: 'Кто остановит Бекзата?',
        choices: ['Сервис: проверка владельца', 'RolesGuard', 'JwtGuard', 'Никто, так можно'], correct: 0,
        explain: 'Роль у Бекзата и Айпери одна: user. @Roles их не отличит. Чья запись, проверяет сервис.', notes: 'Голосование до объяснения.' },
      { self: '@Roles не знает, чья запись: роль одинаковая у всех user. Владельца проверяет сервис: сравнивает userId записи с user.sub.\n\nПолитика «владелец или админ» это одно условие: не владелец и не админ, значит 403.',
        id: 'owner', focus: [[1, 2], [5, 6], [7, 8]], type: 'theory', tag: 'тема 4 из 5', section: 'Владелец', title: 'Роль или <em>владелец</em>',
        lead: '@Roles не знает, чья запись.', minutes: 2, file: 'notes.service.ts',
        code: '// роль: метка на маршруте\n@Roles("admin") @Delete("users/:id") …\n\n// владелец: проверка в сервисе\nconst note = await prisma.note.findUnique(…);\nconst mine = note.userId === user.sub;\nif (!mine && user.role !== "admin")\n  throw new ForbiddenException("Чужая заметка");',
        items: [['Роль', 'Одна у всех user: не отличит людей.', 'RBAC — доступ по ролям'], ['Владелец', 'userId записи и user.sub.', 'ownership — владение'], ['Политика', 'Владелец или админ: одно условие.', 'policy — политика']],
        notes: 'В больших проектах это называют политиками (например, CASL). Сегодня руками.' },
      { self: 'Попробуйте сами: удалить заметку может владелец или админ.', type: 'try', tag: 'пропуски', section: 'Владелец',
        title: 'Владелец <em>или админ</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// удалить заметку может\n//   её владелец\n//   или admin\n// остальным 403']], file: 'notes.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const mine = note.userId === user.___;\nif (!mine && user.role !== "___")\n  throw new ___Exception("Чужая заметка");',
        answer: 'const mine = note.userId === user.sub;\nif (!mine && user.role !== "admin")\n  throw new ForbiddenException("Чужая заметка");',
        lines: [['user.sub', 'id того, кто пришёл.'], ['"admin"', 'админу можно и чужое.'], ['ForbiddenException', '403: знаем, но нельзя.']],
        notes: 'Доп. вопрос: «а заметки нет совсем?» Сначала 404, потом проверка владельца.' },
      { self: 'Проверьте себя до объяснения: Бекзата повысили до admin, а он ещё со старым токеном. Пустит ли его в админку?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Свежая роль', title: 'Повысили <em>до admin</em>', lead: 'Старый токен.', minutes: 2,
        code: '// 10:00 Бекзат вошёл: role "user" в токене\n// 10:05 админ сделал его admin в базе\n// 10:06 GET /admin/users со старым токеном',
        question: 'Пустит ли в админку?', choices: ['Нет: в токене ещё user', 'Да, сразу', 'Только после выхода', 'Ошибка 500'], correct: 0,
        explain: 'Токен помнит роль на момент входа. Пока токен не обновится, роль старая. Свежую роль берут из базы.', notes: 'Голосование до объяснения.' },
      { self: 'Роль из токена быстрая, но застывает до конца срока токена. Роль из базы свежая: каждый запрос охранник находит пользователя и видит новую роль и блокировку сразу.\n\nЗа это платим одним запросом к базе. Для админок и банов выбирают базу.',
        id: 'fresh', focus: [[1, 2], [4, 6], [7, 8]], type: 'theory', tag: 'тема 5 из 5', section: 'Свежая роль',
        title: 'Роль из <em>токена</em> или <em>из базы</em>', lead: 'Токен помнит то, что было при входе.', minutes: 2, file: 'jwt.guard.ts',
        code: '// токен: быстро, но роль «застывает» на 15 минут\nreq.user = await this.jwt.verifyAsync(token);\n\n// база: в каждом запросе свежая роль и блокировка\nconst user = await prisma.user.findUnique(\n  { where: { id: payload.sub } });\nif (!user) throw new UnauthorizedException(…);\nif (user.banned) throw new ForbiddenException(…);',
        items: [['Токен', 'Без базы, но изменения не сразу.', 'stateless — без состояния'], ['База', 'Плюс запрос, зато бан сразу.', 'fresh check — свежая проверка'], ['Выбор', 'Админки и баны: база.', 'trade-off — выбор']],
        notes: 'Короткий access (15 минут) это компромисс: даже по токену изменения дойдут быстро.' },
      { self: 'Проверьте себя: нарушителя надо заблокировать сразу, а не через 15 минут. Откуда охраннику брать роль и блокировку?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Свежая роль', title: 'Блокировать <em>сразу</em>', lead: 'Не ждать 15 минут.', minutes: 2,
        code: '// админ нажал «Заблокировать»\nprisma.user.update({ where: { id: 7 },\n  data: { banned: true } });\n// следующий запрос пользователя 7?',
        question: 'Откуда брать блокировку?', choices: ['Из базы в каждом запросе', 'Из токена', 'Из заголовка', 'Из тела запроса'], correct: 0,
        explain: 'В токене блокировки нет: он выдан раньше. Сразу её увидит только проверка по базе.', notes: 'Голосование.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры в правах доступа.', minutes: 3, notes: 'Каждая ошибка это настоящая уязвимость.' },
      { type: 'type', tag: 'на время', section: 'Практика', title: 'Печатаем <em>код</em>', lead: 'Код из тем урока: наберите его сами и сравните с прошлым разом.', minutes: 5, self: "Нажмите на код и печатайте прямо по нему, пока идёт время. Ещё не набранное — бледное, набранное верно — ярким цветом, ошибка — красным. Раскладка — английская. Отступы в начале строк можно не ставить. Результат — знаков в минуту: в следующий раз сравните с собой.", notes: 'Выберите время на код (− и +) и нажмите «Старт» — у всех пойдёт время; самим печатать не нужно. Под кодом видно, кто сколько набрал. «Закончить» — остановить раньше, «Следующий код» — дальше. Цель — привычка печатать код быстро, а не соревнование: результат каждый видит только свой.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз), потом npm start. Во втором терминале npm run check:api.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>роли и админка</em>',
        lead: 'Поле role, сид с админом, @Roles, RolesGuard, политика «владелец или админ», смена роли.', minutes: 30,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nПотом пройдите тест урока. Дальше самостоятельная работа и домашнее задание.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное. Потом тест урока.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: блог с модерацией. Три роли: автор правит своё, модератор скрывает, админ удаляет.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>блог с модерацией</em>',
        lead: 'Три роли: автор правит своё, модератор скрывает, админ удаляет.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в практику урока можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Роль из регистрации', problem: 'При регистрации можно прислать role: admin — и стать админом.', ask: 'Откуда должны браться права?', bad: 'create({ data: { ...dto, passwordHash } })\n// dto.role = "admin"', good: '// role нет в RegisterDto\n// whitelist + forbidNonWhitelisted', why: 'Права не принимаем от клиента — только сид или админ.' },
      { title: 'Охранники наоборот', problem: 'Проверка ролей падает: req.user ещё пустой.', ask: 'В каком порядке должны идти охранники?', bad: 'providers: [\n  { provide: APP_GUARD, useClass: RolesGuard },\n  { provide: APP_GUARD, useClass: JwtGuard }]', good: 'providers: [\n  { provide: APP_GUARD, useClass: JwtGuard },\n  { provide: APP_GUARD, useClass: RolesGuard }]', why: 'RolesGuard читает req.user, а его кладёт JwtGuard. Порядок = порядок проверки.' },
      { title: '401 вместо 403', problem: 'Обычный пользователь лезет в админку — и фронтенд отправляет его на вход по кругу.', ask: 'Какой код правильный: 401 или 403?', bad: 'if (!need.includes(role))\n  throw new UnauthorizedException();', good: 'if (!need.includes(role))\n  throw new ForbiddenException("Нужна роль: admin");', why: 'Пользователь известен. 401 отправит фронтенд на вход — по кругу.' },
      { title: 'Владелец через @Roles', problem: 'Любой пользователь может удалить чужую заметку.', ask: 'Кто должен проверять владельца?', bad: '@Roles("user")\n@Delete(":id") remove(@Param("id") id) {\n  return prisma.note.delete({ where: { id } }); }', good: 'if (note.userId !== user.sub && user.role !== "admin")\n  throw new ForbiddenException("Чужая заметка");', why: 'Роль одинакова у всех user. Чья запись — проверяет сервис.' },
      { title: 'Роль из заголовка', problem: 'Админом можно стать, прислав заголовок x-role: admin.', ask: 'Можно ли верить заголовкам клиента?', bad: 'if (req.headers["x-role"] === "admin") …', good: 'if (req.user.role === "admin") …  // из токена/базы', why: 'Заголовки пишет клиент. Роль — только из проверенного источника.' },
      { title: 'Админ разжаловал себя', problem: 'Админ снял права сам с себя — и админов не осталось.', ask: 'Что сервис должен запрещать?', bad: 'setRole(id, role) {\n  return prisma.user.update(…);\n} // и админов не осталось', good: 'if (id === me.sub)\n  throw new BadRequestException("Нельзя менять свою роль");', why: 'Последний админ без прав — и чинить придётся руками в базе.' },
    ],

    practice: {
      joint: {
        title: 'Роли и админка', files: 'src/TASK.ts',
        tasks: [
          ['Поле', 'role', '@default("user")'],
          ['Сид', 'upsert', 'первый админ'],
          ['Токен', 'role внутри', 'НОВОЕ'],
          ['Метка', '@Roles', 'SetMetadata'],
          ['Охрана', 'RolesGuard', '403'],
          ['Политика', 'владелец || admin', '204'],
          ['Роль', 'PATCH role', '@IsIn'],
          ['Итог', 'check:api', '18 строк'],
        ],
      },
      solo: {
        title: 'Блог с модерацией', files: 'src/TASK.ts',
        tasks: [
          ['Модель', 'Post', 'hidden'],
          ['Писать', 'все', '201'],
          ['Править', 'автор', '403'],
          ['Скрыть', 'moderator, admin', '@Roles'],
          ['Удалить', 'admin', '204'],
          ['Итог', 'check:api', '18 строк'],
        ],
      },
    },

    glossary: [
      ['Аутентификация', 'authentication', '«аутентификейшн»', 'кто вы? → 401'],
      ['Авторизация', 'authorization', '«авторизейшн»', 'что можно? → 403'],
      ['Роль', 'role', '«роул»', 'user, moderator, admin'],
      ['Доступ по ролям', 'RBAC', '«ар-би-эй-си»', '@Roles("admin")'],
      ['Права', 'permissions', '«пермишнс»', 'таблица «кому что»'],
      ['Владелец', 'owner', '«оунер»', 'note.userId === user.sub'],
      ['Политика', 'policy', '«полиси»', 'владелец или админ'],
      ['Метаданные', 'metadata', '«метадата»', 'SetMetadata(ROLES, …)'],
      ['Запрещено', 'Forbidden', '«форбиден»', '403'],
      ['Не опознан', 'Unauthorized', '«анавторайзд»', '401'],
      ['Повышение прав', 'privilege escalation', '«эскалейшн»', 'role из тела запроса'],
      ['Массовое присвоение', 'mass assignment', '«мас асайнмент»', '...dto прямо в базу'],
      ['Блокировка', 'ban', '«бан»', 'banned: true'],
      ['Минимум прав', 'least privilege', '«лист привилидж»', 'по умолчанию — user'],
    ],

    summary: [
      ['Роль', 'role', ['Поле в базе, `@default("user")`.', 'Первый админ — из сида.', 'В RegisterDto роли нет.']],
      ['Метка', '@Roles', ['`SetMetadata(ROLES, roles)`.', 'На методе или на всём классе.', 'Несколько ролей — любая подходит.']],
      ['Охранник', 'RolesGuard', ['Второй APP_GUARD — после JwtGuard.', 'Метки нет → пускаем.', 'Не та роль → 403.']],
      ['401 и 403', 'status', ['401 — кто вы? (нет/плохой токен).', '403 — нельзя (роль, чужое, бан).', '404 — скрыть сам факт.']],
      ['Владелец', 'ownership', ['Проверяет сервис, не @Roles.', '`userId === user.sub || role === "admin"`.', 'Правит только автор.']],
      ['Свежесть', 'fresh role', ['Роль в токене — с момента входа.', 'Из базы — бан и роль сразу.', 'Себя не разжаловать и не банить.']],
    ],
    exceptions: [
      'role не принимаем при регистрации — только сид или админ.',
      'JwtGuard раньше RolesGuard: без req.user роль не узнать.',
      'Маршрут без @Roles открыт всем, кто вошёл, — это нормально.',
      '401 — не знаем, кто вы. 403 — знаем, но нельзя.',
      '@Roles не проверяет владельца — это делает сервис.',
      'Роль в токене не обновится до нового входа.',
      'Метка на классе действует на все его маршруты.',
      'SQLite в Prisma без enum — строка и @IsIn.',
      'Админ не меняет роль себе и не блокирует себя.',
      'Заблокированный — 403 и при входе, и по старому токену (если проверка в базе).',
    ],
  };
})();
