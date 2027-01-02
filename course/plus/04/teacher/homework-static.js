// Тесты кода #1, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
const mine = (n) => /\.(test|spec)\.[jt]sx?$/.test(n.getSourceFile().fileName);
// тест (test, it, test.each) вместе с тем, что он берёт из файла с тестами: помощники, таблицы, переменные
const wide = (x) => new x.constructor(c, x.deep().roots.filter(mine));
const T = (ok) => c.calls(/^(test|it|each)$/, (x) => { const w = wide(x); return w.calls("expect").ok && ok(w); }).ok;
const SAME = /^(toBe|toEqual|toStrictEqual)$/, DEEP = /^(toEqual|toStrictEqual|toMatchObject)$/, THROWS = /^toThrow(Error)?$/;
// expect(() => fn()).toThrow(): вызов внутри функции, а не раньше expect
const lazy = (w, name) => w.calls("expect", (e) => e.arg(0).calls(name).ok === (e.arg(0).has("ArrowFunction") || e.arg(0).has("FunctionExpression"))).ok;
const ready = (name) => c.fn(name).ok && (c.fn(name).has("ReturnStatement") || c.fn(name).has("ArrowFunction"));
step(1);
need('тест: price(10) даёт 100, сравнение toBe', () => T((w) => w.calls('price').ok && w.calls(SAME).ok && w.num(10, 100)));
step(2);
need('тест: receipt("Айпери", 10) сравнивается целиком через toEqual', () => T((w) => w.calls('receipt').ok && w.calls(DEEP).ok && w.says('Айпери') && w.uses('rider', 'minutes', 'sum', 'thanks')));
step(3);
need('группа describe', () => c.calls(/^(describe|suite)$/));
need('тест: 59 минут, 443 сом', () => T((w) => w.calls('price').ok && w.calls(SAME).ok && w.num(59, 443)));
need('тест: 60 минут, 360 сом', () => T((w) => w.calls('price').ok && w.calls(SAME).ok && w.num(60, 360)));
step(4);
need('тест: 0 минут, ошибка через toThrow', () => T((w) => w.calls('price').ok && w.calls(THROWS, (x) => !x.arg(0).ok || x.deep().says('больше нуля') || x.deep().says('Минут')).ok && w.num(0)));
need('тест: -5 минут, ошибка через toThrow', () => T((w) => w.calls('price').ok && w.calls(THROWS).ok && w.num(5)));
need('вызов price внутри стрелки: expect(() => …)', () => T((w) => w.calls(THROWS).ok && w.calls('price').ok && lazy(w, 'price')));
step(5);
for (const [age, charge, yes] of [[16, 20, true], [15, 100, false], [30, 19, false], [40, 90, true]]) need(`тест: ${age} лет и ${charge}%, ${yes}`, () => T((w) => w.calls('canRide').ok && w.num(age, charge) && (w.has(yes ? 'TrueKeyword' : 'FalseKeyword') || w.calls(yes ? 'toBeTruthy' : 'toBeFalsy').ok)));
need('функция canRide: возраст 16 и заряд 20', () => ready('canRide') && (c.fn('canRide').num(16) || c.fn('canRide').num(15)) && (c.fn('canRide').num(20) || c.fn('canRide').num(19)));
step(6);
need('тест: dayReport([10, 60]) даёт count 2 и sum 460', () => T((w) => w.calls('dayReport').ok && w.num(10, 60, 2, 460)));
need('тест: пустой день, dayReport([])', () => T((w) => (w.calls('dayReport', (x) => x.arg(0).roots[0]?.elements?.length === 0).ok || (w.calls('dayReport').ok && !w.num(460))) && w.num(0)));
need('функция dayReport: reduce и цена из price', () => ready('dayReport') && c.fn('dayReport').calls('reduce').ok && c.fn('dayReport').uses('price'));
