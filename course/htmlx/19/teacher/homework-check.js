// Итоговые стили по шагам ТЗ. Имена областей ученик придумывает сам, поэтому сверяем места блоков в плане, а не слова
const cols = (sel, w) => { let v = css(sel, 'grid-template-columns', w).replace(/minmax\(0(?:px)?, ?1fr\)/g, '1fr').replace(/repeat\((\d+), ?([^()]+)\)/g, (m, n, x) => Array(Number(n)).fill(x.trim()).join(' ')); return v.replace(/auto-fill/, 'auto-fit').replace(/, +/g, ', '); };
const grid = (sel, w) => /^(inline-)?grid$/.test(css(sel, 'display', w));
const num = (v) => v.replace(/^0px$/, '0');
// место блока в плане: ряды и колонки, которые занимает его имя
const place = (box, sel, w) => {
  const rows = (css(box, 'grid-template-areas', w).match(/["'][^"']*["']/g) || []).map((r) => r.slice(1, -1).trim().split(/\s+/));
  if (!grid(box, w) || !rows.length) return 'плана нет';
  if (rows.some((r) => r.length !== rows[0].length)) return 'в рядах плана разное число слов';
  const name = css(sel, 'grid-area', w), R = [], C = [];
  rows.forEach((r, i) => r.forEach((x, k) => { if (x.toLowerCase() === name.toLowerCase()) { R.push(i + 1); C.push(k + 1); } }));
  if (!R.length) return 'нет места в плане';
  const r = [Math.min(...R), Math.max(...R)], c = [Math.min(...C), Math.max(...C)];
  if ((r[1] - r[0] + 1) * (c[1] - c[0] + 1) !== R.length) return 'область не прямоугольник';
  return 'ряд ' + [...new Set(r)].join('-') + ', колонка ' + [...new Set(c)].join('-');
};
const center = (sel, axis, w) => { const both = css(sel, 'place-items', w).split(' '), own = css(sel, (axis === 'x' ? 'justify' : 'align') + '-items', w); return (own !== '—' ? own : (axis === 'x' ? both[1] || both[0] : both[0])) === 'center'; };
step(1);
log('фото: ширина ' + css('.gallery img', 'width') + ' · высота ' + css('.gallery img', 'height') + ' · ' + css('.gallery img', 'object-fit'));
step(2);
for (const w of [375, 1200]) log(w + 'px: фото ' + (grid('.gallery', w) ? cols('.gallery', w) : 'не сетка') + ' · между ними ' + css('.gallery', 'row-gap', w) + ' и ' + css('.gallery', 'column-gap', w));
log('фото под курсором: ' + hover('.gallery img', 'opacity').replace(/^(\.8|80%)$/, '0.8') + ' · ' + (/(^|,|\s)(opacity|all)\b.*?(0?\.3s|300ms)|^(0?\.3s|300ms)/.test(css('.gallery img', 'transition')) ? 'плавно за 0.3s' : 'не плавно'));
step(3);
for (const w of [599, 600]) log(w + 'px: слова ' + (grid('.icons', w) ? cols('.icons', w) : 'не сетка') + ' · между ними ' + css('.icons', 'row-gap', w) + ' и ' + css('.icons', 'column-gap', w));
log('овал в середине ячейки: ' + (center('.icons', 'x') ? 'по ширине' : 'нет') + ' · ' + (center('.icons', 'y') ? 'по высоте' : 'нет'));
step(4);
for (const w of [375, 1200]) log(w + 'px: карточки ' + (grid('.cards', w) ? cols('.cards', w) : 'не сетка') + ' · между ними ' + css('.cards', 'row-gap', w) + ' и ' + css('.cards', 'column-gap', w));
step(5);
const A = '.cards article';
log('название: ' + place(A, '.cards h3') + ' · время: ' + place(A, '.cards .time') + ' · цена: ' + place(A, '.cards .price'));
const self = [css('.cards .price', 'align-self'), css('.cards .price', 'place-self').split(' ')[0]].find((v) => v !== '—');
log('колонки карточки: ' + cols(A) + ' · цена посередине: ' + ((self ? self === 'center' : center(A, 'y')) ? 'да' : 'нет'));
// place-items: center всей карточке ставит цену верно, но сдвигает название и время от левого края
const side = (sel) => [css(sel, 'justify-self'), css(sel, 'place-self').split(' ').pop(), css(A, 'justify-items'), css(A, 'place-items').split(' ').pop()].find((v) => v !== '—') || 'stretch';
log('у левого края: название ' + ['.cards h3', '.cards .time'].map((s) => (/^(stretch|normal|start|self-start|flex-start|left)$/.test(side(s)) ? 'да' : 'нет')).join(' · время '));
step(6);
for (const w of [375, 899]) log(w + 'px: шапка: ' + place('body', 'header', w) + ' · тёмная колонка: ' + place('body', 'aside', w) + ' · разделы: ' + place('body', 'main', w));
step(7);
log('900px: шапка: ' + place('body', 'header', 900) + ' · разделы: ' + place('body', 'main', 900) + ' · тёмная колонка: ' + place('body', 'aside', 900));
log('ширины на 900px: ' + cols('body', 900));
step(8);
const tall = (w) => { const v = [css('aside', 'align-self', w), css('aside', 'place-self', w).split(' ')[0], css('body', 'align-items', w), css('body', 'place-items', w).split(' ')[0]].find((x) => x !== '—') || 'stretch'; return /^(flex-)?start$/.test(v) ? 'по тексту' : 'не по тексту'; };
log('899px: колонка ' + (css('aside', 'position', 899) === 'sticky' ? 'прилипает' : 'уезжает'));
log('900px: колонка ' + (css('aside', 'position', 900) === 'sticky' ? 'прилипает' : 'уезжает') + ' · от верха ' + num(css('aside', 'top', 900)) + ' · высота ' + tall(900));
