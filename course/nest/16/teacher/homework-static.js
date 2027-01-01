// Nest #16, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется.
// Ступень 5: имена файлов, функций и ключей кэша ученик выбирает сам, поэтому ищем по адресам, текстам и действиям
const r = (m, p) => c.route(m, p), own = (m, p) => c.own(m, p), add = r('POST', '/favorites/:id'), list = r('GET', '/favorites'), drop = r('DELETE', '/favorites/:id');
const movie = c.page('MoviePage'), LINK = /^(Nav)?Link$/;
const sends = (method, part) => c.calls(/./, (x) => x.says(method) && x.says(part)).ok;
step(1);
need('DELETE /movies/:id: только admin, ответ 204', () => own('DELETE', '/movies/:id').decorated('Roles', (d) => d.deep().says(/^admin$/)).ok && own('DELETE', '/movies/:id').decorated('HttpCode', (d) => d.code(204)).ok);
need('DELETE /movies/:id: фильм удаляется из базы, нет фильма: 404', () => r('DELETE', '/movies/:id').db('movie', /^delete/).ok && r('DELETE', '/movies/:id').code(404));
step(2);
need('модуль избранного подключён в AppModule', () => c.modulesWith('AppModule', 'imports', /fav/i));
need('POST /favorites/:movieId: запись в favorite, чей список, известно из токена (sub)', () => add.db('favorite', /^(create|upsert)/).ok && own('POST', '/favorites/:id').decorated('CurrentUser').ok && add.uses('sub'));
need('в ответе count: сколько фильмов в списке', () => add.uses('count'));
need('второй раз: 409 «Уже в избранном»', () => add.says('Уже в избранном') && add.code(409));
need('нет фильма: 404', () => add.code(404));
step(3);
need('GET /favorites: фильмы того, кто вошёл', () => list.uses('sub', 'movie') && (list.db('favorite', 'findMany', (x) => x.deep().uses(/^user/)).ok || list.db('movie', 'findMany').ok || list.db('user', /^find/).ok));
need('DELETE /favorites/:movieId: удаление только у того, кто вошёл, ответ 204', () => own('DELETE', '/favorites/:id').decorated('HttpCode', (d) => d.code(204)).ok && drop.db('favorite', /^delete/, (x) => x.deep().uses(/^user/)).ok && drop.uses('sub'));
step(4);
need('адрес /favorites и ссылка «Избранное»', () => c.tag('Route').says(/^\/?favorites$/) && c.tag(LINK).says('Избранное'));
need('страница просит избранное у сервера, пустой список: «Пока пусто»', () => sends(/^GET$/i, /^\/favorites$/) && c.says('Пока пусто'));
need('страница избранного закрыта для гостя (RequireAuth)', () => c.tag('RequireAuth').ok || c.tag('Navigate').size > 3);
step(5);
need('кнопка «В избранное» и «Убрать из избранного»', () => c.says(/^\s*В избранное\s*$/, 'Убрать из избранного'));
need('кнопка отправляет POST и DELETE /favorites/…', () => sends(/^POST$/i, /\/favorites\//) && sends(/^DELETE$/i, /\/favorites\//));
need('при выходе список уходит из кэша', () => c.calls('clear').ok || c.calls(/^(removeQueries|resetQueries)$/).size > 1 || c.calls(/^(removeQueries|resetQueries)$/, (x) => !x.says(/^me$/)).ok || c.calls('useQuery', (x) => x.prop('queryKey').says(/fav/i) && x.prop('queryKey').uses(/token|user|me|email/i)).ok);
step(6);
need('кнопка «Удалить фильм» только для admin, отправляет DELETE /movies/…', () => movie.tag('button').says('Удалить фильм') && movie.says(/^admin$/) && sends(/^DELETE$/i, /\/movies\//));
need('после удаления: каталог обновлён, человек в каталоге', () => movie.calls(/^(invalidateQueries|refetchQueries|removeQueries|resetQueries|setQueryData|clear)$/, (x) => x.deep().says(/^movies$/) || !x.arg(0).ok).ok && movie.uses('useNavigate'));
need('ответ 404: «Фильм не найден» и ссылка «В каталог», другая ошибка показана иначе', () => movie.code(404) && movie.says('Фильм не найден', 'В каталог') && movie.uses('status'));
