/* NestJS #13. Роли и права доступа
   Переделан 27.11 ночью по образцу TypeScript #1 и порядку слайдов docs/STANDARD.md §2.6.0: цели и главное для итога, две разминки
   голосованием, «без кода» шаблоном движка (ключи в гостинице), у каждой темы вопрос до объяснения и действие после.
   Свой вид «три проверки» в теме RolesGuard. Задания прежние.
   01.01.2027: вместо набора кода проект урока «Пиратский корабль», домашнее задание по ступени 4 (docs/PRACTICE.md).
   23.12 (Кирилл: «чтобы темы понятно разбирались даже для новичка»): код тем из настоящего проекта практики (сид, RolesGuard
   целиком, сервис заметок, JwtGuard с базой), по 3 минуты на тему; «без кода» кончается картой «вопрос → кто его задаёт в Nest»;
   «три проверки» стоят после всех тем как повторение: их шаги про владельца и старый токен раньше опережали темы. */
(() => {
  const CODE = '@Roles("admin")                       // метка на классе\n@Controller("admin/users")\nexport class AdminController { … }\n\n// RolesGuard: второй охранник, после JwtGuard\ncanActivate(context: ExecutionContext) {\n  const need = this.reflector.getAllAndOverride<string[]>(ROLES,\n    [context.getHandler(), context.getClass()]);\n  if (!need) return true;            // метки нет\n  const { user } = context.switchToHttp().getRequest();\n  if (!need.includes(user.role))     // роль из токена\n    throw new ForbiddenException(\n      "Нужна роль: " + need.join(" или "));\n  return true;\n}';
  // таблица прав: [действие, user, admin]
  const M = [['свои заметки', '✓', '✓'], ['удалить чужую заметку', '✗', '✓'], ['список пользователей', '✗', '✓'], ['сменить роль', '✗', '✓']];
  // gates: [JwtGuard, RolesGuard, сервис] — 'ok' | 'bad' | 'skip' | '' (не дошли); hl: [строка, колонка] в таблице
  const P = [
    { line: [], req: 'GET /admin/users', who: 'без токена', gates: [['нет токена', 'bad'], ['', ''], ['', '']], hl: [2, 0], res: '401 · Нужен токен', err: true, say: 'Первым стоит JwtGuard: «кто вы?». Токена нет, и до проверки роли запрос не доходит.', term: '401 Unauthorized — не опознан' },
    { line: [7, 8, 10, 11, 12, 13], req: 'GET /admin/users', who: 'Айпери · user', gates: [['токен ✓', 'ok'], ['нужна admin ✗', 'bad'], ['', '']], hl: [2, 1], res: '403 · Нужна роль: admin', err: true, say: 'Кто вы, известно. Но на классе метка @Roles("admin"), а у Айпери роль user. Это «нельзя», значит 403.', term: '403 Forbidden — запрещено' },
    { line: [1, 10, 11, 14], req: 'GET /admin/users', who: 'Админ · admin', gates: [['токен ✓', 'ok'], ['admin ✓', 'ok'], ['не нужен', 'skip']], hl: [2, 2], res: '200 · 3 шт. · admin, user, user', say: 'Роль совпала, пускаем. Метка на классе действует на все маршруты контроллера.', term: 'RBAC — доступ по ролям' },
    { line: [9], req: 'GET /notes', who: 'Айпери · user', gates: [['токен ✓', 'ok'], ['метки нет → пускаем', 'skip'], ['свои: userId = sub', 'ok']], hl: [0, 1], res: '200 · заметки Айпери', say: 'На заметках метки @Roles нет: RolesGuard пропускает всех, кто вошёл. Чьи заметки показать, решает сервис по user.sub.', term: 'metadata — метка на коде' },
    { line: [9], req: 'DELETE /notes/1', who: 'Бекзат · user', gates: [['токен ✓', 'ok'], ['метки нет → пускаем', 'skip'], ['заметка Айпери ✗', 'bad']], hl: [1, 1], res: '403 · Чужая заметка', err: true, say: 'Роль у Бекзата та же, что у Айпери. @Roles тут не поможет: владельца проверяет сервис.', term: 'ownership — владение записью' },
    { line: [9], req: 'DELETE /notes/1', who: 'Админ · admin', gates: [['токен ✓', 'ok'], ['метки нет → пускаем', 'skip'], ['не владелец, но admin ✓', 'ok']], hl: [1, 2], res: '204 · заметка удалена', say: 'Политика: удалить может владелец или админ. В сервисе это одно условие: не владелец и не админ, значит 403.', term: 'policy — правило доступа' },
    { line: [10, 11], req: 'GET /admin/users  (Бекзата повысили)', who: 'Бекзат · user  (старый токен)', gates: [['токен ✓', 'ok'], ['в токене user ✗', 'bad'], ['', '']], hl: [2, 1], res: '403 · в токене ещё user', err: true, say: 'В базе Бекзат уже admin, а в токене старая роль. Поможет новый вход или JwtGuard, который берёт роль из базы (тема 5).', term: 'stale token — устаревший токен' },
  ];
  const NAMES = ['JwtGuard', 'RolesGuard', 'сервис'], ASK = ['кто вы?', 'какая роль?', 'чья запись?'];

  window.LESSON = {
    track: 'nest', n: 13, title: 'Роли и права доступа', standard: 2,
    methods: ['SetMetadata', 'Reflector.getAllAndOverride', 'APP_GUARD', 'ForbiddenException', 'UnauthorizedException', 'IsIn', 'upsert', 'BadRequestException', 'count'],
    materials: {
      joint: { title: 'Практика: роли и админка', files: ['src/TASK.ts', 'src/auth/auth.module.ts', 'src/auth/roles.guard.ts', 'src/notes/notes.module.ts', 'src/seed.ts', 'prisma/schema.prisma', 'package.json'] },
      solo: { title: 'Дополнительно: блог с модерацией', files: ['src/TASK.ts', 'src/auth/roles.guard.ts', 'src/app.module.ts', 'prisma/schema.prisma', 'package.json'] },
      homework: { title: 'Домашнее задание: админка и пользователи', files: ['src/TASK.ts', 'src/auth/jwt.guard.ts', 'src/admin/admin.module.ts', 'prisma/schema.prisma', 'package.json'] },
    },
    platform: {
      homework: `«Админка и пользователи»

Админка для приложения заметок. Админ видит всех, меняет роли, блокирует и удаляет людей, смотрит статистику. Новая роль и блокировка действуют сразу, без нового входа, а себя админ случайно не разжалует и не удалит.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code.
2. В терминале один раз: npm install
3. Создайте базу: npm run db:migrate -- --name init (шаг 1). В шаге 4 вторая миграция: npm run db:migrate -- --name ban.
4. Проверка: npm run check:api (пересоздаёт базу). Сравните строки с «Проверка:» в src/TASK.ts.
5. Проверка типов: npm run check, должно быть 0 ошибок.

Что нужно сделать (6 шагов):
• показать админу, кто когда зарегистрировался;
• новая роль действует со следующего запроса;
• админ не может разжаловать себя;
• блокировка: 403 и при входе, и с прежним токеном;
• удалить человека вместе с его заметками;
• статистика: четыре числа одной транзакцией.

Шаги описывают результат, а способ вы выбираете сами: всё нужное было на уроке.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли: презентация урока или шпаргалка SUMMARY.md в архиве.`,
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

    // «Без кода» (шаблон движка scene): гостиница задаёт те же три вопроса, что и сервер. Ресепшн смотрит паспорт (кто вы, 401);
    // карта-ключ открывает двери по роли (403); карта гостя открывает только его номер, хотя роль у гостей одна (владелец);
    // последний шаг переводит гостиницу на NestJS: какой вопрос задаёт какой охранник
    scene: { main: { steps: [
      { art: 'form', label: 'Ресепшн', title: 'РЕСЕПШН', rows: [['Гость', 'Айпери'], ['Паспорт', 'проверен ✓'], ['Номер', '102']], edit: 2, say: 'Ресепшн сначала узнаёт, кто вы: смотрит паспорт. Без паспорта карту-ключ не дадут, дальше холла не пройти.' },
      { art: 'board', label: 'Ключ по роли', title: 'КАРТА ОТКРЫВАЕТ', rows: [['Гость', 'свой номер'], ['Горничная', 'весь этаж'], ['Менеджер', 'все двери']], say: 'Карта-ключ открывает двери по роли: гостю его номер, горничной весь этаж, менеджеру все двери отеля.' },
      { art: 'doors', label: 'Только свой', items: ['101', '102', '103'], card: 1, tag: 'Айпери', open: [1], say: 'Айпери и Бекзат оба гости, роль одна. Но карта Айпери откроет только 102: замок проверяет, чей это номер.' },
      { art: 'board', label: 'В NestJS', screen: true, title: 'В NESTJS', rows: [['кто вы?', 'JwtGuard'], ['какая роль?', 'RolesGuard'], ['чья запись?', 'сервис']], say: 'Сервер задаёт те же три вопроса по очереди. Первое «нет» останавливает запрос, до следующих вопросов он не доходит.' },
    ], sum: 'Доступ проверяют тремя вопросами: кто вы, какая роль и ваша ли это запись.', term: 'authorization — авторизация, «что вам можно»' } },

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
      { self: 'Права доступа устроены как в гостинице. Ресепшн смотрит паспорт: кто вы. Карта-ключ открывает двери по роли: гостю номер, горничной этаж, менеджеру всё. А карта гостя открывает только его номер, хотя гостей много и роль у них одна.\n\nСервер задаёт те же три вопроса: JwtGuard (кто вы), RolesGuard (какая роль), сервис (чья запись). Листайте шаги кнопкой «Следующий шаг».',
        type: 'scene', demo: 'main', id: 'life', tag: 'без кода', section: 'Идея', title: 'Права доступа: <em>три вопроса к запросу</em>',
        lead: 'Как в гостинице: паспорт, карта по роли, свой номер.', minutes: 3,
        notes: 'Без кода. На шаге 1: «что будет без паспорта?» (не пустят дальше холла: это будущий 401). На шаге 2: «горничная откроет кабинет директора?» (нет: роль не та, это 403). На шаге 3 главный вопрос: «у Айпери и Бекзата роль одна. Откроет ли карта Бекзата номер 102?» Нет: роль одинаковая, а номер чужой. На шаге 4 покажите, что JwtGuard уже знаком по уроку 12, сегодня добавим два других вопроса.' },
      { self: 'Проверьте себя до объяснения: нужна админка для заметок. Какой способ узнать админа нельзя подделать?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'Роль', title: 'Как узнать <em>админа</em>?', lead: 'Три способа узнать админа в коде.', minutes: 2,
        code: '// вариант 1\nif (user.email.includes("admin")) …\n// вариант 2\nif (req.headers["x-admin"] === "true") …\n// вариант 3\nif (user.role === "admin") …   // поле в базе',
        question: 'Какой вариант нельзя подделать?', choices: ['3: роль хранится в базе', '1: email с admin', '2: заголовок x-admin', 'Все одинаковые'], correct: 0,
        explain: 'Email «admin@…» зарегистрирует кто угодно, заголовок подделает кто угодно. Роль это поле в базе, которое пользователь сам не меняет.',
        notes: 'Голосование до объяснения. Пусть группа «взломает» варианты 1 и 2 за минуту.' },
      { self: 'Роль это новое поле role у пользователя в базе. Если его не указали, Prisma ставит "user" (`@default`). Регистрация поле role не принимает, поэтому сам себя админом никто не сделает.\n\nПервого админа создаёт сид, скрипт начальных данных. `upsert` значит «создай, если нет; если есть, ничего не меняй» (`update: {}`): сид можно запускать снова, второго админа не появится.\n\nПри входе роль кладут в токен рядом с sub и email. Тогда охранник узнает роль из req.user и не пойдёт в базу.',
        id: 'role', focus: [[1, 1], [3, 10], [12, 14]], type: 'theory', tag: 'тема 1 из 5', section: 'Роль', title: 'Роль: <em>поле в базе</em>',
        lead: 'Теперь у каждого есть роль.', minutes: 3, file: 'schema.prisma · seed.ts · auth.service.ts',
        code: 'role String @default("user")   // schema.prisma, model User\n\n// seed.ts: первый админ\nconst passwordHash = await bcrypt.hash("admin12345", 10);\nawait prisma.user.upsert({\n  where: { email: "admin@metalabs.kg" },\n  update: {},                       // уже есть: не трогаем\n  create: { email: "admin@metalabs.kg", name: "Админ",\n            passwordHash, role: "admin" },\n});\n\n// auth.service.ts, login: роль кладём в токен\nconst accessToken = await this.jwt.signAsync(\n  { sub: user.id, email: user.email, role: user.role });',
        items: [['@default', 'Новый сразу user.', 'default — значение по умолчанию'], ['Сид', 'upsert: нет, создать; есть, не трогать.', 'seed — начальные данные'], ['Роль в токене', 'Охранник читает без базы.', 'claims — данные токена']],
        notes: 'Спросите: «почему update пустой?» Сид запускают при каждой настройке базы, админ не должен дублироваться и терять пароль. Поля name и passwordHash в модели остались с прошлого урока, на слайде их не показали. SQLite в Prisma не поддерживает enum: храним строку и проверяем `@IsIn(["user", "admin"])`, когда админ меняет роль.' },
      { self: 'Проверьте себя: чем опасен этот DTO регистрации?', type: 'quiz', vote: true, tag: 'проверка', section: 'Роль', title: 'Что <em>не так</em>?',
        lead: 'В DTO регистрации добавили поле role.', minutes: 2,
        code: 'export class RegisterDto {\n  @IsEmail() email: string;\n  @IsString() password: string;\n  @IsOptional() @IsString() role?: string;\n}\n// create({ data: { ...dto, passwordHash } })',
        question: 'Чем опасен этот код?', choices: ['Любой пришлёт role: "admin"', 'IsOptional не работает', 'Пароль не захэшируется', 'Ничем'], correct: 0,
        explain: 'Поля, которые решают права, от клиента не принимают. role ставит только сид или админ своим маршрутом.',
        notes: 'Голосование. Это называют mass assignment (массовое присвоение): всё тело запроса целиком кладут в базу, и клиент дописывает поля, которых в форме не было.' },
      { self: 'Проверьте себя до объяснения: охранников поставили в таком порядке. Что сломается?', type: 'quiz', vote: true, tag: 'как думаете',
        section: 'RolesGuard', title: 'Порядок <em>охранников</em>', lead: 'Охранник ролей поставлен первым. req.user кладёт JwtGuard (урок 12).', minutes: 1,
        code: 'providers: [\n  { provide: APP_GUARD, useClass: RolesGuard },\n  { provide: APP_GUARD, useClass: JwtGuard },\n]', question: 'Что сломается?',
        choices: ['RolesGuard не знает user', 'Ничего', 'JwtGuard не сработает', 'Ошибка компиляции'], correct: 0,
        explain: 'Охранники идут по порядку. req.user кладёт JwtGuard, поэтому он первый, а RolesGuard второй.', notes: 'Голосование до объяснения. Напомните: APP_GUARD из урока 12 ставит охранника на все маршруты сразу.' },
      { self: 'В уроке 12 вы сделали метку @Public и научили JwtGuard её читать. @Roles устроена так же: SetMetadata кладёт на класс или метод список ролей. Метка на классе действует на все маршруты контроллера.\n\nRolesGuard это второй охранник. Он читает метку через Reflector: метки нет, пускает всех, кто вошёл; роль пользователя (req.user.role из токена) не из списка, отвечает 403 ForbiddenException.\n\nОба охранника стоят для всех маршрутов через APP_GUARD. Порядок в providers и есть порядок проверки: сначала JwtGuard (кто вы), потом RolesGuard (можно ли).',
        id: 'guard', focus: [[1, 5], [7, 10], [11, 14]], type: 'theory', tag: 'тема 2 из 5', section: 'RolesGuard', title: '@Roles и <em>RolesGuard</em>',
        lead: 'Второй охранник: читает метку и сравнивает роль.', minutes: 3, file: 'roles.decorator.ts · roles.guard.ts',
        code: 'export const Roles = (...roles: string[]) =>\n  SetMetadata(ROLES, roles);           // метка, как @Public\n\n@Roles("admin")                       // для всех маршрутов класса\n@Controller("admin/users") export class AdminController { … }\n\n// RolesGuard: второй APP_GUARD, после JwtGuard\nconst need = this.reflector.getAllAndOverride<string[]>(ROLES,\n  [context.getHandler(), context.getClass()]);\nif (!need) return true;               // метки нет: пускаем\nconst { user } = context.switchToHttp().getRequest();\nif (!need.includes(user.role))\n  throw new ForbiddenException("Нужна роль: " + need.join(" или "));\nreturn true;',
        items: [['@Roles', 'Метка: список ролей, как @Public.', 'metadata — данные на коде'], ['Метки нет', 'Пускает всех, кто вошёл.', 'Reflector — читает метки'], ['Не та роль', '403, ForbiddenException.', 'Forbidden — запрещено']],
        notes: 'Положите рядом JwtGuard из урока 12: та же строка getAllAndOverride, только ключ ROLES вместо IS_PUBLIC. Спросите: «@Roles("moderator", "admin"), кого пустит?» Любого из двух: includes ищет роль в списке. Дальше спросите про маршрут без метки: пустит всех, кто вошёл.' },
      { self: 'Попробуйте сами: закройте маршрут ролью и допишите проверку в RolesGuard.', type: 'try', tag: 'пропуски', section: 'RolesGuard',
        title: 'Только <em>админ</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// GET /admin/users: только admin\n// маршрут без метки: всем,\n// кто вошёл']], file: 'admin.controller.ts · roles.guard.ts',
        task: 'Что вписать вместо каждого ___?',
        how: '@___("admin")\n@Get("admin/users")\nlist() {}\n\n// в RolesGuard\nconst need = this.reflector.getAllAndOverride<string[]>(ROLES,\n  [context.getHandler(), context.getClass()]);\nif (!need) return ___;             // метки нет\nconst { user } = context.switchToHttp().getRequest();\nif (!need.includes(user.___))\n  throw new ForbiddenException("Нужна роль: admin");',
        answer: '@Roles("admin")\n@Get("admin/users")\nlist() {}\n\n// в RolesGuard\nconst need = this.reflector.getAllAndOverride<string[]>(ROLES,\n  [context.getHandler(), context.getClass()]);\nif (!need) return true;            // метки нет\nconst { user } = context.switchToHttp().getRequest();\nif (!need.includes(user.role))\n  throw new ForbiddenException("Нужна роль: admin");',
        lines: [['@Roles("admin")', 'метка на маршруте.'], ['return true', 'метки нет: пускаем всех, кто вошёл.'], ['user.role', 'роль из токена.']],
        notes: 'Частый ответ на второй пропуск: false. Тогда маршруты без метки закроются для всех: Nest ответит 403 на любую заметку.' },
      { self: 'Проверьте себя до объяснения: у Айпери верный токен, но роль user, и она идёт в админку. Какой код ответа?', type: 'quiz', vote: true,
        tag: 'как думаете', section: '401 и 403', title: 'Не та <em>роль</em>', lead: 'Токен верный, роль user.', minutes: 1,
        code: '// Айпери: токен верный, role: "user"\nGET /admin/users\n// @Roles("admin")', question: 'Какой код ответа?',
        choices: ['403: знаем, кто вы, но нельзя', '401', '404', '500'], correct: 0,
        explain: '401 значит «кто вы?», а Айпери мы узнали. 403 значит «знаем, кто вы, но нельзя».', notes: 'Голосование до объяснения.' },
      { self: 'Два охранника отвечают двумя разными кодами.\n\nJwtGuard отвечает 401 Unauthorized, когда не знает, кто пришёл: нет токена, подпись не та, срок вышел. Проверка «кто вы» называется аутентификацией.\n\nRolesGuard и сервис отвечают 403 Forbidden, когда человек известен, но ему нельзя: не та роль, чужая запись, блокировка. Решение «что ему можно» называется авторизацией.\n\nКлиент получает JSON с кодом и текстом. Фронтенд по 401 отправит на страницу входа, по 403 покажет «нет доступа». Перепутаете код, и пользователя без прав будут гонять на вход по кругу.',
        id: 'status', focus: [[1, 5], [7, 9], [11, 13]], type: 'theory', tag: 'тема 3 из 5', section: '401 и 403', title: '401 или <em>403</em>?',
        lead: 'Два кода, два разных вопроса.', minutes: 3, file: 'jwt.guard.ts · roles.guard.ts',
        code: '// jwt.guard.ts: не знаем, кто пришёл → 401\nif (type !== "Bearer" || !token)\n  throw new UnauthorizedException("Нужен токен");\ntry { req.user = await this.jwt.verifyAsync(token); }\ncatch { throw new UnauthorizedException("Токен недействителен"); }\n\n// roles.guard.ts: знаем, кто, но роль не та → 403\nif (!need.includes(user.role))\n  throw new ForbiddenException("Нужна роль: admin");\n\n// что получит фронтенд при 403\n// { "message": "Нужна роль: admin",\n//   "error": "Forbidden", "statusCode": 403 }',
        items: [['401', 'Не знаем, кто пришёл.', 'authentication — аутентификация, «кто вы»'], ['403', 'Знаем, кто, но нельзя.', 'authorization — авторизация, «что можно»'], ['Фронтенд', '401 на вход, 403 «нет доступа».', 'statusCode — код ответа']],
        notes: 'Спросите: «Айпери вошла и открыла админку. Что ей показать: форму входа или „нет доступа“?» Форма входа бессмысленна: она уже вошла. Поэтому 403. Как фронтенд реагирует на 401, разберём в уроке 15. 404 иногда отвечают вместо 403, когда секрет даже то, что запись есть.' },
      { self: 'Проверьте себя: токен истёк, а запрос идёт в админку. Какой код?', type: 'quiz', vote: true, tag: 'проверка', section: '401 и 403',
        title: 'Токен <em>истёк</em>', lead: 'Админ со старым токеном.', minutes: 1, code: '// accessToken админа: exp 10:15\n// 10:16 GET /admin/users',
        question: 'Какой код ответа?', choices: ['401: токен не годится', '403', '404', '200'], correct: 0,
        explain: 'Токен истёк, и сервер больше не знает, кто пришёл: 401, даже у админа. Фронтенд отправит на вход или обновит токен.', notes: 'Голосование.' },
      { self: 'Проверьте себя до объяснения: Бекзат (user) удаляет заметку Айпери. @Roles на маршруте нет. Кто его остановит?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Владелец', title: 'Чужая <em>заметка</em>', lead: 'Бекзат удаляет заметку Айпери.', minutes: 1,
        code: '// Бекзат: role "user", токен верный\nDELETE /notes/1      // заметка Айпери\n// @Roles на маршруте нет', question: 'Кто остановит Бекзата?',
        choices: ['Сервис: проверка владельца', 'RolesGuard', 'JwtGuard', 'Никто, так можно'], correct: 0,
        explain: 'Роль у Бекзата и Айпери одна: user. @Roles их не отличит. Чья запись, проверяет сервис.', notes: 'Голосование до объяснения.' },
      { self: 'На маршруте удаления заметки метки @Roles нет: его открывает любой, кто вошёл. Метка тут и не помогла бы: у Айпери и Бекзата роль одна, user, и по роли их не различить.\n\nЧья заметка, видно только по самой записи. Поэтому владельца проверяет сервис: находит заметку (нет её, 404), сравнивает её userId с user.sub из токена.\n\nПравило «удалить может владелец или админ» называют политикой доступа. В коде это одно условие: не владелец и не админ, значит 403.',
        id: 'owner', focus: [[1, 4], [7, 9], [10, 12]], type: 'theory', tag: 'тема 4 из 5', section: 'Владелец', title: 'Роль или <em>владелец</em>',
        lead: 'Чья запись, решает сервис.', minutes: 3, file: 'notes.controller.ts · notes.service.ts',
        code: '@Delete(":id") @HttpCode(204)  // @Roles нет: всем, кто вошёл\nremove(@CurrentUser() user: TokenUser,\n       @Param("id", ParseIntPipe) id: number) {\n  return this.notes.remove(user, id); }\n\n// notes.service.ts: чья заметка, решает сервис\nasync remove(user: TokenUser, id: number) {\n  const note = await this.prisma.note.findUnique({ where: { id } });\n  if (!note) throw new NotFoundException("Нет заметки " + id);\n  const mine = note.userId === user.sub;      // владелец?\n  if (!mine && user.role !== "admin")         // и не админ\n    throw new ForbiddenException("Чужая заметка");\n  await this.prisma.note.delete({ where: { id } });\n}',
        items: [['Роль', 'У всех user одна: людей не различит.', 'RBAC — доступ по ролям'], ['Владелец', 'userId заметки равен user.sub.', 'ownership — владение записью'], ['Политика', 'Владелец или админ, иначе 403.', 'policy — правило доступа']],
        notes: 'Спросите: «почему сначала ищем заметку, а потом проверяем владельца?» Без записи не узнать её userId. Раньше сервис принимал только userId, теперь целого user: ему нужна ещё роль. В больших проектах такие правила выносят в отдельную библиотеку политик (например, CASL), сегодня пишем руками.' },
      { self: 'Попробуйте сами: удалить заметку может владелец или админ.', type: 'try', tag: 'пропуски', section: 'Владелец',
        title: 'Владелец <em>или админ</em>', lead: 'Скажите, что вписать вместо ___. Потом откроем решение.', minutes: 2,
        code: [['задача', '// удалить заметку может\n//   её владелец\n//   или admin\n// остальным 403']], file: 'notes.service.ts',
        task: 'Что вписать вместо каждого ___?',
        how: 'const mine = note.userId === user.___;\nif (!mine && user.role !== "___")\n  throw new ___Exception("Чужая заметка");',
        answer: 'const mine = note.userId === user.sub;\nif (!mine && user.role !== "admin")\n  throw new ForbiddenException("Чужая заметка");',
        lines: [['user.sub', 'id того, кто пришёл.'], ['"admin"', 'админу можно и чужое.'], ['ForbiddenException', '403: знаем, но нельзя.']],
        notes: 'Доп. вопрос: «а заметки нет совсем?» Сначала 404, потом проверка владельца.' },
      { self: 'Проверьте себя до объяснения: Бекзата повысили до admin, а он ещё со старым токеном. Пустит ли его в админку?', type: 'quiz', vote: true,
        tag: 'как думаете', section: 'Свежая роль', title: 'Повысили <em>до admin</em>', lead: 'В базе роль новая, в токене старая.', minutes: 1,
        code: '// 10:00 Бекзат вошёл: role "user" в токене\n// 10:05 админ сделал его admin в базе\n// 10:06 GET /admin/users со старым токеном',
        question: 'Пустит ли в админку?', choices: ['Нет: в токене ещё user', 'Да, сразу', 'Да, если обновить страницу', 'Ошибка 500'], correct: 0,
        explain: 'Токен помнит роль на момент входа. Пока токен не обновится, роль старая. Свежую роль берут из базы.', notes: 'Голосование до объяснения.' },
      { self: 'Токен подписали при входе, и роль в нём та, что была в ту минуту. Повысили, понизили или заблокировали человека в базе, а токен до конца срока (у нас 15 минут) говорит старое.\n\nЧтобы видеть изменения сразу, JwtGuard на каждый запрос находит пользователя в базе по sub из токена. Пользователя удалили: 401. Заблокировали (поле banned, его добавите в ДЗ): 403. Иначе в req.user кладём свежую роль из базы.\n\nЗа свежесть платим одним запросом к базе на каждый запрос. Для админок и блокировок эту цену платят.',
        id: 'fresh', focus: [[1, 2], [4, 7], [8, 10]], type: 'theory', tag: 'тема 5 из 5', section: 'Свежая роль',
        title: 'Роль из <em>токена</em> или <em>из базы</em>', lead: 'Токен помнит роль на момент входа.', minutes: 3, file: 'jwt.guard.ts',
        code: '// было: роль из токена, «застыла» на 15 минут\nreq.user = await this.jwt.verifyAsync(token);\n\n// стало: по sub из токена находим пользователя в базе\nconst payload = await this.jwt.verifyAsync(token);\nconst user = await this.prisma.user.findUnique(\n  { where: { id: payload.sub } });\nif (!user) throw new UnauthorizedException("Пользователь удалён");\nif (user.banned) throw new ForbiddenException("Заблокирован");\nreq.user = { sub: user.id, email: user.email, role: user.role };',
        items: [['Токен', 'Не знает о переменах.', 'stateless — без базы'], ['База', 'Новая роль видна сразу.', 'fresh check — свежая проверка'], ['Блокировка', 'banned: 403 со следующего запроса.', 'ban — блокировка']],
        notes: 'Спросите: «Бекзата понизили до user, а у него токен admin ещё на 14 минут. Что он успеет?» Всё, что может админ. Поэтому для админок роль берут из базы. Короткий срок токена (15 минут) ограничивает ущерб, но не убирает его.' },
      { self: 'Проверьте себя: нарушителя надо заблокировать сразу, а не через 15 минут. Откуда охраннику брать роль и блокировку?', type: 'quiz', vote: true,
        tag: 'проверка', section: 'Свежая роль', title: 'Блокировать <em>сразу</em>', lead: 'Не ждать 15 минут.', minutes: 1,
        code: '// админ нажал «Заблокировать»\nprisma.user.update({ where: { id: 7 },\n  data: { banned: true } });\n// следующий запрос пользователя 7?',
        question: 'Откуда брать блокировку?', choices: ['Из базы в каждом запросе', 'Из токена', 'Из заголовка', 'Из тела запроса'], correct: 0,
        explain: 'В токене блокировки нет: он выдан раньше. Сразу её увидит только проверка по базе.', notes: 'Голосование.' },
      { self: 'Повторение всех тем на одном экране. Слева код RolesGuard, справа запрос, три вопроса по очереди (кто вы, какая роль, чья запись) и таблица «кому что можно».\n\nСемь запросов: без токена, обычный пользователь и админ в админке, свои заметки, чужая заметка у пользователя и у админа, старый токен после повышения. Перед каждым шагом скажите, чем кончится запрос.',
        type: 'roles', tag: 'три проверки', section: 'Повторение', title: 'Три <em>проверки</em> подряд', lead: 'Перед шагом скажите ответ: кто вы → какая роль → чья запись.', minutes: 3, steps: P.length,
        notes: 'Перед каждым «Следующий шаг» спросите класс: какой будет код ответа и на каком охраннике остановится запрос. Главное: 401 и 403 это разные вопросы, а владельца проверяет сервис, не @Roles.' },
      { self: 'Типичные ошибки. Прочитайте, что хотели и что получилось, и ответьте на вопрос до того, как откроете исправление.', type: 'bugs', tag: 'отладка',
        section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры в правах доступа.', minutes: 3, notes: 'Каждая ошибка это настоящая уязвимость.' },
      { type: 'type', project: 'Пиратский корабль', tag: 'проект урока', section: 'Практика', title: 'Проект <em>«Пиратский корабль»</em>', lead: 'Капитан, кок и матросы: куда кого пустят, решают роли.', minutes: 15, self: 'Нажмите «Собрать проект»: код печатают поверх бледного образца, а ответы сервера видны рядом после каждого шага. Ответы записаны с настоящего запуска. В конце проект можно скачать: на http://localhost:3000 откроется корабль, по нему ходят капитаном, коком или матросом.', notes: 'Каждый печатает в своём темпе. На слайде видно, сколько собрал каждый. Ждать всех не нужно: не успели, продолжат дома с того же места. До третьего шага спросите: «у каюты метка captain уже стоит, почему Айпери пустили?» Метка это только данные, её ещё никто не читает. После четвёртого: «пустят ли капитана к котлу?» Нет: там метка cook, и старше капитан или нет, охраннику всё равно. После пятого: «почему сундук не закрыли меткой?» Сундук есть у каждого, а чей он, знает только база.' },
      { self: 'В классе эту практику каждый делает сам, шаг за шагом, а преподаватель помогает. Сделайте так же.\n\nСкачайте ZIP, распакуйте и откройте папку в VS Code. В терминале: npm install (один раз). Сделайте шаг 1 в src/TASK.ts: базу создаёт npm run db:migrate -- --name init. После каждого шага запускайте npm run check:api, сервер он поднимает сам.\n\nШаги 1 и 2 делают все, шаг 3: кто успел.',
        type: 'practice', practice: 'joint', tag: 'каждый сам', section: 'Практика', title: 'Практика: <em>роли и админка</em>',
        lead: 'Поле role, сид с админом, второй охранник, админка. Кто успел: «владелец или админ» и смена роли.', minutes: 20,
        notes: 'Каждый делает сам по шагам ТЗ, вы ходите по классу и помогаете; где многие застряли, покажите шаг на экране. Сценарий: teacher/JOINT-GUIDE.md.' },
      { self: 'Проверьте себя: это те же пункты, что были на обложке. Получится сделать каждый без подсказки? Если не уверены, нажмите «К слайду» и вернитесь к теме.\n\nДальше самостоятельная работа. Домашнее задание ждёт в кабинете.',
        type: 'end', section: 'Итог', minutes: 3, notes: 'Откройте пункты по одному: группа говорит своими словами, вы открываете главное.' },
      { self: 'Весь урок на одном экране. Если какая-то строка непонятна, вернитесь к слайду с этой темой (кнопка «Слайды» внизу справа или клавиша G).',
        type: 'summary', part: 'concepts', tag: 'шпаргалка', section: 'Итог', title: 'Весь урок <em>на одном экране</em>',
        lead: 'Сфотографируйте или скачайте: она есть в архиве.', minutes: 1, notes: 'Не читайте: покажите и скажите, что она есть в архиве (SUMMARY.md).' },
      { self: 'Дополнительное задание: блог с модерацией. Три роли: автор правит своё, модератор скрывает, админ удаляет.\n\nПосле каждого шага проверяйте запросом. В конце npm run check:api.',
        type: 'practice', practice: 'solo', tag: 'по желанию', section: 'Практика', title: 'Дополнительно: <em>блог с модерацией</em>',
        lead: 'Три роли: автор правит своё, модератор скрывает, админ удаляет.', minutes: 10,
        notes: 'Для тех, кто сделал практику урока раньше. Подглядывать в практику урока можно. Не успели: по желанию дома.' },
    ],

    bugs: [
      { title: 'Роль из регистрации', problem: 'При регистрации можно прислать role: admin и стать админом.', ask: 'Откуда должны браться права?', bad: 'create({ data: { ...dto, passwordHash } })\n// dto.role = "admin"', good: '// role нет в RegisterDto\n// whitelist + forbidNonWhitelisted', why: 'Права от клиента не принимаем: роль ставит сид или админ.' },
      { title: 'Охранники наоборот', problem: 'Проверка ролей падает: req.user ещё пустой.', ask: 'В каком порядке должны идти охранники?', bad: 'providers: [\n  { provide: APP_GUARD, useClass: RolesGuard },\n  { provide: APP_GUARD, useClass: JwtGuard }]', good: 'providers: [\n  { provide: APP_GUARD, useClass: JwtGuard },\n  { provide: APP_GUARD, useClass: RolesGuard }]', why: 'RolesGuard читает req.user, а его кладёт JwtGuard. Порядок в providers и есть порядок проверки.' },
      { title: '401 вместо 403', problem: 'Обычный пользователь лезет в админку, а фронтенд отправляет его на вход по кругу.', ask: 'Какой код правильный: 401 или 403?', bad: 'if (!need.includes(role))\n  throw new UnauthorizedException();', good: 'if (!need.includes(role))\n  throw new ForbiddenException("Нужна роль: admin");', why: 'Пользователь известен. 401 отправит фронтенд на вход, и так по кругу.' },
      { title: 'Владелец через @Roles', problem: 'Любой пользователь может удалить чужую заметку.', ask: 'Кто должен проверять владельца?', bad: '@Roles("user")\n@Delete(":id") remove(@Param("id") id) {\n  return prisma.note.delete({ where: { id } }); }', good: 'if (note.userId !== user.sub && user.role !== "admin")\n  throw new ForbiddenException("Чужая заметка");', why: 'Роль одинакова у всех user. Чья запись, проверяет сервис.' },
      { title: 'Роль из заголовка', problem: 'Админом можно стать, прислав заголовок x-role: admin.', ask: 'Можно ли верить заголовкам клиента?', bad: 'if (req.headers["x-role"] === "admin") …', good: 'if (req.user.role === "admin") …  // из токена/базы', why: 'Заголовки пишет клиент. Роль берут только из токена или базы.' },
      { title: 'Админ разжаловал себя', problem: 'Админ снял права сам с себя, и админов не осталось.', ask: 'Что сервис должен запрещать?', bad: 'setRole(id, role) {\n  return prisma.user.update(…);\n} // и админов не осталось', good: 'if (id === me.sub)\n  throw new BadRequestException("Нельзя менять свою роль");', why: 'Последний админ без прав: чинить придётся руками в базе.' },
    ],

    practice: {
      joint: {
        title: 'Роли и админка', files: 'src/TASK.ts',
        tasks: [
          ['Поле', 'role', '@default("user")'],
          ['Сид', 'upsert', 'первый админ'],
          ['Токен', 'role внутри', 'НОВОЕ'],
          ['Охрана', 'RolesGuard', 'второй APP_GUARD'],
          ['Админка', '@Roles', 'метка на классе'],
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
      ['Минимум прав', 'least privilege', '«лист привилидж»', 'по умолчанию user'],
    ],

    summary: [
      ['Роль', 'role', ['Поле в базе, `@default("user")`.', 'Первого админа создаёт сид.', 'В RegisterDto роли нет.']],
      ['Метка', '@Roles', ['`SetMetadata(ROLES, roles)`.', 'На методе или на всём классе.', 'Несколько ролей: пустит любую из них.']],
      ['Охранник', 'RolesGuard', ['Второй APP_GUARD, после JwtGuard.', 'Метки нет → пускаем.', 'Не та роль → 403.']],
      ['401 и 403', 'status', ['401: кто вы? Нет токена или он плохой.', '403: нельзя. Не та роль, чужое, бан.', '404: скрыть, что запись есть.']],
      ['Владелец', 'ownership', ['Проверяет сервис, не @Roles.', '`userId === user.sub || role === "admin"`.', 'Правит только автор.']],
      ['Свежесть', 'fresh role', ['Роль в токене: та, что была при входе.', 'Из базы: бан и роль видны сразу.', 'Себя не разжаловать и не банить.']],
    ],
    exceptions: [
      'role не принимаем при регистрации: роль ставит сид или админ.',
      'JwtGuard раньше RolesGuard: без req.user роль не узнать.',
      'Маршрут без @Roles открыт всем, кто вошёл.',
      '401: не знаем, кто вы. 403: знаем, но нельзя.',
      '@Roles не проверяет владельца: это делает сервис.',
      'Роль в токене не обновится до нового входа.',
      'Метка на классе действует на все его маршруты.',
      'SQLite в Prisma без enum: храним строку и проверяем @IsIn.',
      'Админ не меняет роль себе и не блокирует себя.',
      'Заблокированному 403 и при входе, и по старому токену, если JwtGuard смотрит в базу.',
    ],
  };
})();
