// Nest #12, самостоятельно: проверка по коду (engine/code-check.js), код не выполняется
const r = (m, p) => c.route(m, p), dto = c.cls('EntryDto'), one = r('GET', '/entries/:id'), upd = r('PATCH', '/entries/:id');
step(1);
need('модель Entry: text, mood Int, userId, связь user с onDelete: Cascade', () => /^text String/.test(c.model('Entry', 'text')) && /^mood Int/.test(c.model('Entry', 'mood')) && /^userId Int/.test(c.model('Entry', 'userId')) && /onDelete:\s*Cascade/.test(c.model('Entry', 'user')));
need('миграция в папке prisma/migrations', () => c.migrations(1));
need('EntryDto.text: от 1 до 500 символов', () => dto.field('text').num(500));
need('EntryDto.mood: целое, @Min(1), @Max(5)', () => dto.field('mood').decorated('IsInt').ok && dto.field('mood').num(1, 5));
need('POST /entries: entry.create с userId', () => r('POST', '/entries').db('entry', 'create').ok && r('POST', '/entries').uses('userId'));
need('AppModule: imports: [DiaryModule]', () => c.modulesWith('AppModule', 'imports', 'DiaryModule'));
step(2);
need('GET /entries: только свои, where по userId', () => r('GET', '/entries').db('entry', 'findMany').ok && r('GET', '/entries').uses('where', 'userId'));
need('GET /entries/:id: ищем по id и userId', () => one.db('entry', /^find/).ok && one.uses('userId'));
need('нет записи: NotFoundException("Нет записи …")', () => one.news('NotFoundException', (e) => e.deep().says('Нет записи')));
need('PATCH /entries/:id: entry.update, чужая запись, ответ 404', () => upd.db('entry', /^update/).ok && upd.uses('userId') && upd.code(404));
need('UpdateEntryDto extends PartialType(EntryDto)', () => c.cls('UpdateEntryDto').uses('PartialType', 'EntryDto'));
step(3);
need('GET /auth/me: _count записей (entries)', () => r('GET', '/auth/me').uses('_count', 'entries'));
