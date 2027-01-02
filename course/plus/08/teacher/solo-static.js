// Tailwind #2, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
// Помощники: классы каждого элемента вместе с условиями, шаблонами и переменными. Порядок классов и тег не важны.
const list = (s) => s.prop('className').roots.map((r) => c.pick((n) => n === r).deep().strings().join(' ').split(/\s+/));
// один элемент, у которого есть все эти классы; one(…) по всей работе, oneIn(где, …) внутри тега или компонента
const oneIn = (s, ...res) => list(s).some((t) => res.every((r) => t.some((x) => new RegExp('^(?:' + r + ')$').test(x))));
const one = (...res) => oneIn(c, ...res);
const COLOR = '(?:[a-z]+(?:-\\d+)?|\\[.+\\])(?:/\\d+)?'; // rose-700, white, brand, [#123456]
const ROUND = 'rounded(?:-(?!none)\\S+)?';
const css = c.text(/\.css$/).replace(/\/\*[\s\S]*?\*\//g, ''), theme = (css.match(/@theme[^{]*\{([^}]*)\}/g) || []).join(' ');
step(1);
need('@theme: --color-lamp и --font-display', () => /--color-lamp\s*:\s*[^;\s]/.test(theme) && /--font-display\s*:\s*[^;\s]/.test(theme));
need('заголовок этим шрифтом, крупный', () => oneIn(c.tag('h1'), 'font-display', '(?:\\w+:)?text-(?:\\dxl|\\[\\S+\\])'));
step(2);
need('от 640px две колонки, от 1024px четыре', () => one('grid', '(?:sm|min-\\[640px\\]):grid-cols-2', '(?:lg|min-\\[1024px\\]):grid-cols-4'));
need('на телефоне одна колонка: без приставки колонок нет', () => !one('grid-cols-[2-9]'));
need('карточка: рамка, отступ, скругление', () => one('border(?:-\\d)?', 'p[xy]?-\\S+', ROUND));
step(3);
need('горит: фон lamp и чёрный текст по условию room.on', () => one('bg-lamp', 'text-(?:black|\\w+-(?:800|900|950))') && c.prop('className').uses('on') || one('bg-lamp', 'text-(?:black|\\w+-(?:800|900|950))') && c.prop('className').deep().uses('on'));
step(4);
need('кнопка выключена без связи: disabled и room.online', () => c.prop('disabled').deep().uses('online'));
need('приставка disabled: бледная, курсор «запрещено»', () => one('disabled:(?:opacity|bg|text)-\\S+', 'disabled:cursor-not-allowed'));
step(5);
need('ночью тёмный фон и светлый текст', () => one('dark:bg-\\S+', 'dark:text-(?:white|\\w+-(?:50|100|200|300))'));
need('тема как в системе: без @custom-variant dark', () => !/@custom-variant\s+dark/.test(css));
