// Tailwind #2, практика: проверка по коду (engine/code-check.js), код не выполняется
// Помощники: классы каждого элемента вместе с условиями, шаблонами и переменными. Порядок классов и тег не важны.
const list = (s) => s.prop('className').roots.map((r) => c.pick((n) => n === r).deep().strings().join(' ').split(/\s+/));
// один элемент, у которого есть все эти классы; one(…) по всей работе, oneIn(где, …) внутри тега или компонента
const oneIn = (s, ...res) => list(s).some((t) => res.every((r) => t.some((x) => new RegExp('^(?:' + r + ')$').test(x))));
const one = (...res) => oneIn(c, ...res);
const COLOR = '(?:[a-z]+(?:-\\d+)?|\\[.+\\])(?:/\\d+)?'; // rose-700, white, brand, [#123456]
const ROUND = 'rounded(?:-(?!none)\\S+)?';
const css = c.text(/\.css$/).replace(/\/\*[\s\S]*?\*\//g, ''), theme = (css.match(/@theme[^{]*\{([^}]*)\}/g) || []).join(' ');
step(1);
need('от 768px две колонки: md:grid-cols-2', () => one('grid', '(?:md|min-\\[768px\\]):grid-cols-2'));
need('от 1024px три колонки: lg:grid-cols-3', () => one('(?:lg|min-\\[1024px\\]):grid-cols-3'));
need('на телефоне одна колонка: без приставки колонок нет', () => !one('grid-cols-[2-9]'));
step(2);
need('шапка от 640px в ряд: sm:flex или sm:flex-row', () => one('(?:sm|min-\\[640px\\]):(?:flex|flex-row|inline-flex|grid-flow-col|grid-cols-\\S+)'));
need('по краям и по середине высоты', () => one('(?:sm:)?justify-between', '(?:sm:)?items-center'));
need('на телефоне не в ряд', () => !oneIn(c.tag('header'), 'flex', '(?:sm:)?justify-between', '(?:sm:)?items-center') || one('flex', 'flex-col'));
step(3);
need('index.css: @theme и --color-brand', () => /--color-brand\s*:\s*[^;\s]/.test(theme));
need('шапка bg-brand, названия text-brand', () => one('bg-brand') && one('text-brand'));
step(4);
need('ночью тёмный фон и светлый текст страницы', () => one('dark:bg-(?:\\w+-(?:700|800|900|950)|black|\\[\\S+\\]|\\w+)', 'dark:text-(?:white|\\w+-(?:50|100|200|300))'));
need('ночью у карточек свой фон', () => oneIn(c.tag('li'), 'dark:bg-\\S+') || oneIn(c.fn(/Card|Club/), 'dark:bg-\\S+'));
need('ночью названия светлее: dark:text-…', () => oneIn(c.tag('h2'), 'dark:text-\\S+'));
step(5);
need('index.css: @custom-variant dark с классом .dark', () => /@custom-variant\s+dark\b[^;{]*(\{[^}]*)?\.dark\b/.test(css));
need('кнопка ставит класс dark на <html>', () => c.tag(/^button$|Button/).ok && c.uses('documentElement', 'classList') && c.says(/^dark$/));
step(6);
need('на карточке group, на надписи group-hover:…', () => oneIn(c, 'group') && one('group-hover:\\S+'));
