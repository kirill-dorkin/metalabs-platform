// Tailwind #1, практика: проверка по коду (engine/code-check.js), код не выполняется
// Помощники: классы каждого элемента вместе с условиями, шаблонами и переменными. Порядок классов и тег не важны.
const list = (s) => s.prop('className').roots.map((r) => c.pick((n) => n === r).deep().strings().join(' ').split(/\s+/));
// один элемент, у которого есть все эти классы; one(…) по всей работе, oneIn(где, …) внутри тега или компонента
const oneIn = (s, ...res) => list(s).some((t) => res.every((r) => t.some((x) => new RegExp('^(?:' + r + ')$').test(x))));
const one = (...res) => oneIn(c, ...res);
const COLOR = '(?:[a-z]+(?:-\\d+)?|\\[.+\\])(?:/\\d+)?'; // rose-700, white, brand, [#123456]
const ROUND = 'rounded(?:-(?!none)\\S+)?';
step(1);
need('vite.config.js: плагин tailwindcss() в списке plugins', () => c.imports('@tailwindcss/vite') && c.prop('plugins').calls(/^(?!react$)/i).ok);
need('src/index.css: @import "tailwindcss"', () => /@import\s+["']tailwindcss["']/.test(c.text(/\.css$/).replace(/\/\*[\s\S]*?\*\//g, '')));
step(2);
need('страница по центру: mx-auto и max-w-3xl', () => one('m[x]?-auto', 'max-w-(?:3xl|\\[768px\\]|\\[48rem\\])'));
need('отступ страницы 24px: p-6', () => one('max-w-\\S+', 'p[xy]?-(?:5|6|7|8|\\[24px\\]|\\[1\\.5rem\\])'));
need('заголовок h1: крупный и жирный', () => oneIn(c.tag('h1'), 'text-(?:2xl|3xl|4xl|\\[\\S+\\])', 'font-(?:semibold|bold|extrabold|black)'));
need('дата серая: text-slate-…', () => one('text-(?:slate|gray|zinc|neutral|stone)-\\d+'));
step(3);
need('карточка li: голубой фон, отступ 16px, скругление', () => one('bg-(?:sky|blue|cyan)-\\d+', 'p[xy]?-(?:3|4|5|6|\\[16px\\]|\\[1rem\\])', ROUND) && oneIn(c.tag('li'), ROUND));
need('название города h2 жирное', () => oneIn(c.tag('h2'), 'font-(?:semibold|bold|extrabold|black)'));
need('температура крупная: text-3xl', () => oneIn(c.tag('li'), 'text-(?:2xl|3xl|4xl|\\[\\S+\\])'));
step(4);
need('город и температура: flex, justify-between, items-center', () => oneIn(c.tag('li'), 'flex', 'justify-between', 'items-center'));
step(5);
need('список: grid, две колонки, промежуток 16px', () => one('grid', 'grid-cols-2', 'gap-(?:3|4|5|6|\\[16px\\]|\\[1rem\\])'));
need('от даты до списка отступ сверху', () => oneIn(c.tag('ul'), 'm[ty]-\\S+') || one('text-\\S+', 'mb-\\S+') || one('pb-\\S+'));
step(6);
need('кнопка: фон, белый текст, отступы, скругление', () => oneIn(c.tag(/^button$|Button/), 'bg-' + COLOR, 'text-white', 'p[xy]?-\\S+', ROUND) || oneIn(c.fn(/Button/), 'bg-' + COLOR, 'text-white', 'p[xy]?-\\S+', ROUND));
need('под мышкой другой цвет: hover:bg-…', () => one('hover:bg-' + COLOR));
need('при выборе клавишей Tab контур: focus-visible:outline-2', () => one('focus(?:-visible)?:(?:outline|ring)-\\S+'));
