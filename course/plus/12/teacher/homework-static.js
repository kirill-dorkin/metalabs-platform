// WebSocket #1, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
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
need('handleConnection: "lot" уходит только тому, кто подключился', () => sends(hook('handleConnection'), 'lot', one));
step(2);
need('@SubscribeMessage("bid"): ставка сравнивается с ценой', () => on('bid').uses('amount', 'price') && ['GreaterThanToken', 'LessThanToken', 'GreaterThanEqualsToken', 'LessThanEqualsToken'].some((k) => on('bid').has(k)));
need('принятая ставка: "lot" уходит всем', () => sends(on('bid'), 'lot', all));
need('отказ «Ставка должна быть больше …»: "bid:error" только тому, кто ставил', () => on('bid').says('Ставка должна быть больше') && !sends(on('bid'), 'bid:error', all) && (sends(on('bid'), 'bid:error', one) || on('bid').prop('event').says(is('bid:error'))));
step(3);
need('подключился: "viewers" получают все', () => sends(hook('handleConnection'), 'viewers', all));
need('ушёл: "viewers" получают все (handleDisconnect)', () => sends(hook('handleDisconnect'), 'viewers', all));
step(4);
need('socket.ts: io("http://localhost:3000")', () => c.calls('io', (x) => x.arg(0).deep().says(/localhost:3000/)));
need('useEffect: подписка на "lot" и "viewers"', () => effects('lot').ok && effects('viewers').ok);
need('эффект возвращает функцию, которая снимает обе подписки: socket.off', () => cleans('lot') && cleans('viewers'));
need('на странице «Смотрят: …» и «Ставок ещё нет»', () => c.says('Смотрят', 'Ставок ещё нет'));
step(5);
need('форма с кнопкой «Поставить»', () => c.tag('form').ok && c.tag('button').says('Поставить'));
need('отправка "bid", сумма числом', () => c.calls('emit', (x) => x.arg(0).deep().says(is('bid'))).ok && (c.calls(/^(Number|parseInt|parseFloat)$/).ok || c.uses('valueAsNumber') || c.has('PrefixUnaryExpression')));
need('подписка на "bid:error" и отписка', () => cleans('bid:error'));
step(6);
need('сервер: setTimeout с паузой settings.soldAfter, "sold" получают все', () => c.calls('setTimeout', (x) => x.arg(1).deep().uses('soldAfter') && sends(x.deep(), 'sold', all)));
need('новая ставка отменяет прошлый отсчёт: clearTimeout', () => on('bid').calls('clearTimeout').ok || on('bid').calls('refresh').ok);
need('ставка после продажи: «Торги закончены»', () => on('bid').says('Торги закончены'));
need('страница: подписка на "sold" и отписка, текст «Продано: …»', () => cleans('sold') && c.says('Продано'));
