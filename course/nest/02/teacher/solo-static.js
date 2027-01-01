// Nest #2, самостоятельно: проверка по коду (engine/code-check.js), код не выполняется
const own = c.route('GET', '/books'), list = c.route('GET', '/books');
step(1);
need('параметр author, поиск без учёта регистра', () => list.uses('author') && (list.calls(/^to(Locale)?(Lower|Upper)Case$/).ok || list.news('RegExp').ok));
need('параметр available: ParseBoolPipe({ optional: true })', () => own.news('ParseBoolPipe').ok && own.uses('available'));
skip(2, 'писать нечего: маршрут уже есть в заготовке');
// шаги 3 и 4 появились 01.01.2027: в работах, сданных раньше, этих маршрутов нет, и они не должны терять баллы
skip(3, 'новый шаг: ученик сверяет ответы в npm run check:api');
skip(4, 'новый шаг: ученик сверяет ответы в npm run check:api');
step(5);
need('маршрут POST /books с @Body()', () => c.own('POST', '/books').decorated('Body'));
need('неверные данные: BadRequestException("Нужны title, author и год не из будущего")', () => c.route('POST', '/books').news('BadRequestException', (e) => e.deep().says('Нужны title, author и год не из будущего')));
need('год сравнивается с текущим: getFullYear()', () => c.route('POST', '/books').calls('getFullYear'));
step(6);
need('маршрут PUT /books/:id', () => c.route('PUT', '/books/:id'));
need('PUT /books/:id: та же проверка полей', () => c.route('PUT', '/books/:id').says('Нужны title, author и год не из будущего'));
need('нет available: «PUT заменяет целиком: нужен и available»', () => c.route('PUT', '/books/:id').says('PUT заменяет целиком'));
step(7);
need('маршрут PATCH /books/:id', () => c.route('PATCH', '/books/:id'));
need('PATCH /books/:id: меняются только присланные поля', () => c.route('PATCH', '/books/:id').merges());
step(8);
need('маршрут DELETE /books/:id с @HttpCode(204)', () => c.own('DELETE', '/books/:id').decorated('HttpCode', (d) => d.code(204)));
need('DELETE /books/:id: нет книги, ответ 404', () => c.route('DELETE', '/books/:id').code(404));
