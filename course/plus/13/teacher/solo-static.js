// WebSocket #2, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
// имена событий из ТЗ, всё остальное (переменные, методы, раскладка) любое
const is = (name) => new RegExp('^' + name + '$');
// метод с @SubscribeMessage("событие"): own сам метод, on вместе с тем, что он вызывает
const own = (name) => { const at = c.decorated('SubscribeMessage', (d) => d.arg(0).deep().says(is(name))).roots.map((n) => n.parent.parent); return c.pick((n) => at.includes(n)); };
const on = (name) => own(name).deep();
const hook = (name) => c.withDec('WebSocketGateway').method(name).deep();
// кому пишет emit: в комнату (server.to или in), всем (server), одному (client). Комнату могли положить в переменную
const server = c.decorated('WebSocketServer').roots.map((n) => n.parent.parent.name?.text);
const flat = (n) => (n ? n.getText().replace(/[?!\s]/g, '') : '');
const to = (y) => { const t = flat(y.roots[0].expression.expression), v = /^[\w$]+$/.test(t) && c.pick((n) => n.initializer && n.name && flat(n.name) === t && n.getSourceFile() === y.roots[0].getSourceFile()).roots[0]; return v ? flat(v.initializer) : t; };
const fromServer = (t) => t.split(/[.(]/).some((x) => server.includes(x));
const room = (y) => /\.(to|in)\(/.test(to(y)) && fromServer(to(y));
const all = (y) => !to(y).includes('(') && fromServer(to(y));
const one = (y) => !fromServer(to(y)) && !/\(|\.broadcast$/.test(to(y));
const mates = (y) => !fromServer(to(y)) && /\.(to|in)\(/.test(to(y)); // client.to(room): комнате, кроме автора
const sends = (s, name, who) => s.calls('emit', (y) => y.arg(0).deep().says(is(name)) && who(y)).ok;
const only = (s, name, who) => sends(s, name, who) && !sends(s, name, (y) => !who(y));
step(1);
need('"join": вход в комнату client.join', () => own('join').calls('join').ok || on('join').calls('join', (y) => /\.join$/.test(flat(y.roots[0].expression)) && !/^this\./.test(flat(y.roots[0].expression))).ok);
need('неверный код: «Код: четыре цифры»', () => on('join').says('Код: четыре цифры') && on('join').prop('ok').has('FalseKeyword'));
need('код записан в client.data.code', () => on('join').uses('data', 'code'));
need('"players" получает комната, а не все', () => only(on('join'), 'players', room));
step(2);
need('четвёртому ответ «Мест нет»', () => on('join').says('Мест нет') && [2, 3].some((n) => on('join').num(n)));
need('"start" получает комната', () => only(on('join'), 'start', room));
step(3);
need('"leave": выход из комнаты client.leave', () => on('leave').calls('leave', (y) => !/^this\./.test(flat(y.roots[0].expression))).ok);
need('"leave": остальные получают новый список', () => only(on('leave'), 'players', room));
need('handleDisconnect: остальные получают новый список', () => only(hook('handleDisconnect'), 'players', room));
step(4);
need('"join": сначала выход из прежней комнаты', () => on('join').calls('leave').ok);
