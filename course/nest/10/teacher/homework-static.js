// Nest #10, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
const r = (m, p) => c.route(m, p), fails = (s, name, text) => s.news(name, (e) => e.deep().says(text)).ok;
const list = r('GET', '/wallets'), send = r('POST', '/transfers'), make = r('POST', '/bills'), st = r('PATCH', '/bills/:id/status'), mine = r('GET', '/wallets/:id/bills');
// $transaction(async (tx) => …), внутри которой остался запрос через this.prisma: он не откатится. Смотрим и свои методы (this.move(tx, …)),
// но не deep(): он принимает tx.transfer за метод transfer
const own = (x) => x.pick((n) => n.expression?.name && n.expression.expression?.getText() === 'this').roots.map((n) => n.expression.name.text);
const mimo = (x, seen = []) => x.pick((n) => n.name?.text === 'prisma' && n.expression?.getText() === 'this').ok || own(x).some((name) => !seen.includes(name) && mimo(c.pick((n) => n.body && n.name?.text === name), [...seen, name]));
const past = (s) => s.calls('$transaction', (x) => !x.arg(0).roots[0]?.getText().startsWith('[') && mimo(x.arg(0))).ok;
step(1);
need('GET /wallets: wallet.findMany по порядку id (orderBy)', () => list.db('wallet', 'findMany').ok && list.uses('orderBy'));
need('миграция в папке prisma/migrations', () => c.migrations(1));
step(2);
need('модель Transfer: fromId, toId, amount, createdAt ставится само', () => ['fromId', 'toId', 'amount'].every((f) => /^\w+ Int/.test(c.model('Transfer', f))) && /@default\(now\(\)\)/.test(c.model('Transfer', 'createdAt')));
need('POST /transfers: всё или ничего ($transaction)', () => send.calls('$transaction'));
need('POST /transfers: внутри транзакции все запросы через tx, не через this.prisma', () => send.calls('$transaction').ok && !past(send));
need('деньги приходят получателю (increment), перевод записан: transfer.create', () => send.db('transfer', 'create').ok && send.uses('increment'));
need('кошелька нет: 404 «Нет кошелька …»', () => fails(send, 'NotFoundException', 'Нет кошелька'));
step(3);
need('проверка остатка и списание одним запросом: wallet.updateMany, gte, decrement', () => send.db('wallet', /^update/, (x) => x.deep().uses('balance', 'gte', 'decrement')));
need('не хватило: 409 «Не хватает денег: …»', () => fails(send, 'ConflictException', 'Не хватает денег'));
step(4);
need('POST /bills: счёт сохранён вместе с долями (bill.create, shares)', () => make.db('bill', 'create').ok && make.uses('shares', 'amount'));
need('доля округлена вверх: Math.ceil', () => make.calls('ceil'));
step(5);
need('PATCH /bills/:id/status: статус и деньги меняются вместе ($transaction)', () => st.calls('$transaction').ok && !past(st));
need('запрещённый переход: 409 «Нельзя: …»', () => fails(st, 'ConflictException', 'Нельзя'));
need('переходы между статусами: paid, refunded, cancelled', () => st.word('paid', 'refunded', 'cancelled'));
need('нет счёта: 404 «Нет счёта …»', () => fails(st, 'NotFoundException', 'Нет счёта'));
need('доли списаны с условием и пришли другому: wallet, gte, decrement, increment', () => st.db('wallet', /^update/, (x) => x.deep().uses('gte', 'decrement')).ok && st.uses('increment'));
step(6);
need('GET /wallets/:id/bills: счета этого владельца, новые первыми', () => mine.db('bill', 'findMany', (x) => x.deep().uses('where', 'ownerId')).ok && mine.says(/^desc$/));
need('у счёта поле people, у друга name и amount', () => mine.uses('people', 'name', 'amount'));
