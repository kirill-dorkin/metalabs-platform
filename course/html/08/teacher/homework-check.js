// display и коробки по шагам ТЗ
const n = (v) => parseFloat(v); // «0» и «0px», padding одной строкой или по сторонам: одно и то же
const pad = (sel) => ['top', 'right', 'bottom', 'left'].map((x) => n(css(sel, 'padding-' + x))).join(' ');
const bold = (sel) => (css(sel, 'font-weight') === 'bold' || n(css(sel, 'font-weight')) >= 600 ? 'жирный' : 'обычный');
// точки можно убрать и у списка, и у его пунктов: на странице одно и то же
const marker = (list, item) => (css(item, 'list-style-type') === 'none' ? 'none' : css(list, 'list-style-type'));
step(1);
log('логотип: ' + css('.header__logo', 'display') + ' · ' + css('.header__logo', 'font-size') + ' · ' + bold('.header__logo'));
step(2);
log('меню: ' + css('.menu', 'display') + ' · точки ' + marker('.menu', '.menu__item') + ' · слева ' + n(css('.menu', 'padding-left')));
// ссылка внутри flex-пункта: block и inline-block выглядят одинаково
log('пункт: ' + (/block/.test(css('.menu__link', 'display')) ? 'коробка' : 'строчный') + ' · padding ' + pad('.menu__link') + ' · линия ' + css('.menu__link', 'text-decoration'));
log('админка: ' + css('.menu__item--staff', 'display'));
step(3);
log('бейдж: ' + css('.badge', 'display') + ' · ' + pad('.badge') + ' · ' + css('.badge', 'background-color') + ' · ' + css('.badge', 'border-radius'));
log('пустой бейдж: ' + css('.badge--empty', 'visibility') + ' · место ' + css('.badge--empty', 'display'));
step(4);
log('размеры: точки ' + marker('.sizes', '.sizes__item') + ' · слева ' + n(css('.sizes', 'padding-left')));
log('размер: ' + css('.sizes__item', 'display') + ' · ' + css('.sizes__item', 'width') + ' × ' + css('.sizes__item', 'height') + ' · ' + css('.sizes__item', 'text-align') + ' · ' + css('.sizes__item', 'line-height'));
log('рамка размера: ' + css('.sizes__item', 'border-width') + ' ' + css('.sizes__item', 'border-style') + ' ' + css('.sizes__item', 'border-color'));
step(5);
log('кнопка: ' + css('.button', 'display') + ' · ' + css('.button', 'width') + ' · padding ' + pad('.button'));
log('вид кнопки: ' + css('.button', 'background-color') + ' · ' + css('.button', 'color') + ' · ' + css('.button', 'text-align') + ' · линия ' + css('.button', 'text-decoration'));
step(6);
log('подвал: ' + css('.footer', 'display') + ' · снаружи ' + css('.footer', 'margin-top') + ' · внутри ' + css('.footer', 'padding-top'));
log('линия: ' + css('.footer', 'border-top-width') + ' ' + css('.footer', 'border-top-style') + ' ' + css('.footer', 'border-top-color'));
log('пункт подвала: справа ' + css('.footer__item', 'margin-right'));
