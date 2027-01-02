// Next.js #2, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
// at(файл): страница по пути вместе с компонентами, которые она рисует; ui: все файлы для браузера ("use client")
const file = (re) => c.pick((n) => re.test(n.fileName || "")), at = (re) => file(re).deep();
const isClient = (n) => n.statements?.[0]?.expression?.text === "use client";
const ui = c.pick((n) => n.fileName && !/error\.tsx$/.test(n.fileName) && isClient(n)).deep();
const onServer = (re) => file(re).ok && !file(re).pick((n) => isClient(n)).ok;
const fresh = (s) => s.says("no-store") || s.says("force-dynamic") || s.calls("connection").ok || (s.uses("revalidate") && s.num(0));
const P = /(^|\/)app\/page\.tsx$/;
step(1);
need('app/page.tsx: readFile и JSON.parse на сервере', () => onServer(P) && at(P).calls(/^(readFile|readFileSync)$/).ok && at(P).calls('parse').ok);
need('рецепт выбран по дате, на странице название и steps', () => at(P).calls(/^(getDate|getDay|getTime|now)$/).ok && at(P).tag(/./).uses('title', 'steps'));
step(2);
need('отдельный компонент с "use client" и useState', () => ui.calls('useState').ok && onServer(P));
need('две кнопки и список: amount, servings', () => ui.tag('button').size >= 2 && ui.uses('items', 'amount', 'servings'));
need('меньше одной порции не бывает', () => ui.calls(/^(max|clamp)$/).ok || ui.tag('button').uses('disabled') || ui.has('ConditionalExpression') || ui.has('IfStatement') || ui.has('AmpersandAmpersandToken'));
step(3);
need('export const revalidate = 60', () => at(P).uses('revalidate') && at(P).num(60));
