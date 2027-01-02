// Next.js #1, вместе: проверка по коду (engine/code-check.js), код не выполняется
// at(файл): страница по пути вместе с компонентами, которые она рисует; named(…): объявления с этим именем внутри неё
const at = (re) => c.pick((n) => re.test(n.fileName || "")).deep();
const named = (s, ...names) => s.pick((n) => names.includes(n.name?.text));
const waits = (s) => s.has("AwaitExpression") || s.calls("use").ok;
const home = at(/(^|\/)app\/page\.tsx$/), list = at(/(^|\/)tours\/page\.tsx$/), one = at(/(^|\/)tours\/\[\w+\]\/page\.tsx$/), frame = at(/(^|\/)app\/layout\.tsx$/), none = at(/(^|\/)app\/not-found\.tsx$/);
step(1);
need('файл app/page.tsx с названием турклуба в h1', () => home.tag('h1').says('Ала-Тоо'));
step(2);
need('файл app/tours/page.tsx с заголовком «Маршруты»', () => list.tag('h1').says('Маршруты'));
need('список из app/data.ts: li и ссылка Link на страницу маршрута', () => list.uses('tours') && list.tag('li').ok && list.tag('Link').ok && list.says(/^\/tours\//));
step(3);
need('app/layout.tsx: header со ссылками Link на / и /tours', () => frame.tag('header').ok && frame.tag('Link').ok && frame.says(/^\/$/, /^\/tours\/?$/));
need('страница по-прежнему стоит на месте children', () => frame.tag(/./).uses('children'));
step(4);
need('файл app/tours/[id]/page.tsx: params через await', () => one.uses('params') && waits(one));
need('маршрут ищем по id в данных', () => one.calls(/^(find|filter|findIndex)$/));
need('на странице title, height, days и text', () => one.tag(/./).uses('title', 'height', 'days', 'text'));
step(5);
need('маршрута нет: вызван notFound()', () => one.calls('notFound'));
need('app/not-found.tsx: «Такой тропы нет» и ссылка на /tours', () => none.says('Такой тропы нет') && none.tag('Link').ok && none.says(/^\/tours\/?$/));
step(6);
need('/tours: metadata с title «Маршруты»', () => named(list, 'metadata', 'generateMetadata').uses('title') && list.says('Маршруты'));
need('страница маршрута: generateMetadata возвращает title', () => named(one, 'generateMetadata').uses('title'));
