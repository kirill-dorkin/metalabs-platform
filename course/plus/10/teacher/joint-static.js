// Next.js #2, вместе: проверка по коду (engine/code-check.js), код не выполняется
// at(файл): страница по пути вместе с компонентами, которые она рисует; ui: все файлы для браузера ("use client")
const file = (re) => c.pick((n) => re.test(n.fileName || "")), at = (re) => file(re).deep();
const isClient = (n) => n.statements?.[0]?.expression?.text === "use client";
const ui = c.pick((n) => n.fileName && !/error\.tsx$/.test(n.fileName) && isClient(n)).deep();
const onServer = (re) => file(re).ok && !file(re).pick((n) => isClient(n)).ok;
const fresh = (s) => s.says("no-store") || s.says("force-dynamic") || s.calls("connection").ok || (s.uses("revalidate") && s.num(0));
const P = /(^|\/)app\/page\.tsx$/, L = /(^|\/)app\/loading\.tsx$/, E = /(^|\/)app\/error\.tsx$/, B = /(^|\/)app\/baggage\/page\.tsx$/;
step(1);
need('app/page.tsx: fetch вылетов прямо на сервере, через await', () => onServer(P) && at(P).calls('fetch').ok && at(P).says(/\/flights/) && at(P).has('AwaitExpression') && !at(P).calls('useEffect').ok);
need('h1 «Вылеты» и список: время, город, выход, статус', () => at(P).tag('h1').says('Вылеты') && at(P).tag('li').uses('time', 'city', 'gate', 'status'));
step(2);
need('fetch вылетов без хранения: cache "no-store"', () => fresh(at(P)));
step(3);
need('app/loading.tsx: «Запрашиваем вылеты…»', () => at(L).says('Запрашиваем вылеты'));
step(4);
need('app/error.tsx: "use client" первой строкой', () => file(E).pick((n) => isClient(n)));
need('«Табло не отвечает» и кнопка, которая вызывает retry', () => at(E).says('Табло не отвечает') && at(E).tag('button').ok && (at(E).uses('retry') || at(E).uses('reset')));
step(5);
need('отдельный компонент с "use client" и useState, страница осталась серверной', () => ui.calls('useState').ok && onServer(P));
need('поле поиска и отбор по городу без учёта больших букв', () => ui.tag('input').ok && ui.calls('filter').ok && ui.uses('city') && ui.calls(/^(toLowerCase|toLocaleLowerCase|toUpperCase|RegExp|localeCompare)$/).ok);
step(6);
need('app/baggage/page.tsx: fetch правил, free, hand и checked', () => onServer(B) && at(B).says(/\/baggage/) && at(B).uses('free', 'hand', 'checked'));
need('копия живёт 10 секунд: revalidate', () => at(B).uses('revalidate') && at(B).num(10));
