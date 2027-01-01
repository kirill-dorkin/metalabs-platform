// Nest #15, самостоятельно: проверка по коду (engine/code-check.js), код не выполняется
const reg = c.page('RegisterPage');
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
need('RegisterPage: ответ 409, ссылка «Войти с этим email»', () => (reg.code(409) || reg.says(/уже занят/i)) && reg.tag('Link').says(/Войти с этим email/i));
need('LoginPage: email из useLocation().state', () => c.page('LoginPage').calls('useLocation').ok);
