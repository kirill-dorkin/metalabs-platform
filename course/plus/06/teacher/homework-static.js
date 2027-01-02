// Тесты кода #3, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
const mine = (n) => /\.(test|spec|e2e-spec)\.ts$/.test(n.getSourceFile().fileName);
const own = (x) => mine(x.roots[0]);
// тест (test, it, test.each) вместе с помощниками и переменными из файла с тестами
const wide = (x) => new x.constructor(c, x.deep().roots.filter(mine));
const T = (ok) => c.calls(/^(test|it|each)$/, (x) => { const w = wide(x); return w.calls("expect").ok && ok(w); }).ok;
// текст теста: строка, шаблон или регулярное выражение, всё равно
const has = (w, ...res) => res.every((re) => w.roots.some((n) => re.test(n.getText())));
const throws = (w) => w.calls(/^toThrow(Error)?$/).ok;
// запрос без await: тест закончится раньше ответа и всегда зелёный
const chain = (x) => { let n = x.roots[0]; while (n.parent.expression === n) n = n.parent; return n; };
const awaited = (x) => { const n = chain(x), p = n.parent; return /^(await|return)\b/.test(n.getText()) || /^(await|return)\b/.test(p.getText()) || p.body === n || p.initializer === n || Array.isArray(p.elements); };
const asked = () => { const all = c.calls(/^(get|post|patch|put|delete)$/, (x) => own(x) && x.arg(0).roots.length > 0 && /^[`'"]\//.test(x.arg(0).roots[0].getText())); return all.ok && !c.calls(/^(get|post|patch|put|delete)$/, (x) => own(x) && /^[`'"]\//.test(x.arg(0).roots[0]?.getText() ?? "") && !awaited(x)).ok; };
// новый сервер на каждый тест: beforeEach или помощник, но не один на всех
const fresh = () => c.calls("createNestApplication", own).ok && !c.calls("beforeAll", (x) => x.deep().calls("createNestApplication").ok).ok;
const closed = () => c.calls("close", own).ok;
// подставная зависимость: { provide: X, useValue … } или overrideProvider(X), в тесте, в помощнике или в beforeEach
const stub = (name) => new RegExp("provide:\\s*" + name + "\\b|overrideProvider\\(\\s*" + name + "\\b").test(c.text(/\.(test|spec)\.ts$/).replace(/\/\/.*$/gm, ""));
step(1);
need('тест: подставная карта, сумма 620', () => stub('CityMap') && T((w) => has(w, /OrdersService/, /create\(/, /\b620\b/)));
step(2);
need('тест: 10 км, сумма 900', () => stub('CityMap') && T((w) => has(w, /create\(/, /\b10\b/, /\b900\b/)));
need('тест: 11 км, «Слишком далеко»', () => stub('CityMap') && T((w) => throws(w) && has(w, /create\(/, /\b11\b/)));
step(3);
need('каждому тесту новый сервер', fresh);
need('после теста сервер закрывается', closed);
need('тест: GET /menu, три пиццы', () => T((w) => has(w, /\/menu/, /\b3\b|Маргарита/)));
need('перед каждым запросом стоит await', asked);
step(4);
need('настройки сервера: setupApp(app)', () => c.calls('setupApp', own).ok || c.calls('useGlobalPipes', own).ok);
need('тест: заказ принят, 201 и «готовим»', () => T((w) => has(w, /\/orders/, /201/, /готовим/)));
need('тест: пиццы 99 нет, 404', () => T((w) => has(w, /\/orders/, /pizzaId:\s*99/, /404/)));
need('тест: count 0, 400', () => T((w) => has(w, /\/orders/, /400/, /count:\s*0|\b0\b/)));
need('тест: без адреса, 400', () => T((w) => has(w, /\/orders/, /400/) && !has(w, /count:\s*0/)));
need('orders.dto.ts: count не меньше 1', () => /@Min\(\s*1\b|@IsPositive\(/.test(c.text(/dto\.ts$/)));
step(5);
need('тест: статус без ключа, 401', () => T((w) => has(w, /\/orders\/.*status/, /401/)));
need('тест: статус с ключом x-api-key, 200', () => T((w) => has(w, /\/orders\/.*status/, /x-api-key/i, /scooter/, /доставлен/)));
step(6);
need('тест: отменили, потом GET отвечает 404', () => T((w) => w.calls('delete').ok && w.calls('get').ok && has(w, /404/)));
need('тест: доставленный не отменить, 409', () => T((w) => w.calls('delete').ok && has(w, /409/)));
need('orders.controller.ts: DELETE /orders/:id', () => /@Delete\(/.test(c.text(/controller\.ts$/)));
need('код 409 для доставленного заказа', () => /ConflictException|HttpStatus\.CONFLICT|409/.test(c.text(/(service|controller)\.ts$/)));
