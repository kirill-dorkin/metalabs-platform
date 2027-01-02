// Тесты кода #3, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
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
const svc = () => c.text(/votes\.service\.ts$/).replace(/\/\/.*$/gm, '');
// подставная зависимость: { provide: X, useValue … } или overrideProvider(X), в тесте, в помощнике или в beforeEach
const stub = (name) => new RegExp("provide:\\s*" + name + "\\b|overrideProvider\\(\\s*" + name + "\\b").test(c.text(/\.(test|spec)\.ts$/).replace(/\/\/.*$/gm, ""));
step(1);
need('тест: подставные часы 12, голос за «Плов»', () => stub('Clock') && T((w) => has(w, /VotesService/, /\b12\b/, /Плов/, /vote\(/) && !throws(w)));
step(2);
need('тест: в 18 часов «Голосование закрыто»', () => stub('Clock') && T((w) => throws(w) && has(w, /\b18\b/, /vote\(/)));
need('votes.service.ts: в 18 уже закрыто', () => /hour\(\)\s*(>=\s*18|>\s*17)|(18\s*<=|17\s*<)\s*this\.clock\.hour\(\)|hour\s*(>=\s*18|>\s*17)|hour(\(\))?\s*<\s*18/.test(svc()));
step(3);
need('подставные часы у целого приложения', () => c.calls('overrideProvider', own).ok || (c.calls('createNestApplication', own).ok && c.text(/\.(test|spec)\.ts$/).includes('VotesController')));
need('каждому тесту новый сервер, потом он закрывается', () => fresh() && closed());
need('тест: голос за «Айран», 201', () => T((w) => has(w, /\/votes/, /Айран/, /201/)));
need('перед каждым запросом стоит await', asked);
need('тест: «Шарик», 404', () => T((w) => has(w, /\/votes/, /Шарик/, /404/)));
step(4);
need('тест: GET /votes/winner, впереди «Айран»', () => T((w) => has(w, /\/votes\/winner/, /Айран/, /Плов/)));
need('votes.controller.ts: адрес winner', () => /@Get\(\s*["'`]\/?winner["'`]/.test(c.text(/controller\.ts$/)));
