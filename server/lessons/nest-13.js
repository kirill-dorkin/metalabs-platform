/* NestJS #13. Роли и права доступа */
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
    track: 'nest', n: 13, title: 'Роли и права доступа',
    methods: ['SetMetadata', 'Reflector.getAllAndOverride', 'APP_GUARD', 'ForbiddenException', 'UnauthorizedException', 'IsIn', 'upsert', 'BadRequestException', 'count'],
    materials: {
      joint: { title: 'Вместе: роли и админка', files: ['src/TASK.ts', 'src/auth/auth.module.ts', 'src/notes/notes.module.ts', 'src/seed.ts', 'prisma/schema.prisma', 'package.json'] },
      solo: { title: 'Самостоятельно: блог с модерацией', files: ['src/TASK.ts', 'src/auth/roles.guard.ts', 'src/app.module.ts', 'prisma/schema.prisma', 'package.json'] },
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
      h1: 'Кто вы —<br><span>и что можно</span>',
      sub: 'Роль в базе и в токене, метка @Roles и второй глобальный охранник. 401 — «кто вы?», 403 — «нельзя». Плюс проверка владельца: «чьё это?»',
      pills: ['role', '@Roles', 'RolesGuard', '401 и 403', 'владелец или админ', 'сид с админом'],
      console: [['без токена', '401', 'error'], ['user в админку', '403', 'error'], ['admin в админку', '200', 'boolean'], ['чужая заметка', '403', 'error']],
      input: '@Roles("admin")',
      caption: 'nestjs',
    },
    end: {
      h1: 'Три вопроса<br><em>к каждому запросу.</em>',
      p: 'JwtGuard — кто вы (401). RolesGuard — хватает ли роли (403). Сервис — ваше ли это (403/404). Роль ставит сид или другой админ, а не регистрация. Свежая роль — из базы.',
      tags: ['@Roles("admin")', 'RolesGuard', 'APP_GUARD ×2', 'владелец || admin', 'role из базы'],
      next: 'Связка React и NestJS: фронтенд ходит в свой API.',
    },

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

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['без токена в /admin', '401', 'error'], ['user в /admin', '403', 'error'], ['маршрут без @Roles', 'всем, кто вошёл', 'boolean'], ['@Public + @Roles', 'путаница — не делаем', 'error'],
          ['role в RegisterDto', 'любой станет admin', 'error'], ['user удаляет чужое', '403', 'error'], ['admin удаляет чужое', '204', 'boolean'], ['повысили, токен старый', 'ещё user', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #13. Роли. Главная мысль: три вопроса — кто вы, какая роль, ваше ли это. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Как узнать <em>админа</em>?', lead: 'Нужна админка для заметок.', minutes: 2,
        code: '// вариант А\nif (user.email.includes("admin")) …\n// вариант Б\nif (req.headers["x-admin"] === "true") …\n// вариант В\nif (user.role === "admin") …   // поле в базе', question: 'Какой вариант надёжный?', choices: ['В — роль хранится в базе, её ставит админ или сид', 'А — email с admin', 'Б — заголовок x-admin', 'Все одинаковые'], correct: 0,
        explain: 'Email «admin@…» зарегистрирует кто угодно, заголовок подделает кто угодно. Роль — только поле в базе, которое пользователь сам не меняет.', notes: 'Пусть группа «взломает» А и Б за минуту.' },
      { type: 'theory', tag: 'роль', section: 'Роли', title: 'Роль — <em>поле в базе</em>', lead: 'Ставит сид или другой админ — не регистрация.', minutes: 4,
        code: 'model User {\n  …\n  role String @default("user")   // "user" | "admin"\n}\n\n// seed.ts — первый админ\nprisma.user.upsert({\n  where: { email: "admin@metalabs.kg" }, update: {},\n  create: { …, role: "admin" } });\n\n// вход: роль — в токен\nsignAsync({ sub: user.id, email, role: user.role })',
        items: [['@default', 'Каждый новый — обычный user.', 'default'], ['Сид', 'Первого админа не зарегистрировать — его создаёт сид.', 'seed'], ['В токене', 'Охраннику не нужно идти в базу.', 'claims']],
        notes: 'SQLite в Prisma не поддерживает enum — храним строку, проверяем @IsIn.' },
      { type: 'roles', tag: 'три проверки', section: 'Роли', title: 'Три <em>проверки</em>', lead: 'Нажимайте «Следующий шаг»: кто вы → какая роль → чьё это.', minutes: 7, steps: P.length, notes: 'Главное: 401 и 403 — разные вопросы. Владельца проверяет сервис, не @Roles.' },
      { type: 'theory', tag: 'roles guard', section: 'Nest', title: '@Roles и <em>RolesGuard</em>', lead: 'Метка + второй охранник.', minutes: 5,
        code: 'export const Roles = (...roles: string[]) =>\n  SetMetadata(ROLES, roles);\n\n// AuthModule: порядок важен!\nproviders: [\n  { provide: APP_GUARD, useClass: JwtGuard },   // кто\n  { provide: APP_GUARD, useClass: RolesGuard }, // можно\n]\n\n@Roles("moderator", "admin")   // любая из ролей\n@Post(":id/hide") hide() {}',
        items: [['SetMetadata', 'Как @Public — просто метка.', 'metadata'], ['Reflector', 'Читает метку с метода или класса.', 'Reflector'], ['Порядок', 'Без JwtGuard нет req.user — роль не узнать.', 'guard order']],
        notes: 'Сравните с @Public из урока 12 — та же механика.' },
      { type: 'theory', tag: '401 403', section: 'Nest', title: '401 или <em>403</em>?', lead: 'Аутентификация и авторизация.', minutes: 3,
        code: '// 401 Unauthorized — «кто вы?»\n//   нет токена, подпись не та, срок вышел\nthrow new UnauthorizedException("Нужен токен");\n\n// 403 Forbidden — «вы известны, но нельзя»\n//   не та роль, чужая запись, заблокирован\nthrow new ForbiddenException("Нужна роль: admin");\n\n// 404 — когда даже факт существования — секрет',
        items: [['Аутентификация', 'Проверить, КТО пришёл.', 'authentication'], ['Авторизация', 'Решить, ЧТО ему можно.', 'authorization'], ['Клиент', '401 → на вход, 403 → «нет доступа».', 'UX']],
        notes: 'Фронтенд по 401 отправит на страницу входа — урок 15.' },
      { type: 'theory', tag: 'владелец', section: 'Права', title: 'Роль или <em>владелец</em>', lead: '@Roles не знает, чья запись.', minutes: 4,
        code: '// роль — метка на маршруте\n@Roles("admin") @Delete("users/:id") …\n\n// владелец — проверка в сервисе\nconst note = await prisma.note.findUnique(…);\nconst mine = note.userId === user.sub;\nif (!mine && user.role !== "admin")\n  throw new ForbiddenException("Чужая заметка");',
        items: [['Роль', 'Одинаковая у всех user — не отличит Айпери от Бекзата.', 'RBAC'], ['Владелец', 'Сравниваем userId записи с user.sub.', 'ownership'], ['Политика', 'Владелец ИЛИ админ — одно условие.', 'policy']],
        notes: 'В больших проектах это называют политиками или CASL — сегодня руками.' },
      { type: 'theory', tag: 'из базы', section: 'Права', title: 'Роль из <em>токена</em> или <em>из базы</em>', lead: 'Токен помнит то, что было при входе.', minutes: 3,
        code: '// токен: быстро, но роль «застывает» на 15 минут\nreq.user = await this.jwt.verifyAsync(token);\n\n// база: каждый запрос — свежая роль и блокировка\nconst user = await prisma.user.findUnique(\n  { where: { id: payload.sub } });\nif (!user) throw new UnauthorizedException(…);\nif (user.banned) throw new ForbiddenException(…);',
        items: [['Токен', 'Без запроса в базу, но изменения не сразу.', 'stateless'], ['База', '+1 запрос, зато бан и роль — мгновенно.', 'fresh check'], ['Выбор', 'Для админок и банов — база. Это ДЗ.', 'trade-off']],
        notes: 'Короткий access (15 мин) — компромисс: даже по токену изменения дойдут быстро.' },
      { type: 'quiz', tag: 'проверка', section: 'Права', title: 'Что <em>не так</em>?', lead: 'Регистрация.', minutes: 2,
        code: 'export class RegisterDto {\n  @IsEmail() email: string;\n  @IsString() password: string;\n  @IsOptional() @IsString() role?: string;\n}\n// create({ data: { ...dto, passwordHash } })', question: 'Чем опасен этот код?', choices: ['Любой пришлёт role: "admin" и станет админом', 'IsOptional не работает', 'Пароль не захэшируется', 'Ничем'], correct: 0,
        explain: 'Поля, которые решают права, не принимаем от клиента. role — только сид или админ через свой маршрут.', notes: 'Это называют mass assignment — частая дыра.' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: 401/403, без метки — пускаем, владелец — в сервисе.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Дыры в правах доступа.', minutes: 4, notes: 'Каждая — реальная уязвимость.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>роли и админка</em>', lead: 'Поле role, сид с админом, @Roles, RolesGuard, политика «владелец или админ», смена роли.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>блог с модерацией</em>', lead: 'Три роли: автор правит своё, модератор скрывает, админ удаляет.', minutes: 15, notes: 'Подглядывать в совместную практику можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: админка и пользователи.' },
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
