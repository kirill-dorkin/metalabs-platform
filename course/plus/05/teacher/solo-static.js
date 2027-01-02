// Тесты кода #2, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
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
const off = (w) => w.calls("toBeDisabled").ok || has(w, /disabled/);
step(1);
need('тест: три кнопки', () => T((w) => drawn() && w.calls(/^getAllBy|^queryAllBy/).ok && w.num(3) && !clicks(w)));
need('тест: «Верно!» ещё нет', () => T((w) => gone(w) && has(w, /Верно/) && !clicks(w)));
step(2);
need('тест: нажали «Бишкек», появилось «Верно!», «Ош» выключена', () => T((w) => clicks(w) && has(w, /Бишкек/, /Верно/, /Ош/) && off(w)));
need('перед нажатиями стоит await', () => c.calls(/^click$/, mineCall).ok && !c.calls(/^click$/, (x) => mineCall(x) && !awaited(x)).ok);
step(3);
need('тест: нажали «Ош», «Нет, это Бишкек», кнопка «Бишкек» выключена', () => T((w) => clicks(w) && has(w, /Ош/, /Нет, это/) && off(w)));
need('Capital.tsx: кнопки выключает любой ответ', () => c.fn('Capital').ok && !/disabled=\{\s*answer\s*===?\s*right\s*\}/.test(c.text(/Capital\.tsx$/)));
step(4);
need('тест: нажали «Ещё раз», города снова нажимаются', () => T((w) => clicks(w) && has(w, /Ещ[её] раз/) && (w.calls('toBeEnabled').ok || has(w, /\.not\s*\.toBeDisabled/) || gone(w))));
need('Capital.tsx: кнопка «Ещё раз»', () => /Ещ[её] раз/.test(c.text(/Capital\.tsx$/)));
