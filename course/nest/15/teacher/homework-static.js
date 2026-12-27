// Nest #15, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
const auth = c.fn('RequireAuth'), role = c.fn('RequireRole'), login = c.page('LoginPage');
step(1);
need('RequireAuth: Navigate на /login со state { from }', () => auth.uses('from') && auth.tag('Navigate').says(/^\/login$/));
need('LoginPage: useLocation, from, после входа navigate(from)', () => login.calls('useLocation').ok && login.uses('from') && login.uses('navigate'));
step(2);
need('RequireRole: роль из useMe, «Нет доступа»', () => role.uses('role') && role.uses('useMe') && role.says('Нет доступа'));
need('App: страница admin внутри RequireRole role="admin"', () => c.tag('RequireRole').ok && (c.tag('RequireRole').says(/^admin$/) || role.says(/^admin$/)));
step(3);
need('setSession: localStorage, ключи access и refresh', () => c.uses('setSession') && c.calls('setItem').ok && c.says(/^access$/, /^refresh$/));
need('обновление пары: запрос POST /auth/refresh', () => c.says(/\/auth\/refresh$/));
need('одно обновление на все запросы: общий Promise (refreshing)', () => c.says(/\/auth\/refresh$/) && (c.has('QuestionQuestionEqualsToken') || c.calls('finally').ok || c.uses(/refresh(ing|Promise)/i)));
need('request: после ответа 401 обновить пару и повторить один раз (retry)', () => c.fn('request').code(401) && c.fn('request').calls('request').ok);
step(4);
need('api.logout: запрос POST /auth/logout', () => c.says(/\/auth\/logout$/));
need('AuthProvider: logout вызывает api.logout()', () => c.says(/\/auth\/logout$/) && c.fn('AuthProvider').calls('logout').ok);
