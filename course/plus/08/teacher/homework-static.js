// Tailwind #2, домашнее: проверка по коду (engine/code-check.js), код не выполняется
// Помощники: классы каждого элемента вместе с условиями, шаблонами и переменными. Порядок классов и тег не важны.
const list = (s) => s.prop('className').roots.map((r) => c.pick((n) => n === r).deep().strings().join(' ').split(/\s+/));
// один элемент, у которого есть все эти классы; one(…) по всей работе, oneIn(где, …) внутри тега или компонента
const oneIn = (s, ...res) => list(s).some((t) => res.every((r) => t.some((x) => new RegExp('^(?:' + r + ')$').test(x))));
const one = (...res) => oneIn(c, ...res);
const COLOR = '(?:[a-z]+(?:-\\d+)?|\\[.+\\])(?:/\\d+)?'; // rose-700, white, brand, [#123456]
const ROUND = 'rounded(?:-(?!none)\\S+)?';
const css = c.text(/\.css$/).replace(/\/\*[\s\S]*?\*\//g, ''), theme = (css.match(/@theme[^{]*\{([^}]*)\}/g) || []).join(' ');
const button = () => c.page('Button');
step(1);
need('@theme: --color-arena, --color-spark, --font-display', () => ['color-arena', 'color-spark', 'font-display'].every((n) => new RegExp('--' + n + '\\s*:\\s*[^;\\s]').test(theme)));
need('шапка цвета arena', () => oneIn(c.tag('header'), 'bg-arena') || oneIn(c.page('Header'), 'bg-arena'));
need('заголовок: text-spark, font-display, крупный', () => oneIn(c.tag('h1'), 'text-spark', 'font-display', '(?:\\w+:)?text-(?:\\dxl|\\[\\S+\\])'));
step(2);
need('кнопка «День / ночь» в шапке', () => c.says('День / ночь'));
need('от 640px в ряд, по краям, по середине', () => one('(?:sm|min-\\[640px\\]):(?:flex|flex-row|grid-flow-col|grid-cols-\\S+)', '(?:sm:)?justify-between', '(?:sm:)?items-center'));
step(3);
need('карточки: от 768px две колонки, от 1024px три', () => one('grid', '(?:md|min-\\[768px\\]):grid-cols-2', '(?:lg|min-\\[1024px\\]):grid-cols-3'));
need('на телефоне одна колонка: без приставки колонок нет', () => !one('grid-cols-[2-9]'));
need('в карточке название, город и «Игроков: N из M»', () => c.uses('name', 'city', 'players', 'max') && c.says('Игроков'));
step(4);
need('компонент Button: children и variant', () => button().tag('button').ok && button().uses('children', 'variant'));
need('вид main цвета arena, вид quiet серый', () => button().says(/(^|\s)bg-arena(\s|$)/) && button().says(/(^|\s)bg-(slate|gray|zinc|neutral|stone)-\d+(\s|$)/));
need('отступы и скругление общие для видов', () => oneIn(button(), 'p[xy]?-\\S+', ROUND));
need('классы не склеены из частей: bg-${variant}', () => !button().strings().some((s) => /[\w:]-\u0001/.test(s)));
need('«Вступить» и «День / ночь» через Button, в шапке quiet', () => c.tag('Button').size >= 2 && c.tag('Button').prop('variant').says(/^quiet$/));
step(5);
need('команды в useState, «Вступить» меняет копию', () => c.calls('useState').ok && c.calls('map', (x) => x.has('SpreadAssignment')).ok);
need('набралось пять: disabled и «Мест нет»', () => c.tag('Button').prop('disabled').ok && c.says('Мест нет'));
need('бледность в Button: disabled:opacity-…', () => oneIn(button(), 'disabled:(?:opacity|bg|text)-\\S+') && (button().tag('button').prop('disabled').ok || button().has('JsxSpreadAttribute')));
step(6);
need('карточка group, название group-hover:text-…', () => one('group') && one('(?:dark:)?group-hover:(?:dark:)?text-\\S+'));
step(7);
need('index.css: @custom-variant dark с классом .dark', () => /@custom-variant\s+dark\b[^;{]*(\{[^}]*)?\.dark\b/.test(css));
need('ночью тёмный фон страницы и карточек, светлый текст', () => one('dark:bg-\\S+', 'dark:text-(?:white|\\w+-(?:50|100|200|300))') && list(c).filter((t) => t.some((x) => /^dark:bg-/.test(x))).length >= 2);
need('класс dark на <html>', () => c.uses('documentElement', 'classList') && c.says(/^dark$/));
need('выбор в localStorage: записать и прочитать', () => c.calls('setItem').ok && c.calls('getItem').ok);
