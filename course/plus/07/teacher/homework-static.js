// Tailwind #1, домашнее: проверка по коду (engine/code-check.js), код не выполняется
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
need('шапка: в ряд, по краям', () => oneIn(c.tag('header'), 'flex', 'justify-between') || oneIn(c.page('Header'), 'flex', 'justify-between'));
need('тёмно-зелёный фон, белый текст, отступ 24px', () => one('bg-(?:green|emerald|teal|lime)-(?:600|700|800|900|950)', 'text-white', 'p[xy]?-(?:5|6|7|8|\\[24px\\]|\\[1\\.5rem\\])'));
need('название крупно и жирно, справа «В корзине»', () => one('text-(?:xl|\\dxl|\\[\\S+\\])', 'font-(?:semibold|bold|extrabold|black)') && c.says('В корзине'));
step(3);
need('компонент PlantCard в каждом растении: map', () => c.calls('map', (x) => x.deep().tag('PlantCard').ok));
need('карточка: отступ 16px, скругление, тень', () => one('p[xy]?-(?:3|4|5|6|\\[16px\\]|\\[1rem\\])', ROUND, 'shadow(?:-\\S+)?'));
need('рисунок text-6xl, название жирным', () => one('text-(?:5xl|6xl|7xl|\\[60px\\])') && oneIn(c.page('PlantCard'), 'font-(?:semibold|bold|extrabold|black)'));
need('в карточке рисунок, название и цена', () => c.page('PlantCard').uses('icon', 'name', 'price'));
step(4);
need('сетка: две колонки, промежуток 16px', () => one('grid', 'grid-cols-2', 'gap-(?:3|4|5|6|\\[16px\\]|\\[1rem\\])'));
need('не шире 768px, по центру, с отступом', () => one('mx?-auto', 'max-w-(?:3xl|\\[768px\\]|\\[48rem\\])') && one('p[xy]?-\\S+', 'max-w-\\S+|grid'));
step(5);
const GREY = 'bg-(?:slate|gray|zinc|neutral|stone)-\\d+';
need('фон выбирает условие inStock: белый или серый', () => c.uses('inStock') && one('bg-white') && one(GREY));
// bg-white задан всегда, а серый добавлен условием: в собранном CSS .bg-white стоит ниже .bg-slate-200 и побеждает
need('белый и серый фон не стоят вместе', () => !c.prop('className').roots.some((r) => {
  const all = c.pick((n) => n === r).deep().strings(), has = (s, re) => s.split(/\s+/).some((x) => new RegExp('^(?:' + re + ')$').test(x));
  return all.some((s) => has(s, 'bg-white') && (has(s, GREY) || (s.includes('\u0001') && all.some((x) => has(x, GREY)))));
}));
need('надпись «Ждём в пятницу»', () => c.says('Ждём в пятницу'));
step(6);
need('кнопка «В корзину» на всю ширину, зелёная', () => c.tag('button').says('В корзину') && one('w-full', 'bg-(?:green|emerald|teal|lime)-\\d+'));
need('наведение и фокус с клавиатуры', () => one('hover:bg-' + COLOR, 'focus(?:-visible)?:(?:outline|ring)-\\S+'));
need('число в корзине: useState в App, функция из props', () => c.calls('useState').ok && c.tag('PlantCard').pick((n) => /^on|add|click|buy/i.test(n.name?.text || '')).ok);
need('нажатие увеличивает число на один', () => c.tag('button').prop('onClick').ok && (c.num(1) || c.has('PlusPlusToken')));
