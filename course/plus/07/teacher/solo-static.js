// Tailwind #1, дополнительно: проверка по коду (engine/code-check.js), код не выполняется
// Помощники: классы каждого элемента вместе с условиями, шаблонами и переменными. Порядок классов и тег не важны.
const list = (s) => s.prop('className').roots.map((r) => c.pick((n) => n === r).deep().strings().join(' ').split(/\s+/));
// один элемент, у которого есть все эти классы; one(…) по всей работе, oneIn(где, …) внутри тега или компонента
const oneIn = (s, ...res) => list(s).some((t) => res.every((r) => t.some((x) => new RegExp('^(?:' + r + ')$').test(x))));
const one = (...res) => oneIn(c, ...res);
const COLOR = '(?:[a-z]+(?:-\\d+)?|\\[.+\\])(?:/\\d+)?'; // rose-700, white, brand, [#123456]
const ROUND = 'rounded(?:-(?!none)\\S+)?';
step(1);
need('страница не шире 448px и по центру', () => one('mx?-auto', 'max-w-(?:md|\\[448px\\]|\\[28rem\\])', 'p[xy]?-\\S+'));
need('заголовок крупный, жирный, по центру', () => oneIn(c.tag('h1'), 'text-(?:\\dxl|\\[\\S+\\])', 'font-(?:semibold|bold|extrabold|black)') && one('text-center'));
step(2);
need('между карточками 16px: gap-4', () => one('grid|flex', 'gap(?:-y)?-(?:3|4|5|6|\\[16px\\]|\\[1rem\\])') || one('space-y-(?:3|4|5|6)'));
need('карточка: рамка, отступ 24px, скругление', () => one('border(?:-\\d)?', 'p[xy]?-(?:5|6|7|8|\\[24px\\]|\\[1\\.5rem\\])', ROUND));
step(3);
need('название и цена в ряд: flex и justify-between', () => one('flex', 'justify-between'));
need('цена крупная и жирная', () => one('text-(?:xl|\\dxl|\\[\\S+\\])', 'font-(?:semibold|bold|extrabold|black)') && (oneIn(c.tag('article'), 'text-(?:xl|\\dxl|\\[\\S+\\])', 'font-(?:semibold|bold|extrabold|black)') || c.tag(/Price|Plan|Card/).ok));
need('список с отступом сверху', () => oneIn(c.tag('ul'), 'm[ty]-\\S+|pt-\\S+') || one('justify-between', 'mb-\\S+'));
step(4);
need('фон выбирает условие с plan.best', () => c.uses('best') && (c.has('ConditionalExpression') || c.has('AmpersandAmpersandToken')) && one('bg-white', 'bg-\\w+-(?:600|700|800|900|950)|bg-black'));
need('на тёмном фоне светлый текст', () => one('bg-\\w+-(?:600|700|800|900|950)|bg-black', 'text-white|text-\\w+-(?:50|100|200)'));
step(5);
need('компонент BuyButton с кнопкой «Купить»', () => c.page('BuyButton').tag('button').says('Купить') || c.tag('BuyButton').says('Купить'));
need('BuyButton стоит в карточке', () => c.tag('BuyButton').ok);
need('на всю ширину, свой цвет', () => oneIn(c.page('BuyButton'), 'w-full', 'bg-' + COLOR));
need('наведение и фокус с клавиатуры', () => oneIn(c.page('BuyButton'), 'hover:\\S+', 'focus(?:-visible)?:\\S+'));
