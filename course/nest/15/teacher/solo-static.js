// Nest #15, самостоятельно: проверка по коду (engine/code-check.js), код не выполняется
const reg = c.page('RegisterPage'), diary = c.page('DiaryPage');
step(1);
need('App: Route для /login, /register и /', () => c.tag('Route').says(/^\/?login$/, /^\/?register$/, /^\/$/));
need('страница / внутри RequireAuth, остальные адреса: Navigate', () => c.page('App').tag('RequireAuth').ok && c.tag('Route').says(/^\*$/) && c.page('App').tag('Navigate').ok);
need('LoginPage: ссылка «Регистрация» на /register', () => c.page('LoginPage').tag('Link').says(/^\/register$/));
step(2);
need('RegisterPage: форма, поля name, email, password, кнопка «Создать аккаунт»', () => reg.tag('form').ok && reg.tag(/^(input|[A-Z]\w*)$/).says(/^name$/, /^email$/, /^password$/) && reg.tag('button').says('Создать аккаунт'));
need('RegisterPage: useMutation, api.register, потом api.login', () => reg.calls('useMutation').ok && reg.calls('register').ok && reg.calls('login').ok);
need('после входа navigate("/"), уже вошли: Navigate на /', () => reg.calls('useNavigate').ok && reg.tag('Navigate').ok);
need('RegisterPage: текст ошибки и ссылка «Войти» на /login', () => (reg.uses('error') || reg.tag(/./).says(/\berror\b/)) && reg.tag('Link').says(/^\/login$/));
step(3);
need('DiaryPage: header с именем (useMe)', () => diary.tag('header').ok && diary.uses('useMe'));
need('DiaryPage: кнопка «Выйти», logout()', () => diary.tag('button').says('Выйти') && diary.uses('logout'));
