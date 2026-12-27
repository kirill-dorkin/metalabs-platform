// Nest #7, фича «Отзывы»: проверка по коду (engine/code-check.js), код не выполняется
const dto = c.dto('POST', '/movies/:id/reviews', 'Body'), rate = c.route('GET', '/movies/:id/rating');
step(1);
need('ReviewsModule: imports: [MoviesModule]', () => c.modulesWith('ReviewsModule', 'imports', 'MoviesModule'));
need('AppModule: imports: [ReviewsModule]', () => c.modulesWith('AppModule', 'imports', 'ReviewsModule'));
need('маршрут GET /movies/:id/reviews', () => c.route('GET', '/movies/:id/reviews'));
need('ReviewsService получает MoviesService, фильм ищет findOne', () => c.cls('ReviewsService', 'ReviewsController').injects('MoviesService') && c.route('GET', '/movies/:id/reviews').calls('findOne').ok);
step(2);
need('DTO отзыва, author: от 2 до 40 символов', () => dto.field('author').num(2, 40));
need('DTO отзыва, rating: целое от 1 до 5', () => dto.field('rating').decorated('IsInt').ok && dto.field('rating').num(1, 5));
need('DTO отзыва, text: от 3 до 300 символов', () => dto.field('text').num(3, 300));
need('маршрут POST /movies/:id/reviews: @Body() с классом DTO', () => dto);
step(3);
need('маршрут GET /movies/:id/rating', () => rate);
need('ответ с полями movieId, count, avg; без отзывов null', () => rate.uses('movieId', 'count', 'avg') && rate.has('NullKeyword'));
step(4);
need('маршрут DELETE /reviews/:id с @HttpCode(204)', () => c.own('DELETE', '/reviews/:id').decorated('HttpCode', (d) => d.code(204)));
need('нет отзыва: NotFoundException("Нет отзыва …")', () => c.route('DELETE', '/reviews/:id').news('NotFoundException', (e) => e.deep().says('Нет отзыва')));
skip(5, 'писать нечего: страницу /docs смотрят в браузере');
