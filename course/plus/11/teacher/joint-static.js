// Next.js #3, вместе: проверка по коду (engine/code-check.js), код не выполняется
// at(файл): файл по пути вместе с тем, что он вызывает и рисует; actions: функции с "use server"; ui: файлы для браузера ("use client")
const file = (re) => c.pick((n) => re.test(n.fileName || "")), at = (re) => file(re).deep();
const starts = (n, word) => (n.statements || n.body?.statements)?.[0]?.expression?.text === word;
const actions = c.pick((n) => starts(n, "use server")).deep();
const ui = c.pick((n) => n.fileName && starts(n, "use client")).deep();
const method = (re, name) => file(re).pick((n) => n.name?.text === name).deep();
const R = /(^|\/)app\/api\/bookings\/route\.ts$/, P = /(^|\/)app\/page\.tsx$/;
step(1);
need('app/api/bookings/route.ts: функция GET отдаёт записи через json', () => method(R, 'GET').calls('json').ok && method(R, 'GET').calls('readBookings').ok);
step(2);
need('POST читает тело запроса, сохраняет и отвечает 201', () => method(R, 'POST').calls('json').size >= 2 && method(R, 'POST').calls('saveBookings').ok && method(R, 'POST').num(201));
need('ошибка: код 400 и поле error', () => method(R, 'POST').num(400) && method(R, 'POST').uses('error'));
need('правила: длина имени, время из TIMES, время свободно', () => method(R, 'POST').uses('length', 'TIMES', 'time') && method(R, 'POST').calls(/^(some|find|findIndex|filter|every|includes)$/).ok);
step(3);
need('серверное действие ("use server") читает поля name и time', () => actions.calls('get').ok && actions.says('name', 'time'));
need('действие проверяет данные, сохраняет и вызывает revalidatePath', () => actions.uses('TIMES') && actions.calls('saveBookings').ok && actions.calls(/^(revalidatePath|refresh)$/).ok);
need('страница: h1, форма с action, поле name, select и список', () => at(P).tag('h1').says('Запись в барбершоп') && at(P).tag('form').uses('action') && at(P).tag('select').ok && at(P).tag('li').uses('time', 'name'));
step(4);
need('форма в файле с "use client" и useActionState', () => ui.calls('useActionState').ok && ui.tag('form').uses('action'));
need('причина видна на странице, имя остаётся в поле (defaultValue)', () => ui.uses('error') && ui.tag('input').uses('defaultValue'));
step(5);
need('кнопка: disabled и «Записываем…»', () => ui.tag('button').uses('disabled') && ui.says('Записываем'));
step(6);
need('DELETE сверяет x-admin-code с process.env.ADMIN_CODE', () => method(R, 'DELETE').uses('ADMIN_CODE') && method(R, 'DELETE').says(/^x-admin-code$/i));
need('неверный код: 401', () => method(R, 'DELETE').num(401));
need('самого кода в проекте нет', () => c.tag(/./).ok && !/britva-2027/.test(c.text(/\.tsx?$/).replace(/\/\/.*/g, '')));
