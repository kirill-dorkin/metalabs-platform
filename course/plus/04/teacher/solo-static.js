// Тесты кода #1, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
const mine = (n) => /\.(test|spec)\.[jt]sx?$/.test(n.getSourceFile().fileName);
// тест (test, it, test.each) вместе с тем, что он берёт из файла с тестами: помощники, таблицы, переменные
const wide = (x) => new x.constructor(c, x.deep().roots.filter(mine));
const T = (ok) => c.calls(/^(test|it|each)$/, (x) => { const w = wide(x); return w.calls("expect").ok && ok(w); }).ok;
const SAME = /^(toBe|toEqual|toStrictEqual)$/, DEEP = /^(toEqual|toStrictEqual|toMatchObject)$/, THROWS = /^toThrow(Error)?$/;
// expect(() => fn()).toThrow(): вызов внутри функции, а не раньше expect
const lazy = (w, name) => w.calls("expect", (e) => e.arg(0).calls(name).ok === (e.arg(0).has("ArrowFunction") || e.arg(0).has("FunctionExpression"))).ok;
const nick = c.fn('makeNick');
step(1);
need('тест: «Айбек» становится «айбек»', () => T((w) => w.calls('makeNick').ok && w.calls(SAME).ok && w.says(/^Айбек$/) && w.says(/^айбек$/)));
step(2);
need('тест: «Кот И Пёс» становится «кот_и_пёс»', () => T((w) => w.calls('makeNick').ok && w.calls(SAME).ok && w.says(/^Кот И П[её]с$/) && w.says(/^кот_и_п[её]с$/)));
need('nick.ts: заменяются все пробелы, а не первый', () => nick.ok && !nick.calls('replace', (x) => x.arg(0).has('StringLiteral')).ok);
step(3);
need('тест: 12 знаков, ник целый', () => T((w) => w.calls('makeNick').ok && w.says(/^Снежныйбарс1$/) && w.says(/^снежныйбарс1$/)));
need('тест: 13 знаков, лишнее обрезано', () => T((w) => w.calls('makeNick').ok && w.says(/^Снежныйбарс12$/) && w.says(/^снежныйбарс1$/)));
need('nick.ts: остаётся 12 знаков, а не 11', () => nick.ok && nick.num(12) && !nick.num(11));
step(4);
need('тест: makeNick("   ") бросает ошибку «Имя пустое»', () => T((w) => w.calls('makeNick').ok && w.calls(THROWS).ok && w.says(/^\s+$/) && lazy(w, 'makeNick')));
need('nick.ts: пустое имя проверяется после trim', () => nick.ok && nick.calls('trim').ok && !/if\s*\(\s*name\s*===?\s*["'`]{2}\s*\)/.test(c.text(/nick\.ts$/)));
