// Позиционирование и слои по шагам ТЗ. Запись любая: 0 и 0px, white и #fff
const n = (v) => (/^-?[\d.]/.test(v) ? parseFloat(v) + 'px' : v);
const col = (sel, prop) => css(sel, prop).replace(/^white$/, '#fff').replace(/^#(\w)(\w)(\w)(\w?)$/, '#$1$1$2$2$3$3$4$4');
const pad = (sel) => ['top', 'right', 'bottom', 'left'].map((x) => n(css(sel, 'padding-' + x))).join(' ');
// какие стороны заданы: лишняя сторона растянет или утащит элемент
const place = (sel) => css(sel, 'position') + ['top', 'right', 'bottom', 'left'].map((x) => [x, n(css(sel, x))]).filter(([, v]) => v !== '—' && v !== 'auto').map(([x, v]) => ' · ' + x + ' ' + v).join('');
const look = (sel) => 'padding ' + pad(sel) + ' · фон ' + col(sel, 'background-color') + ' · текст ' + col(sel, 'color');
const anchor = (sel) => (/^(relative|absolute|sticky|fixed)$/.test(css(sel, 'position')) ? 'точка отсчёта' : 'не точка отсчёта');
step(1);
log('меню: ' + place('.nav'));
log('меню: фон ' + col('.nav', 'background-color') + ' · линия снизу ' + n(css('.nav', 'border-bottom-width')) + ' ' + css('.nav', 'border-bottom-style') + ' ' + col('.nav', 'border-bottom-color'));
step(2);
log('карточка: ' + anchor('.product'));
log('хит: ' + place('.product__hit'));
log('хит: ' + look('.product__hit') + ' · скругление ' + n(css('.product__hit', 'border-radius')));
step(3);
log('скидка: ' + place('.product__sale'));
log('скидка: ' + look('.product__sale') + ' · скругление ' + n(css('.product__sale', 'border-radius')));
step(4);
log('фото: ' + anchor('.product__photo'));
log('цена: ' + place('.product__price'));
log('цена: padding ' + pad('.product__price') + ' · фон ' + col('.product__price', 'background-color') + ' · ' + css('.product__price', 'font-weight').replace(/^700$/, 'bold'));
step(5);
log('распродано: ' + place('.product__sold'));
log('распродано: ' + css('.product__sold', 'display') + ' · ' + css('.product__sold', 'justify-content') + ' · ' + css('.product__sold', 'align-items') + ' · фон ' + col('.product__sold', 'background-color') + ' · ' + css('.product__sold', 'font-size'));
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
