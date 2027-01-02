// WebSocket #2, практика урока: проверка по коду (engine/code-check.js), код не выполняется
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
const typed = (s) => s.has('TypeOfExpression') || s.calls(/^(isString|safeParse|parse)$/).ok;
step(1);
need('handleConnection: токен из client.handshake.auth, человека ищет userByToken', () => hook('handleConnection').uses('handshake') && hook('handleConnection').calls('userByToken').ok);
need('чужой токен: client.disconnect()', () => hook('handleConnection').calls('disconnect').ok);
need('человек записан в client.data, "hello" уходит только ему', () => hook('handleConnection').uses('data') && only(hook('handleConnection'), 'hello', one));
step(2);
need('вход в комнаты "operators" и "client-…"', () => hook('handleConnection').calls('join').ok && hook('handleConnection').says(/operators/, /client-/));
need('"ask": сообщение идёт в комнату клиента и операторам, а не всем', () => only(on('ask'), 'message', room) && on('ask').says(/operators/) && (on('ask').says(/client-/) || on('ask').uses('rooms')));
need('"ask": имя и номер из client.data, а не из сообщения', () => on('ask').uses('data') && !taken('ask', 'from', 'clientId'));
need('"ask" возвращает { ok: true }', () => on('ask').prop('ok').has('TrueKeyword'));
step(3);
need('"ask": текст это строка (typeof), без пробелов по краям, до 200', () => typed(on('ask')) && on('ask').calls('trim').ok && [200, 201].some((n) => on('ask').num(n)));
need('отказ: { ok: false, error: "Текст: от 1 до 200 символов" }', () => on('ask').says('Текст: от 1 до 200 символов') && on('ask').prop('ok').has('FalseKeyword'));
step(4);
need('"answer": роль из client.data, остальным «Отвечать может только оператор»', () => own('answer').ok && on('answer').uses('data', 'role') && on('answer').says('Отвечать может только оператор') && !taken('answer', 'from', 'role'));
need('"answer": сообщение в комнату клиента и операторам', () => only(on('answer'), 'message', room) && on('answer').says(/operators/) && (on('answer').says(/client-/) || on('answer').uses('rooms')));
need('"answer": текст проверяется так же', () => typed(on('answer')) && [200, 201].some((n) => on('answer').num(n)));
step(5);
need('handleConnection: "history" уходит только тому, кто вошёл', () => only(hook('handleConnection'), 'history', one));
need('клиенту только его разговор, не больше двадцати', () => (hook('handleConnection').calls(/^(filter|get)$/).ok || hook('handleConnection').has('ElementAccessExpression')) && hook('handleConnection').calls(/^(slice|splice|shift)$/).ok);
