// Nest #15, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
const auth = c.fn('RequireAuth'), login = c.page('LoginPage'), notes = c.page('NotesPage');
// функции, в которых есть этот текст (без того, что они вызывают)
const saying = (t) => c.pick((n) => !!n.body && c.pick((x) => x === n).says(t));
// меню: там, где написано «Админка»; ссылки вынесены в список: там, где «Выйти»
const menu = saying('Админка').ok ? saying('Админка') : saying('Выйти');
// кто показывает «Нет доступа»: имя этого компонента ученик выбирает сам
const deny = saying('Нет доступа'), names = deny.roots.map((n) => (n.name || n.parent.name)?.getText());
// вторая дорога на главную осталась из заготовки: if (token) return <Navigate to="/" />, token из useAuth(). Срабатывает сразу после входа.
// Переход в useEffect или setTimeout идёт после неё и её перебивает: такую работу пропускаем
const homeGuard = login.pick((n) => {
  const name = n.thenStatement && n.getText().match(/^if\s*\(\s*!*([\w.]+)\s*\)\s*\{?\s*return\s*\(?\s*<Navigate\b[^>]*?\bto=\{?["']\/["']/)?.[1].split('.')[0];
  return !!name && login.calls('useAuth').roots.some((x) => new RegExp('\\b' + name + '\\b').test(x.parent.name?.getText() || ''));
});
// обмен через request без отметки «не повторять»: на 401 request ждёт обмен, а обмен ждёт request
const text = (name) => c.pick((n) => name.test(n.name?.getText() || '') && !!(n.body || n.initializer)).roots.map((n) => n.getText()).join('\n');
const waitsItself = c.pick((n) => n.expression?.getText() === 'request' && n.arguments?.length < 4 && /auth\/refresh/.test(n.arguments[1]?.getText() || ''));
step(1);
need('меню: ссылка «Админка» показана по условию, по роли', () => menu.has('AmpersandAmpersandToken') || menu.has('ConditionalExpression') || menu.has('IfStatement') || menu.calls('filter').ok);
step(2);
need('охрана страниц: адрес, куда человек шёл, запоминается и уходит на /login', () => (auth.calls('useLocation').ok || auth.uses('pathname')) && auth.tag('Navigate').says(/^\/login/));
need('LoginPage: после входа переход на запомненный адрес', () => (login.calls(/^use(Location|SearchParams)$/).ok || login.uses('sessionStorage')) && login.uses('navigate'));
need('LoginPage: кто уже вошёл, тоже уходит на запомненный адрес, а не на главную', () => !homeGuard.ok || login.calls(/^(useEffect|setTimeout)$/).ok);
step(3);
need('«Нет доступа» тем, у кого другая роль', () => deny.ok && deny.deep().uses('role'));
need('страница /admin закрыта для всех, кроме роли admin', () => deny.deep().says(/^admin$/) || names.some((x) => c.tag(x).says(/^admin$/)));
step(4);
need('вход хранит оба токена: ключи access и refresh в localStorage', () => c.calls('setItem').ok && c.says(/^access$/, /^refresh$/));
need('выход стирает обе записи', () => c.says(/^access$/, /^refresh$/) && (c.calls('removeItem').ok || c.calls('clear').ok));
step(5);
need('новая пара: запрос POST /auth/refresh', () => c.says(/\/auth\/refresh$/));
need('одно обновление на все запросы: общий Promise', () => c.says(/\/auth\/refresh$/) && (c.has('QuestionQuestionEqualsToken') || c.calls('finally').ok || c.uses(/refresh(ing|Promise)/i)));
need('request: после ответа 401 обновить пару и повторить запрос один раз', () => c.fn('request').code(401) && c.fn('request').calls('request').ok);
step(6);
need('выход на сервере: запрос POST /auth/logout', () => c.says(/\/auth\/logout$/));
need('кнопка «Выйти» сначала сообщает серверу', () => c.says(/\/auth\/logout$/) && c.fn('AuthProvider').calls('logout').ok);
need('обмен токена отправлен не через request: иначе при отказе он ждёт сам себя', () => !waitsItself.ok || /path[^;{]*(===|!==|includes|startsWith|endsWith)/.test(text(/^request$/)) || /removeItem|clear\(|\(null\)/.test(text(/refresh/i)));
step(7);
need('NotesPage: у заметки кнопка «Удалить»', () => notes.tag('button').says('Удалить'));
need('удаление: запрос DELETE через useMutation', () => c.says(/^DELETE$/i) && notes.calls('useMutation').ok);
need('список загружается заново и после удачи, и после отказа', () => notes.calls(/^(invalidateQueries|refetch|refetchQueries)$/).ok && (notes.uses('onSettled') || notes.uses('onError') || notes.uses('finally') || notes.has('TryStatement') || notes.calls('useEffect').ok));
need('отказ сервера виден над списком', () => notes.uses(/error/i) && notes.uses('message'));
