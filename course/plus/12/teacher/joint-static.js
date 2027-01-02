// WebSocket #1, вместе: проверка по коду (engine/code-check.js), код не выполняется
// имена событий из ТЗ, всё остальное (переменные, методы, раскладка) любое
const is = (name) => new RegExp('^' + name + '$');
// метод с @SubscribeMessage("событие") вместе с тем, что он вызывает
const on = (name) => { const at = c.decorated('SubscribeMessage', (d) => d.arg(0).deep().says(is(name))).roots.map((n) => n.parent.parent); return c.pick((n) => at.includes(n)).deep(); };
const hook = (name) => c.withDec('WebSocketGateway').method(name).deep();
// кому пишет emit: всем (поле с @WebSocketServer), всем кроме меня (broadcast), одному (client, socket)
const server = c.decorated('WebSocketServer').roots.map((n) => n.parent.parent.name?.text);
const to = (y) => y.roots[0].expression.expression?.getText().replace(/[?!\s]/g, '') || '';
const all = (y) => !to(y).includes('(') && to(y).split('.').some((x) => server.includes(x));
const others = (y) => /\.broadcast$/.test(to(y));
const one = (y) => !all(y) && !others(y) && !/\(/.test(to(y));
const sends = (s, name, who) => s.calls('emit', (y) => y.arg(0).deep().says(is(name)) && who(y)).ok;
// страница: эффект подписан на событие и при уходе снимает именно эту подписку. Свой хук с именем события в параметре тоже годится
const OFF = /^(off|removeListener|removeAllListeners)$/;
const about = (y, name) => y.arg(0).deep().says(is(name)) || (y.arg(0).ok && !y.arg(0).deep().strings().length && c.says(is(name)));
const effects = (name) => c.calls(/^use(Layout)?Effect$/, (e) => e.deep().calls(/^(on|addListener)$/, (y) => about(y, name)).ok);
const leave = (e) => e.arg(0).deep().pick((n) => n.expression && /^return\b/.test(n.getText())).deep();
const own = (e) => e.calls(/^(io|connect)$/, (y) => y.roots[0].expression.getText() === 'io').ok; // сокет создан в самом эффекте: хватит disconnect
const cleans = (name) => effects(name).roots.length > 0 && effects(name).roots.every((n) => { const e = c.pick((x) => x === n), out = leave(e); return out.calls(OFF, (y) => !y.arg(0).ok || about(y, name)).ok || (own(e) && out.calls(/^(disconnect|close)$/).ok); });
step(1);
need('@WebSocketGateway с cors: origin http://localhost:5173', () => c.decorated('WebSocketGateway', (d) => d.deep().uses('cors') && (d.deep().says('http://localhost:5173') || d.deep().prop('cors', 'origin').has('TrueKeyword'))));
need('шлюз стоит в providers модуля', () => c.withDec('WebSocketGateway').roots.some((k) => k.name && c.moduleHas('providers', k.name.text)));
need('handleConnection: "orders" уходит только тому, кто подключился', () => sends(hook('handleConnection'), 'orders', one));
step(2);
need('поле с @WebSocketServer()', () => server.length > 0);
need('@SubscribeMessage("order:add"): заказ добавлен в список', () => on('order:add').calls(/^(push|unshift|concat)$/).ok || on('order:add').has('SpreadElement'));
need('"order:new" уходит всем: через сервер, а не через client', () => sends(on('order:add'), 'order:new', all));
step(3);
need('socket.ts: io("http://localhost:3000")', () => c.calls('io', (x) => x.arg(0).deep().says(/localhost:3000/)));
need('useEffect: подписка на "orders" и "order:new"', () => effects('orders').ok && effects('order:new').ok);
need('эффект возвращает функцию, которая снимает обе подписки: socket.off', () => cleans('orders') && cleans('order:new'));
need('форма отправляет "order:add"', () => c.tag('form').ok && c.calls('emit', (x) => x.arg(0).deep().says(is('order:add'))).ok);
step(4);
need('сервер: "order:ready" ставит заказу ready: true', () => on('order:ready').assigns('ready') || on('order:ready').prop('ready').has('TrueKeyword'));
need('сервер: "order:ready" уходит всем', () => sends(on('order:ready'), 'order:ready', all));
need('страница: кнопка «Готово» отправляет "order:ready"', () => c.tag('button').says('Готово') && c.calls('emit', (x) => x.arg(0).deep().says(is('order:ready')) && one(x)).ok);
need('страница: подписка на "order:ready" и отписка', () => cleans('order:ready'));
