// Nest #13, вместе: проверка по коду (engine/code-check.js), код не выполняется
const r = (m, p) => c.route(m, p), seed = c.fn('seed'), login = r('POST', '/auth/login'), guard = c.having('canActivate').deep(), role = r('PATCH', '/admin/users/:id/role');
step(1);
need('модель User: role String @default("user")', () => /@default\("?user"?\)/.test(c.model('User', 'role')));
need('миграция в папке prisma/migrations', () => c.migrations(1));
need('seed: user.upsert, admin@metalabs.kg, роль admin, хэш пароля', () => seed.db('user', 'upsert').ok && seed.says('admin@metalabs.kg', /^admin$/) && seed.calls(/^(hash|hashSync)$/).ok);
need('POST /auth/login: в токене есть role', () => login.calls(/^(signAsync|sign)$/).ok && login.uses('role'));
need('GET /auth/me: в ответе есть role', () => r('GET', '/auth/me').uses('role'));
step(2);
need('декоратор Roles: SetMetadata', () => c.fn('Roles').calls('SetMetadata').ok || c.fn('Roles').calls('createDecorator').ok);
need('RolesGuard: canActivate с Reflector, 403 «Нужна роль: …»', () => guard.news('ForbiddenException', (e) => e.deep().says('Нужна роль')));
need('RolesGuard подключён через APP_GUARD', () => c.provides('APP_GUARD', 'useClass', 'RolesGuard'));
need('маршрут GET /admin/users с @Roles("admin")', () => c.own('GET', '/admin/users').decorated('Roles').ok);
need('GET /admin/users: user.findMany без хэша (select)', () => r('GET', '/admin/users').db('user', 'findMany').ok && r('GET', '/admin/users').uses(/^(select|omit)$/));
step(3);
need('DELETE /notes/:id: удалить может владелец или admin', () => r('DELETE', '/notes/:id').uses('role') && r('DELETE', '/notes/:id').says(/^admin$/));
need('RoleDto.role: user или admin (@IsIn)', () => c.cls('RoleDto').field('role').decorated(/^(IsIn|IsEnum)$/));
need('PATCH /admin/users/:id/role: user.update', () => role.db('user', 'update'));
need('нет пользователя: NotFoundException("Нет пользователя …")', () => role.news('NotFoundException', (e) => e.deep().says('Нет пользователя')));
