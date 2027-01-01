// Nest #7, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется.
// Ступень 5: способ выбирает ученик, поэтому имена модулей, guard и декораторов не спрашиваем, смотрим на маршрут и всё, что он вызывает
const upd = c.dto('PATCH', '/movies/:id', 'Body'), fix = c.route('PATCH', '/movies/:id');
const list = c.route('GET', '/favorites'), add = c.route('POST', '/favorites/:id'), del = c.route('DELETE', '/favorites/:id');
// @ApiHeader не подходит: имя пришлось бы вписывать у каждого адреса
const IN_DOCS = 'ApiSecurity';
step(1);
need('маршрут PATCH /movies/:id: тело описано своим классом DTO', () => upd);
need('поля при исправлении не обязательны: можно прислать один год', () => upd.uses('PartialType') || upd.uses('IsOptional'));
need('PATCH /movies/:id: нет фильма, ответ 404', () => fix.code(404));
step(2);
need('маршрут DELETE /movies/:id отвечает 204', () => c.own('DELETE', '/movies/:id').decorated('HttpCode', (d) => d.code(204)));
need('DELETE /movies/:id: нет фильма, ответ 404', () => c.route('DELETE', '/movies/:id').code(404));
step(3);
need('маршрут GET /favorites', () => list);
need('имя зрителя берётся из заголовка x-user', () => list.says(/x-user/i));
need('нет имени: ответ 401 «Представьтесь: заголовок x-user»', () => list.code(401) && list.says('Представьтесь'));
step(4);
need('маршрут POST /favorites/:movieId', () => add);
need('нет имени: ответ 401 и здесь', () => add.code(401) && add.says('Представьтесь'));
need('нет фильма в каталоге: ответ 404', () => add.code(404));
need('уже есть: ответ 409 «Уже в избранном»', () => add.code(409) && add.says('Уже в избранном'));
need('общая охрана пропускает /favorites без ключа клуба', () => c.having('canActivate').uses('Reflector') || c.having('canActivate').deep().says(/favorites/));
step(5);
need('маршрут DELETE /favorites/:movieId отвечает 204', () => c.own('DELETE', '/favorites/:id').decorated('HttpCode', (d) => d.code(204)));
need('нет имени: ответ 401 и здесь', () => del.code(401));
step(6);
// список по номерам через findOne падает с 404, когда фильм убрали; убрать фильм из списков при DELETE /movies тоже верно
need('GET /favorites: убранный фильм пропущен, а не ответ 404 на весь список', () => list.ok && (!list.code(404) || list.catches() || list.calls(/^(filter|some|flatMap|reduce)$/).ok || list.has('ForOfStatement') || c.route('DELETE', '/movies/:id').uses(/fav/i)));
step(7);
need('/docs отправляет ключ: PATCH и DELETE /movies/:id', () => fix.uses(IN_DOCS) && c.route('DELETE', '/movies/:id').uses(IN_DOCS));
need('Authorize знает имя зрителя: схема с заголовком x-user', () => c.calls(/^add(ApiKey|Security)$/, (x) => x.deep().says(/^x-user$/i)));
need('/docs отправляет имя: GET, POST и DELETE /favorites', () => list.uses(IN_DOCS) && add.uses(IN_DOCS) && del.uses(IN_DOCS));
