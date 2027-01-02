// Тесты кода #2, практика: проверка по коду (engine/code-check.js), код не выполняется
const mine = (n) => /\.(test|spec)\.[jt]sx?$/.test(n.getSourceFile().fileName);
// тест (test, it, test.each) вместе с помощниками и переменными из файла с тестами
const wide = (x) => new x.constructor(c, x.deep().roots.filter(mine));
const T = (ok) => c.calls(/^(test|it|each)$/, (x) => { const w = wide(x); return (w.calls("expect").ok || w.calls(/^find(All)?By/).ok) && ok(w); }).ok;
// текст теста: строка, шаблон или регулярное выражение, всё равно
const has = (w, ...res) => res.every((re) => w.roots.some((n) => re.test(n.getText())));
const sync = (x) => /^(fireEvent|act)\b/.test(x.roots[0].getText());
const awaited = (x) => sync(x) || /^(await|return)\b/.test(x.roots[0].parent.getText()) || x.roots[0].parent.getText().startsWith("=>");
const mineCall = (x) => mine(x.roots[0]) && /^(userEvent|user|fireEvent|u)\./.test(x.roots[0].getText());
const drawn = () => c.calls("render", (x) => mine(x.roots[0])).ok; // в тесте или в beforeEach
const clicks = (w) => w.calls(/^(click|tripleClick|dblClick|keyboard|submit)$/).ok;
const types = (w) => w.calls(/^(type|paste|change|keyboard|input)$/).ok;
const waits = (w) => w.calls(/^(find(All)?By\w+|waitFor)$/, awaited).ok;
const gone = (w) => w.calls(/^query(All)?By/).ok || w.calls("waitForElementToBeRemoved").ok;
// подставной fetch стоит в тесте, в beforeEach или в помощнике
const fake = (w) => has(w, /stubGlobal|spyOn|(globalThis|window|global)\.fetch\s*=|mock(Resolved|Implementation|Return|Rejected)/);
step(1);
need('тест: render, заголовок «Список покупок» и «Пока пусто»', () => T((w) => drawn() && has(w, /Список покупок/, /Пока пусто/)));
step(2);
need('тест: набрали «Молоко», нажали «Добавить»', () => T((w) => types(w) && clicks(w) && has(w, /Молоко/, /Добавить/)));
need('тест: «Пока пусто» исчезло (queryBy…)', () => T((w) => types(w) && gone(w) && has(w, /Молоко/, /Пока пусто/)));
need('перед нажатиями и набором стоит await', () => c.calls(/^(click|type)$/, mineCall).ok && !c.calls(/^(click|type)$/, (x) => mineCall(x) && !awaited(x)).ok);
step(3);
need('тест: набрали одни пробелы, осталось «Пока пусто»', () => T((w) => types(w) && has(w, /["'`]\s+["'`]/, /Пока пусто/) && !has(w, /Молоко/)));
need('ShoppingList.tsx: пробелы убирает trim', () => c.fn('ShoppingList').calls('trim').ok);
step(4);
need('тест: подставной fetch, дождались «Айран»', () => T((w) => fake(w) && clicks(w) && waits(w) && has(w, /Айран/, /списо?к друга/i)));
need('тест: fetch вызван с "/friend.json"', () => T((w) => has(w, /friend\.json/) && w.calls(/^(toHaveBeen(Last|Nth)?CalledWith|toBe|toEqual|toContain)$/).ok));
step(5);
need('тест: сервер ответил 500, на странице «Не получилось…»', () => T((w) => fake(w) && waits(w) && has(w, /500|ok:\s*false|Rejected|throw/, /Не получилось/)));
