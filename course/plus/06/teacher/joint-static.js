// Тесты кода #3, практика: проверка по коду (engine/code-check.js), код не выполняется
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
need('тест: подставной банк, buy(3) возвращает билет за 300', () => stub('Bank') && T((w) => has(w, /CinemaService/, /buy\(/, /300/) && w.calls(/^(toEqual|toStrictEqual|toMatchObject|toBe)$/).ok));
step(2);
need('тест: банк отказал, buy бросает ошибку', () => stub('Bank') && T((w) => throws(w) && has(w, /buy\(/, /false/)));
need('тест: место 3 осталось свободным', () => T((w) => throws(w) && has(w, /free\(\)/)));
need('cinema.service.ts: место занимают после оплаты', () => { const t = c.text(/cinema\.service\.ts$/).replace(/\/\/.*$/gm, ''), pay = t.indexOf('.pay('), sold = t.search(/sold\s*(\.push|=\s*\[|\.add)/); return pay > 0 && sold > 0 && (pay < sold || /sold\.(pop|splice|delete)|sold\s*=\s*this\.sold\.filter/.test(t)); });
step(3);
need('каждому тесту новый сервер', fresh);
need('после теста сервер закрывается', closed);
need('тест: GET /seats', () => T((w) => has(w, /\/seats/, /200|toEqual/)));
need('перед каждым запросом стоит await', asked);
step(4);
need('настройки сервера: setupApp(app)', () => c.calls('setupApp', own).ok || c.calls('useGlobalPipes', own).ok);
need('тест: места 99 нет, 404', () => T((w) => has(w, /\/tickets/, /\b99\b/, /404/)));
need('тест: место не число, 400', () => T((w) => has(w, /\/tickets/, /400/)));
step(5);
need('тест: второй раз то же место, 409', () => T((w) => has(w, /\/tickets/, /409/)));
need('тест: на новом сервере место снова продаётся, 201', () => T((w) => has(w, /\/tickets/, /201/) && !has(w, /409/)));
