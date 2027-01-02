// Next.js #3, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
// at(файл): файл по пути вместе с тем, что он вызывает и рисует; actions: функции с "use server"; ui: файлы для браузера ("use client")
const file = (re) => c.pick((n) => re.test(n.fileName || "")), at = (re) => file(re).deep();
const starts = (n, word) => (n.statements || n.body?.statements)?.[0]?.expression?.text === word;
const actions = c.pick((n) => starts(n, "use server")).deep();
const ui = c.pick((n) => n.fileName && starts(n, "use client")).deep();
const method = (re, name) => file(re).pick((n) => n.name?.text === name).deep();
const P = /(^|\/)app\/page\.tsx$/;
step(1);
need('действие vote ("use server") читает поле dish и сохраняет голос', () => actions.calls('get').ok && actions.says('dish') && actions.calls('saveVotes').ok && actions.calls(/^(revalidatePath|refresh)$/).ok);
need('принимает только pizza и burger', () => actions.says('pizza', 'burger') || actions.has('InKeyword') || actions.calls(/^(includes|hasOwn|hasOwnProperty)$/).ok);
need('страница: форма с action и скрытое поле dish', () => at(P).tag('form').uses('action') && at(P).tag('input').says('hidden', 'dish'));
step(2);
need('проценты и полоска: round, width, класс bar', () => at(P).calls(/^(round|floor|trunc|toFixed)$/).ok && at(P).uses('width') && at(P).says('bar') && at(P).says('Всего голосов'));
step(3);
need('заголовок из process.env.NEXT_PUBLIC_TITLE', () => at(P).tag(/./).ok && at(P).uses('NEXT_PUBLIC_TITLE'));
need('кнопка «Поделиться» в файле с "use client"', () => ui.says('Поделиться') && ui.calls('writeText').ok);
