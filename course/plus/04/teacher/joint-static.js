// Тесты кода #1, вместе: проверка по коду (engine/code-check.js), код не выполняется
const mine = (n) => /\.(test|spec)\.[jt]sx?$/.test(n.getSourceFile().fileName);
// тест (test, it, test.each) вместе с тем, что он берёт из файла с тестами: помощники, таблицы, переменные
const wide = (x) => new x.constructor(c, x.deep().roots.filter(mine));
const T = (ok) => c.calls(/^(test|it|each)$/, (x) => { const w = wide(x); return w.calls("expect").ok && ok(w); }).ok;
const SAME = /^(toBe|toEqual|toStrictEqual)$/, DEEP = /^(toEqual|toStrictEqual|toMatchObject)$/, THROWS = /^toThrow(Error)?$/;
// expect(() => fn()).toThrow(): вызов внутри функции, а не раньше expect
const lazy = (w, name) => w.calls("expect", (e) => e.arg(0).calls(name).ok === (e.arg(0).has("ArrowFunction") || e.arg(0).has("FunctionExpression"))).ok;
// функция в cafe.ts написана, а не пустая
const ready = (name) => c.fn(name).ok && (c.fn(name).has("ReturnStatement") || c.fn(name).has("ArrowFunction"));
step(1);
need('тест: total(150, 3) даёт 450, сравнение toBe', () => T((w) => w.calls('total', (x) => x.num(150, 3)).ok && w.calls(SAME).ok && w.num(450)));
step(2);
need('тест: makeOrder("капучино", 180, 2) сравнивается целиком через toEqual', () => T((w) => w.calls('makeOrder').ok && w.calls(DEEP).ok && w.says('капучино') && w.num(180, 2, 360)));
step(3);
need('группа describe', () => c.calls(/^(describe|suite)$/));
need('тест: 999 сом, скидка 0', () => T((w) => w.calls('discount').ok && w.calls(SAME).ok && w.num(999, 0)));
need('тест: ровно 1000 сом, скидка 100', () => T((w) => w.calls('discount').ok && w.calls(SAME).ok && w.num(1000, 100)));
need('тест: 0 сом, скидка 0', () => T((w) => w.calls('discount', (x) => x.num(0)).ok || (w.calls('discount').ok && w.num(0) && (w.calls(/^each$/).ok || !w.num(999)))));
step(4);
need('тест: 450 и 500, сдача 50', () => T((w) => w.calls('change').ok && w.calls(SAME).ok && w.num(450, 500, 50)));
need('тест: 450 и 400, ошибка «Не хватает 50 сом» через toThrow', () => T((w) => w.calls('change').ok && w.calls(THROWS, (x) => !x.arg(0).ok || x.deep().says('Не хватает')).ok && w.num(450, 400)));
need('вызов change внутри стрелки: expect(() => …)', () => T((w) => w.calls(THROWS).ok && w.calls('change').ok && lazy(w, 'change')));
step(5);
need('тесты happyHour: 14, 15, 16 и 17 часов', () => [14, 15, 16, 17].every((h) => T((w) => w.calls('happyHour').ok && w.calls(SAME).ok && w.num(h))));
need('функция happyHour в cafe.ts', () => ready('happyHour'));
