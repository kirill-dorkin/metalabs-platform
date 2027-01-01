// Позиционирование и слои по шагам ТЗ. Запись любая: 0 и 0px, white и #fff сравнивает sameValue
const pad = (sel) => ['top', 'right', 'bottom', 'left'].map((x) => css(sel, 'padding-' + x)).join(' ');
// какие стороны заданы: лишняя сторона растянет или утащит элемент. Ширина или высота 100% от края это то же, что обе стороны;
// у sticky левая и правая стороны ничего не меняют
const place = (sel) => {
  const pos = css(sel, 'position'), at = Object.fromEntries(['top', 'right', 'bottom', 'left'].map((x) => [x, css(sel, x)])), free = (x) => /^(—|auto)$/.test(at[x]);
  if (pos === 'sticky') at.left = at.right = 'auto';
  for (const [a, b, size] of [['left', 'right', 'width'], ['top', 'bottom', 'height']]) for (const [x, y] of [[a, b], [b, a]]) if (/^(absolute|fixed)$/.test(pos) && at[x] === '0' && free(y) && css(sel, size) === '100%') at[y] = '0';
  return pos + Object.keys(at).filter((x) => !free(x)).map((x) => ' · ' + x + ' ' + at[x]).join('');
};
const look = (sel) => 'padding ' + pad(sel) + ' · фон ' + css(sel, 'background-color') + ' · текст ' + css(sel, 'color');
const anchor = (sel) => (/^(relative|absolute|sticky|fixed)$/.test(css(sel, 'position')) ? 'точка отсчёта' : 'не точка отсчёта');
step(1);
log('меню: ' + place('.nav'));
log('меню: фон ' + css('.nav', 'background-color') + ' · линия снизу ' + css('.nav', 'border-bottom-width') + ' ' + css('.nav', 'border-bottom-style') + ' ' + css('.nav', 'border-bottom-color'));
step(2);
log('карточка: ' + anchor('.product'));
log('хит: ' + place('.product__hit'));
log('хит: ' + look('.product__hit') + ' · скругление ' + css('.product__hit', 'border-radius'));
step(3);
log('скидка: ' + place('.product__sale'));
log('скидка: ' + look('.product__sale') + ' · скругление ' + css('.product__sale', 'border-radius'));
step(4);
log('фото: ' + anchor('.product__photo'));
log('цена: ' + place('.product__price'));
log('цена: padding ' + pad('.product__price') + ' · фон ' + css('.product__price', 'background-color') + ' · ' + css('.product__price', 'font-weight').replace(/^700$/, 'bold'));
step(5);
log('распродано: ' + place('.product__sold'));
log('распродано: ' + css('.product__sold', 'display') + ' · ' + css('.product__sold', 'justify-content') + ' · ' + css('.product__sold', 'align-items') + ' · фон ' + css('.product__sold', 'background-color') + ' · ' + css('.product__sold', 'font-size'));
step(6);
log('наверх: ' + place('.to-top'));
log('наверх: ' + look('.to-top'));
step(7);
// номера слоёв ученик выбирает сам, важен порядок
const nav = Number(css('.nav', 'z-index')), up = Number(css('.to-top', 'z-index'));
log('слои: меню ' + (nav > 0 ? 'выше карточек' : 'не поднято') + ' · наверх ' + (up > nav ? 'выше меню' : 'не выше меню'));
step(8);
log('корзина: ' + place('.cart'));
log('корзина: ' + css('.cart', 'display') + ' · ' + css('.cart', 'justify-content') + ' · ' + css('.cart', 'align-items'));
log('корзина: ' + look('.cart'));
