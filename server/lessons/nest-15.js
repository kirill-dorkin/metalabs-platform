/* NestJS #15. Сессия на клиенте */
(() => {
  const CODE = 'async function request(method, path, body, retry = true) {\n  const access = getAccess();            // из localStorage\n  const headers = access\n    ? { Authorization: "Bearer " + access } : {};\n  const res = await fetch(API + path, { method, headers });\n  if (res.status === 401 && access) {\n    if (retry && (await refreshOnce()))   // новая пара?\n      return request(method, path, body, false);\n    setSession(null);                    // сессии нет\n    dispatchEvent(new Event("auth:expired"));\n  }\n  if (!res.ok) throw new ApiError(res.status, …);\n  return res.json();\n}';
  // url — адресная строка; store — [access, refresh] в localStorage; net — [метод, адрес, статус, класс]
  const P = [
    { line: [], url: '/admin  →  /login', store: ['—', '—'], net: [], res: 'state.from = "/admin" — запомнили', say: 'Открыли закрытую страницу без входа. RequireAuth не рисует её, а перекидывает на /login — и запоминает, куда человек хотел.', term: 'Navigate' },
    { line: [], url: '/login  →  /admin', store: ['eyJhbGci… (15 мин)', 'kQ9x… (7 дней)'], net: [['POST', '/auth/login', '200', 'ok'], ['GET', '/me', '200', 'ok']], res: 'вошли и вернулись на /admin', say: 'Вход вернул пару токенов — кладём в localStorage. navigate(from) — туда, откуда выгнали. RequireAuth спрашивает /me: кто это.', term: 'session' },
    { line: [2, 3, 4], url: '/admin  (F5)', store: ['eyJhbGci… (15 мин)', 'kQ9x… (7 дней)'], net: [['GET', '/me', '200', 'ok']], res: 'после F5 — всё ещё вошли', say: 'F5 стирает состояние React, но не localStorage. useState(getAccess) — и сессия поднимается сама.', term: 'localStorage' },
    { line: [6, 7, 8], url: '/  (через 16 минут)', store: ['eyJ…новый', 'Pp2m…новый'], net: [['GET', '/notes', '401', 'bad'], ['POST', '/auth/refresh', '200', 'work'], ['GET', '/notes', '200', 'ok']], res: 'пользователь ничего не заметил', say: 'access истёк — сервер ответил 401. Клиент сам меняет refresh на новую пару и ПОВТОРЯЕТ запрос. Один раз — retry = false.', term: 'silent refresh' },
    { line: [7], url: '/  (три запроса сразу)', store: ['eyJ…новый', 'Zt8c…новый'], net: [['GET', '/me', '401', 'bad'], ['GET', '/notes', '401', 'bad'], ['POST', '/auth/refresh', '200', 'work'], ['GET', '/me', '200', 'ok'], ['GET', '/notes', '200', 'ok']], res: 'один refresh на всех', say: 'Два 401 одновременно — refresh всё равно один: общий Promise. Иначе второй refresh придёт со старым токеном и получит 401 (ротация).', term: 'race condition' },
    { line: [9, 10], url: '/  →  /login', store: ['—', '—'], net: [['GET', '/me', '401', 'bad'], ['POST', '/auth/refresh', '401', 'bad']], res: 'Сессия истекла — войдите снова', err: true, say: 'refresh тоже не подошёл (прошла неделя или выход на другом устройстве). Чистим токены, событие auth:expired — и на страницу входа с объяснением.', term: 'auth:expired' },
    { line: [], url: '/  →  /login', store: ['—', '—'], net: [['POST', '/auth/logout', '204', 'ok']], res: 'вышли — и на сервере тоже', say: '«Выйти»: сначала сервер удаляет refresh из базы, потом чистим localStorage и кэш React Query. Украденным refresh больше не войти.', term: 'logout' },
  ];

  window.LESSON = {
    track: 'nest', n: 15, title: 'Сессия на клиенте',
    methods: ['localStorage', 'createContext', 'useContext', 'Navigate', 'useLocation', 'useNavigate', 'Outlet', 'NavLink', 'removeQueries', 'staleTime', 'dispatchEvent'],
    materials: {
      joint: { title: 'Вместе: вход на странице', files: ['TASK.ts', 'web/src/api.ts', 'web/src/App.tsx', 'web/src/pages/NotesPage.tsx', 'web/src/main.tsx', 'api/src/setup.ts'] },
      solo: { title: 'Самостоятельно: регистрация в дневнике', files: ['TASK.ts', 'web/src/auth.tsx', 'web/src/App.tsx', 'web/src/pages/LoginPage.tsx', 'web/src/pages/DiaryPage.tsx'] },
      homework: { title: 'Домашнее задание: защищённые страницы', files: ['TASK.ts', 'web/src/api.ts', 'web/src/auth.tsx', 'web/src/App.tsx', 'web/src/pages/Layout.tsx', 'web/src/types.ts'] },
    },
    platform: {
      homework: `«Защищённые страницы»

React-клиент для API с двумя токенами и ролями: после входа возвращаем на страницу, с которой выгнали; страница админки только для роли admin; пара токенов в localStorage и тихое обновление — при 401 один общий refresh и один повтор запроса; если refresh не подошёл — «Сессия истекла»; выход сначала на сервере (POST /auth/logout), потом на клиенте.

Как делать:
1. Скачайте homework.zip и распакуйте. Откройте папку в VS Code. В ней две папки: api и web.
2. Терминал 1: cd api → npm install → npm run db:reset → npm start.
3. Терминал 2: cd web → npm install → npm run dev → откройте http://localhost:5173.
4. Сравнивайте строки в консоли браузера (F12) с «Проверка:» в TASK.ts.
5. Проверка типов: в web — npm run check, 0 ошибок.

Что нужно сделать (4 шага):
• возврат на нужную страницу после входа;
• страница только для роли;
• два токена и тихое обновление;
• выход на сервере и конец сессии.

В конце TASK.ts письменно ответьте на 3 вопроса.
Если что-то забыли — презентация урока или шпаргалка SUMMARY.md в архиве.`,
    },

    cover: {
      h1: 'Вошёл —<br><span>и остался</span>',
      sub: 'Токен живёт в браузере: уходит в каждом запросе, переживает F5 и тихо обновляется. Закрытые страницы перекидывают на вход и возвращают обратно, а истёкшая сессия — понятное сообщение.',
      pills: ['localStorage', 'AuthProvider', 'RequireAuth', 'state.from', 'refresh + повтор', 'выход'],
      console: [['открыли / без входа', '/login', 'string'], ['F5 после входа', 'всё ещё вошли', 'boolean'], ['access истёк', 'тихий refresh', 'boolean'], ['refresh истёк', 'Сессия истекла', 'error']],
      input: 'Authorization: Bearer …',
      caption: 'nestjs',
    },
    end: {
      h1: 'Сессия —<br><em>забота клиента.</em>',
      p: 'Токены — в localStorage, сессия — в контексте React. RequireAuth не пускает без входа и помнит, куда вернуть. 401 — тихий refresh и один повтор, не вышло — «Сессия истекла». Выход — сначала на сервере.',
      tags: ['useState(getAccess)', 'RequireAuth', 'state.from', 'refreshOnce', 'POST /auth/logout'],
      next: 'Финальный хакатон: безопасный FullStack своими руками.',
    },

    views: {
      // Жизнь сессии: адрес, localStorage и вкладка Network по шагам
      session(s, st, h) {
        const i = Math.max(0, Math.min(st.step || 0, P.length - 1)), t = P[i];
        const store = ['access', 'refresh'].map((k, n) => '<div class="ss-key' + (t.store[n] === '—' ? ' empty' : '') + '"><span>' + k + '</span><b>' + h.esc(t.store[n]) + '</b></div>').join('');
        const net = t.net.length ? t.net.map(([m, u, c, cls]) => '<tr class="' + cls + '"><td>' + m + '</td><td>' + h.esc(u) + '</td><td>' + c + '</td></tr>').join('') : '<tr><td colspan="3">запросов нет</td></tr>';
        return '<div class="pair ns-pair"><div class="pane left"><div class="pane-heading"><span>web/src/api.ts</span><span>ШАГ ' + (i + 1) + ' / ' + P.length + '</span></div>' + h.codeWindow(CODE, { active: t.line, caption: 'api.ts' }) + h.stepButtons(i, P.length) + '</div>'
          + '<div class="pane right"><div class="mem-step">' + h.rich(t.say) + h.term(t.term) + '</div>'
          + '<div class="jt-req"><span class="caps">адрес</span><b>localhost:5173' + h.esc(t.url) + '</b></div>'
          + '<div class="ss-store"><span class="caps">localStorage</span>' + store + '</div>'
          + '<div class="db-table fs-net"><span class="caps">F12 → Network</span><table><thead><tr><th>метод</th><th>адрес</th><th>статус</th></tr></thead><tbody>' + net + '</tbody></table></div>'
          + '<div class="ns-res' + (t.err ? ' err' : '') + '"><span class="caps">итог</span><b>' + h.esc(t.res) + '</b></div></div></div>';
      },
    },

    guess: {
      main: {
        prompt: 'что будет?', cols: 4,
        items: [['/ без токена', '→ /login', 'string'], ['F5 после входа', 'вошли', 'boolean'], ['401 при входе', 'неверный пароль', 'error'], ['401 с токеном', 'refresh или выход', 'error'],
          ['два 401 сразу', 'один refresh', 'boolean'], ['RequireRole скрыл', 'API всё равно 403', 'error'], ['выход без /logout', 'refresh жив', 'error'], ['после выхода кэш', 'removeQueries', 'string']],
      },
    },

    slides: [
      { type: 'cover', section: 'Начало', minutes: 1, notes: 'NestJS #15. Сессия в браузере: токены уроков 12–13 приходят на фронтенд урока 14. План: 5 — разминка, 30 — теория и схема, 35 — вместе, 15 — сами, 5 — итог.' },
      { type: 'quiz', tag: 'разминка', section: 'Разминка', title: 'Где <em>токен</em>?', lead: 'Вошли, получили accessToken, нажали F5.', minutes: 2,
        code: 'const [token, setToken] = useState<string | null>(null);\n\nonSuccess: (data) => setToken(data.accessToken)\n\n// F5 …', question: 'Что будет после F5?', choices: ['Токен пропал — снова страница входа', 'Токен остался в useState', 'Браузер сам отправит токен', 'Сервер вспомнит пользователя'], correct: 0,
        explain: 'Состояние React живёт до перезагрузки. Чтобы пережить F5, токен кладут в localStorage и читают оттуда при старте.', notes: 'Покажите вживую: useState без localStorage — после F5 вылетает.' },
      { type: 'theory', tag: 'хранить', section: 'Токен', title: 'Где <em>хранить</em> токен', lead: 'У каждого места — своя цена.', minutes: 4,
        code: '// 1. localStorage — переживает F5, виден JS страницы\nlocalStorage.setItem("access", pair.accessToken);\n\n// 2. память (useState) — пропадёт после F5\n\n// 3. cookie httpOnly — JS не видит вовсе,\n//    браузер шлёт сам (нужна настройка сервера)\n\n// в любом случае: access короткий, refresh — с ротацией',
        items: [['localStorage', 'Просто и переживает F5. Опасен XSS — чужой скрипт прочитает.', 'localStorage'], ['httpOnly cookie', 'Скрипт не прочитает. Нужны CORS credentials и CSRF-защита.', 'cookie'], ['Сегодня', 'localStorage + короткий access — учебный и частый вариант.', 'trade-off']],
        notes: 'XSS — когда на страницу попал чужой JS. React экранирует текст — не используйте dangerouslySetInnerHTML с чужими данными.' },
      { type: 'theory', tag: 'контекст', section: 'Токен', title: 'Сессия — <em>в контексте</em>', lead: 'Один источник правды «вошли или нет».', minutes: 5,
        code: 'export function AuthProvider({ children }) {\n  const [token, setTokenState] = useState(getToken); // F5!\n  const login = (t) => { setToken(t); setTokenState(t); };\n  const logout = () => {\n    setToken(null); setTokenState(null);\n    queryClient.removeQueries();   // данные прошлого\n  };\n  return <AuthContext.Provider value={{ token, login, logout }}>\n    {children}</AuthContext.Provider>;\n}',
        items: [['Контекст', 'Любая страница знает: вошли ли мы (React #8).', 'context'], ['useState(getToken)', 'Функция — прочитать localStorage один раз.', 'lazy init'], ['removeQueries', 'Заметки Айпери не покажутся Бекзату.', 'cache']],
        notes: 'Спросите: что случится, если не чистить кэш при выходе?' },
      { type: 'theory', tag: 'охрана', section: 'Страницы', title: 'Закрытые <em>страницы</em>', lead: 'RequireAuth — охранник, как JwtGuard, только в браузере.', minutes: 4,
        code: 'function RequireAuth({ children }) {\n  const { token } = useAuth();\n  const location = useLocation();\n  const me = useMe();          // кто это? /auth/me\n  if (!token) return <Navigate to="/login" replace\n    state={{ from: location.pathname }} />;\n  if (me.isPending) return <p>Проверяем вход…</p>;\n  return children;\n}\n<Route path="/" element={<RequireAuth><NotesPage /></RequireAuth>} />',
        items: [['Navigate', 'Перекинуть, не рисуя страницу.', 'redirect'], ['state.from', 'После входа — туда, куда хотели.', 'return URL'], ['/auth/me', 'Токен есть — но жив ли? Спросим сервер.', 'session check']],
        notes: 'replace — чтобы «Назад» не возвращал на закрытую страницу.' },
      { type: 'session', tag: 'жизнь сессии', section: 'Страницы', title: 'Жизнь <em>сессии</em>', lead: 'Нажимайте «Следующий шаг»: адрес, localStorage и Network.', minutes: 7, steps: P.length, notes: 'Откройте DevTools → Application → Local Storage на живой практике.' },
      { type: 'theory', tag: 'refresh', section: 'Обновление', title: 'Тихое <em>обновление</em>', lead: 'access истёк — пользователь не должен заметить.', minutes: 5,
        code: 'let refreshing: Promise<boolean> | null = null;\n\nfunction refreshOnce() {\n  refreshing ??= (async () => {\n    const res = await fetch(API + "/auth/refresh", {\n      method: "POST", body: JSON.stringify({ refreshToken }), … });\n    if (!res.ok) return false;\n    setSession(await res.json());     // новая пара\n    return true;\n  })().finally(() => { refreshing = null; });\n  return refreshing;\n}',
        items: [['Один раз', 'Повторяем запрос с retry = false — без бесконечного круга.', 'retry'], ['Общий Promise', 'Три 401 — один refresh.', 'deduplication'], ['Не вышло', 'Чистим токены → «Сессия истекла».', 'fallback']],
        notes: 'Это то, что делают axios-интерсепторы в реальных проектах. Мы пишем руками, чтобы понять.' },
      { type: 'theory', tag: 'роль', section: 'Обновление', title: 'Роль на клиенте — <em>не защита</em>', lead: 'Скрыли кнопку — данные всё ещё на сервере.', minutes: 3,
        code: 'function RequireRole({ role, children }) {\n  const me = useMe();\n  if (me.data?.role !== role)\n    return <p className="forbidden">Нет доступа</p>;\n  return children;\n}\n\n// но любой может открыть консоль:\nfetch("/api/admin/users", { headers: { Authorization } })\n// → 403 — потому что @Roles("admin") на СЕРВЕРЕ',
        items: [['Клиент', 'Удобство: не показываем лишнего.', 'UX'], ['Сервер', 'Защита: @Roles и проверка владельца.', 'security'], ['Правило', 'Всё, что на клиенте, можно обойти.', 'never trust the client']],
        notes: 'Свяжите с уроком 13: RolesGuard — настоящая защита.' },
      { type: 'quiz', tag: 'проверка', section: 'Обновление', title: 'Что <em>не так</em>?', lead: 'Кнопка «Выйти».', minutes: 2,
        code: 'function logout() {\n  localStorage.removeItem("access");\n  localStorage.removeItem("refresh");\n  navigate("/login");\n}', question: 'Что забыли?', choices: ['Сказать серверу (POST /auth/logout) и почистить кэш', 'Ничего — токенов нет', 'Перезагрузить страницу', 'Удалить cookie'], correct: 0,
        explain: 'Если refresh украли раньше, им всё ещё можно войти: сервер о выходе не знает. А кэш React Query покажет данные прошлого пользователя.', notes: '' },
      { type: 'guess', tag: 'игра', section: 'Закрепление', title: 'Что <em>будет</em>?', lead: 'Ученик отвечает — кликните по карточке.', minutes: 4, notes: 'Главные: F5, 401 с токеном и без, один refresh, клиентская роль.' },
      { type: 'bugs', tag: 'отладка', section: 'Ошибки', title: 'Почему <em>не так</em>?', lead: 'Ошибки сессии в браузере.', minutes: 4, notes: 'Каждую легко повторить вживую.' },
      { type: 'practice', practice: 'joint', tag: 'вместе', section: 'Практика', title: 'Вместе: <em>вход на странице</em>', lead: 'Токен в каждом запросе, AuthProvider, страница входа, RequireAuth, шапка и выход, плохой токен.', minutes: 35, notes: 'Сценарий — teacher/JOINT-GUIDE.md.' },
      { type: 'practice', practice: 'solo', tag: 'сами', section: 'Практика', title: 'Самостоятельно: <em>регистрация в дневнике</em>', lead: 'Адреса /login и /register, регистрация и сразу вход, шапка с выходом.', minutes: 15, notes: 'Подглядывать в совместную практику можно.' },
      { type: 'glossary', tag: 'словарь', section: 'Итог', title: 'Словарь <em>разработчика</em>', lead: 'Как это называют в документации, на собеседованиях и в команде.', minutes: 3, notes: 'Вы говорите русский термин — группа хором английский.' },
      { type: 'summary', part: 'concepts', tag: 'шпаргалка 1/2', section: 'Итог', title: 'Шпаргалка: <em>главное</em>', lead: 'Весь урок на одном экране.', minutes: 3, notes: 'Пусть сфотографируют или скачают.' },
      { type: 'summary', part: 'exceptions', tag: 'шпаргалка 2/2', section: 'Итог', title: 'Шпаргалка: <em>ловушки</em>', lead: 'Именно эти случаи дают ошибки в домашке.', minutes: 2, notes: 'Спросите 2–3 пункта: «почему так?»' },
      { type: 'end', section: 'Итог', minutes: 1, notes: 'Домашнее задание: защищённые страницы.' },
    ],

    bugs: [
      { title: 'Токен в useState', problem: 'Вошли в приложение, нажали F5 — снова просит войти.', ask: 'Где хранится токен?', bad: 'const [token, setToken] = useState(null);\n// F5 → снова вход', good: 'const [token, setToken] = useState(getToken);\n// getToken читает localStorage', why: 'Состояние React живёт до перезагрузки. localStorage — дольше.' },
      { title: 'Забыли Bearer', problem: 'Токен отправляем, а сервер отвечает 401 «Нужен токен».', ask: 'В каком виде ждут заголовок Authorization?', bad: 'headers: { Authorization: token }', good: 'headers: { Authorization: "Bearer " + token }', why: 'JwtGuard ждёт «Bearer <токен>» — иначе 401 «Нужен токен».' },
      { title: 'Вечный повтор', problem: 'Токен истёк — и запросы обновления пошли без конца.', ask: 'Сколько раз можно повторять запрос?', bad: 'if (res.status === 401) {\n  await refresh();\n  return request(method, path); // и снова 401…\n}', good: 'if (retry && (await refreshOnce()))\n  return request(method, path, body, false);', why: 'Повтор — ровно один. Иначе бесконечный круг запросов.' },
      { title: 'Кэш прошлого', problem: 'Вышли из аккаунта, вошёл другой пользователь — и видит чужие заметки.', ask: 'Что нужно очистить при выходе?', bad: 'logout() { setToken(null); }\n// Бекзат видит заметки Айпери', good: 'logout() { setToken(null);\n  queryClient.removeQueries(); }', why: 'React Query помнит ответы. При смене пользователя — чистим.' },
      { title: 'Вход по кругу', problem: 'Ввели неверный пароль — и получили «Сессия истекла», вход по кругу.', ask: 'Как отличить неверный пароль от истёкшей сессии?', bad: '// 401 на /auth/login → «Сессия истекла»\nif (res.status === 401) logout();', good: 'if (res.status === 401 && token) …\n// без токена 401 — это неверный пароль', why: 'Неверный пароль — не истёкшая сессия. Смотрим, был ли токен.' },
      { title: 'Защита только на клиенте', problem: 'Кнопка «Удалить» видна только админу, а удалить может любой через консоль.', ask: 'Где на самом деле защищают права?', bad: '// кнопка «Удалить» видна только admin\n// а на сервере @Roles нет', good: '@Roles("admin") @Delete(":id") …\n// + RequireRole для удобства', why: 'Клиент можно обойти консолью. Защищает только сервер.' },
    ],

    practice: {
      joint: {
        title: 'Вход на странице', files: 'TASK.ts',
        tasks: [
          ['Токен', 'localStorage', 'Bearer'],
          ['Контекст', 'AuthProvider', 'НОВОЕ'],
          ['Вход', 'LoginPage', '401 / 200'],
          ['Охрана', 'RequireAuth', 'Navigate'],
          ['Кто я', 'useMe', 'staleTime'],
          ['F5', 'useState(getToken)', 'остались'],
          ['Плохой токен', 'auth:expired', 'Вход'],
          ['Итог', 'консоль', '9 строк'],
        ],
      },
      solo: {
        title: 'Регистрация в дневнике', files: 'TASK.ts',
        tasks: [
          ['Адреса', 'Routes', '/register'],
          ['Ссылки', 'Link', 'вход ↔ рег.'],
          ['Регистрация', 'register + login', '201 → 200'],
          ['Ошибки', 'с сервера', '400, 409'],
          ['Шапка', 'useMe', 'Выйти'],
          ['Итог', 'консоль', '6 строк'],
        ],
      },
    },

    glossary: [
      ['Сессия', 'session', '«сешн»', 'вошёл и остался'],
      ['Хранилище браузера', 'localStorage', '«локал сторидж»', 'переживает F5'],
      ['Контекст', 'context', '«контекст»', 'AuthProvider'],
      ['Защищённый маршрут', 'protected route', '«протектед раут»', 'RequireAuth'],
      ['Перенаправление', 'redirect', '«редирект»', '<Navigate to="/login" />'],
      ['Адрес возврата', 'return URL', '«ретёрн ю-ар-эл»', 'state.from'],
      ['Тихое обновление', 'silent refresh', '«сайлент рефреш»', '401 → refresh → повтор'],
      ['Повтор запроса', 'retry', '«ретрай»', 'ровно один'],
      ['Гонка', 'race condition', '«рейс кондишн»', 'два refresh сразу'],
      ['Межсайтовый скрипт', 'XSS', '«икс-эс-эс»', 'чужой JS читает localStorage'],
      ['Куки только для HTTP', 'httpOnly cookie', '«эйч-ти-ти-пи онли»', 'JS не видит'],
      ['Выход', 'logout', '«логаут»', 'POST /auth/logout'],
      ['Вложенный маршрут', 'nested route', '«нестед раут»', '<Outlet />'],
      ['Не доверяй клиенту', 'never trust the client', '«невер траст»', 'защита — на сервере'],
    ],

    summary: [
      ['Токен', 'storage', ['localStorage — переживает F5.', '`useState(getToken)` при старте.', 'В запросе — `Authorization: Bearer …`.']],
      ['Контекст', 'AuthProvider', ['`login(token)`, `logout()`, `useAuth()`.', 'Выход чистит кэш: `removeQueries()`.', '`useMe()` с `staleTime: Infinity`.']],
      ['Охрана', 'RequireAuth', ['Нет токена → `<Navigate to="/login" />`.', '`state.from` — вернуть после входа.', 'Сначала `/me` — жив ли токен.']],
      ['401', 'expired', ['401 с токеном — не 401 при входе.', 'Чистим токены, событие `auth:expired`.', 'На входе — «Сессия истекла».']],
      ['Refresh', 'silent refresh', ['401 → refresh → повтор один раз.', 'Общий Promise на все запросы.', 'Не вышло — конец сессии.']],
      ['Роль', 'client role', ['`RequireRole` — удобство, не защита.', 'Защита — `@Roles` на сервере.', 'Выход — сначала `POST /auth/logout`.']],
    ],
    exceptions: [
      'Токен в useState пропадает после F5 — храним в localStorage.',
      'Заголовок — "Bearer " + токен, с пробелом.',
      '401 при входе (неверный пароль) — не «сессия истекла».',
      'При выходе чистим кэш React Query — иначе данные прошлого пользователя.',
      'useMe без staleTime — лишний запрос /me на каждой странице.',
      'Повтор после refresh — ровно один, иначе бесконечный круг.',
      'Два 401 одновременно — один refresh (общий Promise).',
      'Navigate с replace — «Назад» не вернёт на закрытую страницу.',
      'RequireRole скрывает страницу, но данные защищает только сервер.',
      'localStorage читает любой JS страницы — берегитесь XSS.',
    ],
  };
})();
