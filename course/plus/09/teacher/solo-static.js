// Next.js #1, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
// at(файл): страница по пути вместе с компонентами, которые она рисует; named(…): объявления с этим именем внутри неё
const at = (re) => c.pick((n) => re.test(n.fileName || "")).deep();
const named = (s, ...names) => s.pick((n) => names.includes(n.name?.text));
const waits = (s) => s.has("AwaitExpression") || s.calls("use").ok;
const frame = at(/(^|\/)cats\/layout\.tsx$/), list = at(/(^|\/)cats\/page\.tsx$/), one = at(/(^|\/)cats\/\[name\]\/page\.tsx$/);
step(1);
need('app/cats/layout.tsx: nav со ссылками на котов и children', () => frame.tag('nav').ok && frame.tag('Link').ok && frame.says(/^\/cats\//) && frame.tag(/./).uses('children'));
need('в рамке раздела нет html и body', () => frame.ok && !frame.tag(/^(html|body)$/).ok);
need('app/cats/page.tsx: «Кого заберёте домой?»', () => list.says('Кого заберёте домой'));
step(2);
need('app/cats/[name]/page.tsx: name из params через await', () => one.uses('params', 'name') && waits(one));
need('на странице title, age и text', () => one.tag(/./).uses('title', 'age', 'text'));
step(3);
need('кота нет: вызван notFound()', () => one.calls('notFound'));
need('app/cats/[name]/not-found.tsx: «Этого кота уже забрали»', () => at(/(^|\/)cats\/\[name\]\/not-found\.tsx$/).says('Этого кота уже забрали'));
step(4);
need('ссылка «Следующий: …» на страницу другого кота', () => one.says('Следующий') && one.tag('Link').ok && one.says(/^\/cats\//));
need('после последнего идёт первый', () => one.has('PercentToken') || one.calls('at').ok || one.has('QuestionQuestionToken') || one.has('BarBarToken') || one.has('ConditionalExpression') || one.has('IfStatement'));
