// Nest #11, самостоятельно: проверка по коду (engine/code-check.js), код не выполняется
const r = (m, p) => c.route(m, p), reg = r('POST', '/auth/register'), login = r('POST', '/auth/login'), del = r('POST', '/auth/delete-account');
step(1);
need('модель Member: email с @unique, name, passwordHash', () => /@unique/.test(c.model('Member', 'email')) && /^name String/.test(c.model('Member', 'name')) && /^passwordHash String/.test(c.model('Member', 'passwordHash')));
need('модель Member: role String @default("member")', () => /@default\("member"\)/.test(c.model('Member', 'role')));
need('миграция в папке prisma/migrations', () => c.migrations(1));
step(2);
need('код приглашения METALABS-2026: ForbiddenException("Неверный код приглашения")', () => reg.says(/^METALABS-2026$/) && reg.news('ForbiddenException', (e) => e.deep().says('Неверный код приглашения')).ok);
need('первый участник admin: member.count', () => reg.db('member', /^(count|find)/).ok && reg.says(/^admin$/));
need('пароль через bcrypt.hash, member.create', () => reg.calls(/^(hash|hashSync)$/).ok && reg.db('member', 'create').ok);
need('код P2002: ConflictException("Email уже занят")', () => reg.says(/^P2002$/) && reg.news('ConflictException', (e) => e.deep().says('Email уже занят')).ok);
step(3);
need('GET /members: member.findMany с select', () => r('GET', '/members').db('member', 'findMany').ok && r('GET', '/members').uses(/^(select|omit)$/));
step(4);
need('POST /auth/login: bcrypt.compare', () => login.calls(/^(compare|compareSync)$/));
need('UnauthorizedException("Неверный email или пароль")', () => login.news('UnauthorizedException', (e) => e.deep().says('Неверный email или пароль')));
step(5);
need('POST /auth/delete-account: сначала сверка пароля (compare)', () => del.calls(/^(compare|compareSync)$/));
need('POST /auth/delete-account: member.delete', () => del.db('member', /^delete/));
