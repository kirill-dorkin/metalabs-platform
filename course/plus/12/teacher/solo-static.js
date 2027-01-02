// WebSocket #1, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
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
step(1);
need('handleConnection: "weather" сразу уходит новому зрителю', () => sends(hook('handleConnection'), 'weather', one));
step(2);
need('таймер setInterval с паузой settings.every читает прибор', () => c.calls('setInterval', (x) => x.deep().calls('read').ok && x.arg(1).deep().uses('every')));
need('"weather" с нового показания уходит всем', () => c.calls('setInterval', (x) => sends(x.deep(), 'weather', all)));
need('таймер один: в handleConnection есть условие', () => hook('handleConnection').calls('setInterval').ok && ['IfStatement', 'ConditionalExpression', 'QuestionQuestionEqualsToken', 'BarBarEqualsToken', 'AmpersandAmpersandToken', 'QuestionQuestionToken'].some((k) => hook('handleConnection').has(k)));
step(3);
need('handleDisconnect: таймер остановлен (clearInterval), когда никого не осталось', () => hook('handleDisconnect').calls('clearInterval').ok && ['IfStatement', 'ConditionalExpression', 'AmpersandAmpersandToken'].some((k) => hook('handleDisconnect').has(k)));
step(4);
need('"warn" получают все, кроме автора: client.broadcast.emit', () => sends(on('warn'), 'warn', others));
