// Next.js #1, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
// at(файл): страница по пути вместе с компонентами, которые она рисует; named(…): объявления с этим именем внутри неё
const at = (re) => c.pick((n) => re.test(n.fileName || "")).deep();
const named = (s, ...names) => s.pick((n) => names.includes(n.name?.text));
const waits = (s) => s.has("AwaitExpression") || s.calls("use").ok;
const frame = at(/(^|\/)app\/layout\.tsx$/), home = at(/(^|\/)app\/page\.tsx$/), menu = at(/(^|\/)menu\/page\.tsx$/), one = at(/(^|\/)menu\/\[\w+\]\/page\.tsx$/), none = at(/(^|\/)app\/not-found\.tsx$/), contacts = at(/(^|\/)contacts\/page\.tsx$/);
step(1);
need('header со ссылками Link на /, /menu и /contacts', () => frame.tag('header').ok && frame.tag('Link').ok && frame.says(/^\/$/, /^\/menu\/?$/, /^\/contacts\/?$/));
need('footer «Бишкек, с 10 до 23»', () => frame.tag('footer').says('Бишкек'));
need('metadata: title «Пиццерия «Дом»»', () => named(frame, 'metadata').uses('title') && frame.says('Пиццерия'));
step(2);
need('главная: «Пицца как дома» и ссылка на /menu', () => home.tag('h1').says('Пицца как дома') && home.tag('Link').ok && home.says(/^\/menu\/?$/));
need('app/contacts/page.tsx: h1 «Контакты»', () => contacts.tag('h1').says('Контакты'));
step(3);
need('app/menu/page.tsx: пиццы списком, ссылка на страницу пиццы, цена', () => menu.tag('li').uses('price') && menu.tag('Link').ok && menu.says(/^\/menu\//) && menu.tag(/./).says('сом'));
need('metadata: title «Меню»', () => named(menu, 'metadata', 'generateMetadata').uses('title') && menu.says('Меню'));
step(4);
need('app/menu/[id]/page.tsx: params через await', () => one.uses('params') && waits(one));
need('на странице title, about и price', () => one.calls(/^(find|filter|findIndex)$/).ok && one.tag(/./).uses('title', 'about', 'price'));
step(5);
need('пиццы нет: вызван notFound()', () => one.calls('notFound'));
need('app/not-found.tsx: свой текст и ссылка на /menu', () => none.says('не придумали') && none.tag('Link').ok && none.says(/^\/menu\/?$/));
step(6);
need('generateMetadata: title из названия и цены', () => named(one, 'generateMetadata').uses('title', 'price'));
step(7);
need('«Попробуйте ещё»: пиццы с таким же spicy, без этой', () => one.says('Попробуйте ещё') && one.calls(/^(filter|reduce)$/).arg(0).deep().uses('spicy', 'id'));
need('похожие это ссылки', () => one.tag('Link').ok && one.says(/^\/menu\//));
