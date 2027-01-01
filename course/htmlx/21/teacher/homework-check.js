// Записать размер можно по-разному, поэтому сравниваем результат: сколько пикселей выходит на этой ширине, какие блоки друг под другом
const val = (sel, prop, w) => css(sel, prop, w).replace(/var\((--[\w-]+)[^)]*\)/g, (m, name) => [css('body', name, w), css('html', name, w)].find((x) => x !== '—') || m);
const zero = (v) => v.replace(/^0$/, '0px');
// размер шрифта, который растёт с настройками: 1.25rem, 1.25em и 125% это одно и то же; пиксели остаются пикселями
const size = (sel, w) => { const v = css(sel, 'font-size', w), m = /^([\d.]+)(rem|em|%)$/.exec(v); return m ? Number(m[1]) / (m[2] === '%' ? 100 : 1) + 'rem' : v; };
// длина в пикселях: проценты от base, vw от экрана w; понимаем calc(100% - 32px) и min(100%, 380px)
const len = (v, base, w) => {
  const f = /^(?:calc|min)\((.*)\)$/.exec(v);
  if (f) return Math.min(...f[1].split(', ').map((x) => len(x, base, w)));
  if (v.includes(' - ')) return v.split(' - ').map((x) => len(x, base, w)).reduce((a, b) => a - b);
  if (v.includes(' * ')) return v.split(' * ').map((x) => len(x, base, w)).reduce((a, b) => a * b);
  const m = /^([\d.]+)(px|rem|%|vw|)$/.exec(v);
  return m ? m[1] * { px: 1, '': 1, rem: 16, '%': base / 100, vw: w / 100 }[m[2]] : NaN;
};
// карточка по центру слоя во весь экран: поля дают отступ слоя, внешний отступ карточки или её ширина; шире слоя она не бывает (flex сжимает)
const card = (w) => {
  const gap = (sel, prop) => len(css(sel, prop, w), w, w) || 0, left = gap('.modal', 'padding-left') + gap('.modal-card', 'margin-left'), right = gap('.modal', 'padding-right') + gap('.modal-card', 'margin-right');
  const room = w - gap('.modal', 'padding-left') - gap('.modal', 'padding-right'), max = len(css('.modal-card', 'max-width', w), room, w);
  const width = Math.min(len(css('.modal-card', 'width', w), room, w), Number.isNaN(max) ? w : max, w - left - right), free = (w - left - right - width) / 2;
  return Number.isNaN(width) ? { width: 'по содержимому', edges: 'разные' } : { width: Math.round(width) + 'px', edges: Math.round(left + free) + 'px и ' + Math.round(right + free) + 'px' };
};
// сколько колонок у сетки: repeat(2, 1fr) и 1fr 1fr это одно и то же; без сетки блоки стоят в один столбик
const cols = (sel, w) => {
  const v = css(sel, 'grid-template-columns', w).replace(/repeat\((\d+), ((?:[^()]|\([^()]*\))+)\)/g, (m, k, x) => Array(Number(k)).fill(x).join(' ')).replace(/\([^)]*\)/g, '');
  return css(sel, 'display', w) !== 'grid' || v === '—' || v === 'none' ? 1 : v.split(' ').length;
};
const NAMES = { head: 'шапка', main: 'разделы', side: 'мастер-класс' };
const order = (w) => {
  if (css('body', 'display', w) === 'grid') return [...new Set(css('body', 'grid-template-areas', w).match(/[a-z]+/g) || [])].map((x) => NAMES[x] || x).join(', ');
  return [['header', 'шапка'], ['main', 'разделы'], ['aside', 'мастер-класс']].map(([sel, name], i) => [Number(css(sel, 'order', w)) || 0, i, name]).sort((a, b) => a[0] - b[0] || a[1] - b[1]).map((x) => x[2]).join(', ');
};
const sides = (sel, prop, w) => ['top', 'right', 'bottom', 'left'].map((x) => zero(val(sel, prop + '-' + x, w))).join(' ');
const inside = (sel) => (['left', 'right'].every((x) => /var\(--side\)/.test(css(sel, 'padding-' + x))) ? 'из --side' : 'не из --side');
const stays = (w) => (/^(sticky|fixed)$/.test(css('header', 'position', w)) ? 'остаётся на месте' : 'уезжает');
// название на всю строку, меню под ним: перенос и 100%, колонка или обычный блок
const under = (w) => {
  const d = css('header', 'display', w);
  if (d !== 'flex') return cols('header', w) === 1 ? 'под названием' : 'рядом';
  if (/^column/.test(css('header', 'flex-direction', w))) return 'под названием';
  return /^wrap/.test(css('header', 'flex-wrap', w)) && [css('.logo', 'flex-basis', w), css('.logo', 'width', w)].includes('100%') ? 'под названием' : 'рядом';
};
const color = (v) => v.replace(/^(#fff|white|rgb\(255, 255, 255\))$/, '#ffffff');

step(1);
log('название: ' + size('header h1') + ' · подводки: ' + size('#about > p') + ' · надпись на фото: ' + size('.hero p', 800));
step(2);
log('по краям карточки окна на 375: ' + card(375).edges + ' · на 320: ' + card(320).edges + ' · ширина на 1280: ' + card(1280).width);
step(3);
log('поля по бокам: шапка ' + inside('header') + ' · разделы ' + inside('main'));
log('на 1280: шапка ' + sides('header', 'padding', 1280) + ' · разделы ' + sides('main', 'padding', 1280));
step(4);
log('фото на 999: ' + css('.hero', 'min-height', 999) + ', надпись ' + size('.hero p', 999) + ' · на 1000: ' + css('.hero', 'min-height', 1000) + ', надпись ' + size('.hero p', 1000));
const times = (v, k) => parseFloat(v) * k + v.replace(/[\d.]+/, '');
// 18px можно дать строке или всей колонке, тогда заголовку возвращают его размер: обычный h2 в полтора раза крупнее текста колонки
const column = (w) => {
  const all = size('aside', w).replace('—', '1rem'), h2 = size('aside h2', w);
  return css('body', 'grid-template-columns', w).split(' ').pop() + ', строка ' + size('aside p', w).replace('—', all) + ', заголовок ' + (h2 === '—' ? times(all, 1.5) : h2);
};
log('колонка сбоку на 999: ' + column(999) + ' · на 1000: ' + column(1000));
step(5);
log('колонок на 700: ' + cols('body', 700) + ' · на 701: ' + cols('body', 701));
log('порядок на 700: ' + order(700));
log('вокруг «Ближайшего мастер-класса» на 700: ' + sides('aside', 'margin', 700));
log('поля по бокам на 700: шапка ' + val('header', 'padding-left', 700) + ' · разделы ' + val('main', 'padding-left', 700) + ' · на 701: ' + val('main', 'padding-left', 701));
step(6);
log('шапка при прокрутке на 700: ' + stays(700) + ' · на 701: ' + stays(701));
log('высота шапки на 700: ' + (/^(0|0px|auto|unset|initial|—)$/.test(css('header', 'min-height', 700)) ? 'по содержимому' : css('header', 'min-height', 700)) + ' · меню ' + under(700) + ' · на 701 ' + under(701));
step(7);
log('значков в ряд на 700: ' + cols('.icons', 700) + ', между ними ' + css('.icons', 'column-gap', 700) + ' и ' + css('.icons', 'row-gap', 700) + ' · на 701: ' + cols('.icons', 701));
log('фото в ряд на 700: ' + cols('.gallery', 700) + ', высота ' + css('.gallery img', 'height', 700) + ' · на 701: ' + cols('.gallery', 701) + ', высота ' + css('.gallery img', 'height', 701));
log('«Отправить» на 700: ширина ' + css('.modal-card button', 'width', 700) + ', отступ ' + sides('.modal-card button', 'padding', 700) + ' · на 701: ' + sides('.modal-card button', 'padding', 701));
step(8);
log('кнопка на 700: ' + css('.sign', 'position', 700) + ' · слева ' + css('.sign', 'left', 700) + ', справа ' + css('.sign', 'right', 700) + ', снизу ' + css('.sign', 'bottom', 700) + ' · текст ' + css('.sign', 'text-align', 700));
log('цвета кнопки: фон ' + val('.sign', 'background-color', 700) + ' · текст ' + color(val('.sign', 'color', 700)));
log('кнопка на 701: ' + (css('.sign', 'position', 701) === 'fixed' ? 'внизу экрана' : 'в шапке') + ' · под разделами на 700: ' + css('main', 'padding-bottom', 700));
