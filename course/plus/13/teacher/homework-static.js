// WebSocket #2, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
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
// поле взято из того, что прислал клиент: body.from, { from } в параметре или const { from } = body, { ...body }
const taken = (name, ...keys) => own(name).roots.some((m) => (m.parameters || []).some((p) => {
  if (!/@MessageBody/.test(p.getText())) return false;
  const key = '(' + keys.join('|') + ')', id = flat(p.name), code = m.getText().replace(/\/\/.*$/gm, '');
  if (new RegExp('@MessageBody\\(\\s*["\'`]' + key + '["\'`]').test(p.getText())) return true;
  if (/^\{/.test(id)) return new RegExp('[{,]' + key + '[:,}=]').test(id);
  return new RegExp('\\b' + id + '[?!]*(\\.|\\.?\\[["\'`])' + key + '\\b|\\{[^{}]*\\b' + key + '\\b[^{}]*\\}\\s*(:[^=]*)?=\\s*' + id + '\\b|\\.\\.\\.' + id + '\\b').test(code);
}));
// список людей получают две комнаты: два emit, два вызова своего метода или цикл
const twice = (s) => s.calls('emit', (y) => y.arg(0).deep().says(is('people'))).roots.length > 1 || s.calls(/^(?!emit$)/, (y) => sends(y.deep(), 'people', () => true)).roots.length > 1 || s.has('ForOfStatement') || s.calls('forEach').ok;
// страница: эффект подписан на событие и при уходе снимает именно эту подписку. Свой хук с именем события в параметре тоже годится
const OFF = /^(off|removeListener|removeAllListeners)$/;
const about = (y, name) => y.arg(0).deep().says(is(name)) || (y.arg(0).ok && !y.arg(0).deep().strings().length && c.says(is(name)));
const effects = (name) => c.calls(/^use(Layout)?Effect$/, (e) => e.deep().calls(/^(on|addListener)$/, (y) => about(y, name)).ok);
const leave = (e) => e.arg(0).deep().pick((n) => n.expression && /^return\b/.test(n.getText())).deep();
const inside = (e) => e.calls(/^(io|connect)$/, (y) => y.roots[0].expression.getText() === 'io').ok; // сокет создан в самом эффекте: хватит disconnect
const cleans = (name) => effects(name).roots.length > 0 && effects(name).roots.every((n) => { const e = c.pick((x) => x === n), out = leave(e); return out.calls(OFF, (y) => !y.arg(0).ok || about(y, name)).ok || (inside(e) && out.calls(/^(disconnect|close)$/).ok); });
// вернуться в комнату: отправка "room:join" в обработчике connect или в эффекте, который следит и за связью
const enters = (s) => s.calls(/^(emit|emitWithAck)$/, (y) => y.arg(0).deep().says(is('room:join'))).ok;
const back = () => c.calls(/^(on|addListener)$/, (y) => y.arg(0).deep().says(is('connect')) && enters(y.arg(1).deep())).ok || c.calls(/^use(Layout)?Effect$/, (e) => enters(e.arg(0).deep()) && (!e.arg(1).ok || e.arg(1).roots[0].elements?.length > 1)).ok;
step(1);
need('handleConnection: токен из client.handshake.auth, имя ищет nameByToken', () => hook('handleConnection').uses('handshake') && hook('handleConnection').calls('nameByToken').ok);
need('чужой токен: client.disconnect()', () => hook('handleConnection').calls('disconnect').ok);
need('имя записано в client.data, "me" уходит только этому человеку', () => hook('handleConnection').uses('data') && only(hook('handleConnection'), 'me', one));
step(2);
need('"room:join": неизвестная комната, «Нет такой комнаты»', () => on('room:join').says('Нет такой комнаты') && on('room:join').uses('ROOMS'));
need('выход из прежней комнаты (leave) и вход в новую (join)', () => on('room:join').calls('leave').ok && on('room:join').calls('join').ok);
need('в ответе history, не больше двадцати', () => on('room:join').prop('history').ok && c.calls(/^(slice|splice|shift)$/).ok);
step(3);
need('"message" получает только комната, в которой человек сейчас, вместе с автором', () => only(on('message:send'), 'message', (y) => room(y) && !/\.(to|in)\(["'`][^$]*["'`]\)/.test(to(y))));
need('комната и автор из client.data, а не из сообщения', () => on('message:send').uses('data') && !taken('message:send', 'from', 'room', 'name'));
need('проверка: строка (typeof), trim, до 300', () => (on('message:send').has('TypeOfExpression') || on('message:send').calls(/^(isString|safeParse|parse)$/).ok) && on('message:send').calls('trim').ok && [300, 301].some((n) => on('message:send').num(n)));
need('отказы «Сначала выберите комнату» и «Текст: от 1 до 300 символов»', () => on('message:send').says('Сначала выберите комнату', 'Текст: от 1 до 300 символов'));
step(4);
need('"people" получает комната: при входе и при обрыве связи', () => only(on('room:join'), 'people', room) && only(hook('handleDisconnect'), 'people', room));
need('перешёл: новый список получают обе комнаты', () => twice(on('room:join')));
need('имя в списке одно, даже если вкладок две', () => c.news('Set').ok || c.calls(/^(indexOf|findIndex|includes|lastIndexOf)$/, (y) => !/ROOMS/.test(to(y))).ok);
step(5);
need('подключение с токеном: auth', () => c.assigns('auth') || c.calls(/^(io|connect)$/, (x) => x.deep().prop('auth').ok).ok);
need('подписки на "me", "people" и "message", при уходе снята каждая', () => cleans('me') && cleans('people') && cleans('message'));
need('на странице «Вы: …» и «Здесь: …», комнаты из списка', () => c.says(/Вы:/, /Здесь:/) && c.tag('button').ok);
step(6);
need('форма с кнопкой «Отправить»', () => c.tag('form').ok && c.tag('button').says('Отправить'));
need('"message:send" ждёт ответ сервера', () => c.calls('emitWithAck', (y) => y.arg(0).deep().says(is('message:send'))).ok || c.calls('emit', (y) => y.arg(0).deep().says(is('message:send')) && y.arg(2).ok).ok);
need('отказ на странице: className="error"', () => c.fn('Chat').deep().says(/(^|\s)error(\s|$)/));
step(7);
need('подписка на "disconnect" и отписка, текст «Связь пропала…»', () => cleans('disconnect') && c.says(/Связь пропала/));
need('кнопка «Отправить» выключена без связи: disabled', () => c.tag('button').uses('disabled'));
need('связь вернулась: "room:join" отправлен снова', back);
