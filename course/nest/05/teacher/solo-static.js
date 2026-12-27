// Nest #5, самостоятельно: проверка по коду (engine/code-check.js), код не выполняется
const guard = c.having('canActivate').deep(), filter = c.withDec('Catch');
step(1);
need('guard с методом canActivate читает заголовок x-user', () => guard.says(/x-user/i));
need('нет имени: UnauthorizedException("Представьтесь: заголовок x-user")', () => guard.news('UnauthorizedException', (e) => e.deep().says('Представьтесь')));
need('@UseGuards(UserGuard) над контроллером заметок', () => c.own('GET', '/notes').decorated('UseGuards').ok || c.uses('APP_GUARD'));
step(2);
need('декоратор User: createParamDecorator', () => c.fn('User').calls('createParamDecorator'));
need('в контроллере @User() вместо @Headers("x-user")', () => c.withDec('Controller').decorated('User').ok && !c.withDec('Controller').decorated('Headers', (d) => d.says(/x-user/i)).ok);
step(3);
need('DELETE /notes/:id: ForbiddenException("Чужая заметка")', () => c.route('DELETE', '/notes/:id').news('ForbiddenException', (e) => e.deep().says('Чужая заметка')));
step(4);
need('фильтр с декоратором @Catch', () => filter);
need('ответ { error: { status, message, path } }', () => filter.deep().uses('error', 'status', 'message', 'path'));
need('подключение: APP_FILTER', () => c.provides('APP_FILTER', 'useClass') || c.calls('useGlobalFilters').ok || c.provides('APP_FILTER', 'useValue'));
step(5);
need('middleware пишет в журнал метод и адрес запроса, зовёт next()', () => c.calls('next').ok && c.uses('method') && c.uses(/^(originalUrl|url|baseUrl|path)$/) && c.calls('apply').deep().calls('add').ok);
need('AppModule: consumer.apply(…).forRoutes("notes")', () => c.calls('apply').ok && c.calls('forRoutes').ok);
