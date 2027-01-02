// Next.js #3, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
// at(файл): файл по пути вместе с тем, что он вызывает и рисует; actions: функции с "use server"; ui: файлы для браузера ("use client")
const file = (re) => c.pick((n) => re.test(n.fileName || "")), at = (re) => file(re).deep();
const starts = (n, word) => (n.statements || n.body?.statements)?.[0]?.expression?.text === word;
const actions = c.pick((n) => starts(n, "use server")).deep();
const ui = c.pick((n) => n.fileName && starts(n, "use client")).deep();
const method = (re, name) => file(re).pick((n) => n.name?.text === name).deep();
const R = /(^|\/)app\/api\/orders\/route\.ts$/, P = /(^|\/)app\/page\.tsx$/;
step(1);
need('app/api/orders/route.ts: GET отдаёт заявки через json', () => method(R, 'GET').calls('json').ok && method(R, 'GET').calls('readOrders').ok);
step(2);
need('POST сохраняет заявку и отвечает 201', () => method(R, 'POST').calls('json').size >= 2 && method(R, 'POST').calls('addOrder').ok && method(R, 'POST').num(201));
need('ошибка: код 400 и errors', () => method(R, 'POST').num(400) && method(R, 'POST').uses('errors'));
need('правила: текст, модель от двух букв, описание от десяти', () => method(R, 'POST').uses('length') && (method(R, 'POST').num(10) || method(R, 'POST').num(9)) && method(R, 'POST').says('string'));
step(3);
need('серверное действие ("use server") сохраняет заявку и обновляет страницу', () => actions.calls('get').ok && actions.calls('addOrder').ok && actions.calls(/^(revalidatePath|refresh)$/).ok);
need('то же действие проверяет данные', () => actions.uses('length') && (actions.num(10) || actions.num(9)));
need('страница: h1, форма с action, textarea и список', () => at(P).tag('h1').says('Ремонт телефонов') && at(P).tag('form').uses('action') && at(P).tag('textarea').ok && at(P).tag('li').uses('model', 'problem'));
step(4);
need('форма в файле с "use client" и useActionState', () => ui.calls('useActionState').ok && ui.tag('form').uses('action'));
need('оба поля помнят текст (defaultValue), кнопка: disabled и «Отправляем…»', () => ui.tag('textarea').uses('defaultValue') && ui.tag('input').uses('defaultValue') && ui.tag('button').uses('disabled') && ui.says('Отправляем'));
step(5);
need('действие вызывает markReady с номером из формы', () => actions.calls('markReady').ok && actions.says('id'));
need('кнопка «Готово» и надпись «можно забирать»', () => at(P).tag('button').says('Готово') && at(P).says('можно забирать'));
step(6);
need('действие сверяет код с process.env.MASTER_CODE', () => actions.uses('MASTER_CODE') && actions.says('Неверный код'));
need('код не попадает в файлы для браузера', () => ui.ok && !ui.pick((n) => n.text === 'MASTER_CODE').pick((n) => !actions.nodes().includes(n)).ok);
step(7);
need('номер из process.env.NEXT_PUBLIC_…', () => c.pick((n) => /^NEXT_PUBLIC_/.test(n.text || '')));
