// Nest #16, вместе: проверка по коду (engine/code-check.js), код не выполняется
const r = (m, p) => c.route(m, p), own = (m, p) => c.own(m, p), cat = c.page('CatalogPage'), app = c.page('App');
step(1);
need('app.use(helmet())', () => c.calls('use', (x) => x.deep().uses('helmet')));
need('ValidationPipe: whitelist, forbidNonWhitelisted, transform', () => c.validation('whitelist', 'forbidNonWhitelisted', 'transform'));
step(2);
need('GET /movies и GET /movies/:id: @Public()', () => own('GET', '/movies').decorated('Public').ok && own('GET', '/movies/:id').decorated('Public').ok);
need('POST /movies: @Roles("admin")', () => own('POST', '/movies').decorated('Roles', (d) => d.deep().says(/^admin$/)));
step(3);
need('CatalogPage: useQuery с ключом movies и staleTime, список ul', () => cat.calls('useQuery', (x) => x.deep().says(/^movies$/)).ok && c.uses('staleTime') && cat.tag('ul').ok);
need('App: Route / без RequireAuth и Route /login', () => c.tag('Route').says(/^\/login$/) && app.uses('CatalogPage') && !app.tag('RequireAuth').ok);
need('шапка: ссылка «Войти» на /login и кнопка «Выйти»', () => app.tag('header').ok && app.tag('Link').says(/^\/login$/) && app.tag('button').says('Выйти'));
need('вход кладёт профиль в кэш: queryClient.setQueryData', () => c.calls('setQueryData', (x) => x.deep().says(/^me$/)));
need('выход убирает из кэша только me: removeQueries({ queryKey: ["me"] })', () => c.calls('removeQueries', (x) => x.deep().says(/^me$/)));
step(4);
need('форма только для admin: role === "admin"', () => cat.uses('useMe', 'role') && cat.says(/^admin$/) && cat.tag('form').ok);
need('поля title, year и select genre, кнопка «Добавить»', () => cat.tag('input').ok && cat.tag('select').ok && cat.uses('title', 'year', 'genre') && cat.tag('button').says('Добавить'));
need('useMutation с addMovie, потом список обновляется (invalidateQueries)', () => cat.calls('useMutation', (x) => x.deep().uses('addMovie')).ok && cat.calls(/^(invalidateQueries|refetch|refetchQueries|setQueryData)$/).ok);
need('текст ошибки сервера на странице', () => cat.tag(/./).uses('error'));
