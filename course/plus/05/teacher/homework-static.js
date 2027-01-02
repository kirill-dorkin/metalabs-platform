// Тесты кода #2, домашнее задание: проверка по коду (engine/code-check.js), код не выполняется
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
need('тест: поле «Город» пустое, кнопка «Показать» выключена', () => T((w) => drawn() && has(w, /Город/, /Показать/, /["'`]{2}|toBeEmpty/) && (w.calls('toBeDisabled').ok || has(w, /disabled/))));
step(2);
need('тест: набрали «Ош», кнопка включилась', () => T((w) => types(w) && has(w, /Ош/, /Показать/) && (w.calls('toBeEnabled').ok || has(w, /\.not\s*\.toBeDisabled|disabled\W+toBe\(false/))));
need('перед нажатиями и набором стоит await', () => c.calls(/^(click|type)$/, mineCall).ok && !c.calls(/^(click|type)$/, (x) => mineCall(x) && !awaited(x)).ok);
step(3);
need('тест: подставной ответ { temp: 24 }, дождались «Ош: 24°»', () => T((w) => fake(w) && waits(w) && clicks(w) && has(w, /temp/, /24\s*°/)));
need('тест: fetch вызван с "/api/weather?city=Ош"', () => T((w) => has(w, /\/api\/weather\?city=/) && w.calls(/^(toHaveBeen(Last|Nth)?CalledWith|toBe|toEqual|toContain)$/).ok));
step(4);
need('тест: ответ 404, «Город не найден»', () => T((w) => fake(w) && waits(w) && has(w, /404/, /Город не найден/)));
need('тест: ответ 500, «Сервер не отвечает»', () => T((w) => fake(w) && waits(w) && has(w, /500/, /Сервер не отвечает/)));
step(5);
need('тест: fetch бросает ошибку, «Нет связи с сервером»', () => T((w) => fake(w) && waits(w) && has(w, /throw|reject/i, /Нет связи/)));
need('Weather.tsx: текст «Нет связи с сервером»', () => /Нет связи с сервером/.test(c.text(/Weather\.tsx$/)));
step(6);
need('тест: после ответа город лежит в localStorage', () => T((w) => fake(w) && w.calls('getItem').ok && has(w, /city/, /Ош/)));
need('тест: сохранённый город уже в поле', () => T((w) => w.calls('setItem').ok && drawn() && has(w, /Нарын/, /city/)));
need('Weather.tsx: город сохраняется и читается', () => c.fn('Weather').calls('setItem').ok && c.fn('Weather').calls('getItem').ok);
