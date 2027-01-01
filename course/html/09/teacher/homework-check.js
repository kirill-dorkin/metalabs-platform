// Итоговые стили по шагам ТЗ: порядок строк и запись (сокращённо или нет) любые
const n = (v) => (/^-?[\d.]/.test(v) ? parseFloat(v) + 'px' : v); // 0 и 0px это одно и то же
const col = (sel, prop) => css(sel, prop).replace(/^white$/, '#fff').replace(/^#(.)(.)(.)$/, '#$1$1$2$2$3$3'); // #fff, white и #ffffff один цвет
const pad = (sel) => ['top', 'right', 'bottom', 'left'].map((x) => n(css(sel, 'padding-' + x))).join(' ');
const row = (sel) => css(sel, 'display') + ' · gap ' + css(sel, 'gap');
step(1);
log('страница: margin ' + n(css('body', 'margin-top')) + ' ' + n(css('body', 'margin-left')) + ' · ' + css('body', 'font-family').replace(/["']/g, ''));
log('цвета: фон ' + col('body', 'background-color') + ' · текст ' + col('body', 'color'));
step(2);
log('шапка: ' + row('.header') + ' · align-items ' + css('.header', 'align-items'));
log('шапка: padding ' + pad('.header') + ' · фон ' + col('.header', 'background-color'));
step(3);
log('меню: ' + row('.nav'));
log('пункт меню: ' + col('.nav__link', 'color') + ' · подчёркивание ' + css('.nav__link', 'text-decoration'));
step(4);
log('телефон: margin-left ' + css('.header__phone', 'margin-left') + ' · меню ' + (css('.nav', 'margin-left') === 'auto' ? 'тоже уехало' : 'на месте'));
step(5);
log('услуги: ' + row('.services') + ' · padding ' + pad('.services'));
log('услуга: доля ' + css('.service', 'flex-grow') + ' · начальная ширина ' + n(css('.service', 'flex-basis')));
log('услуга: padding ' + pad('.service') + ' · фон ' + col('.service', 'background-color') + ' · скругление ' + css('.service', 'border-radius'));
step(6);
log('карточка: ' + css('.service', 'display') + ' ' + css('.service', 'flex-direction') + ' · дети ' + (/^(—|stretch|normal)$/.test(css('.service', 'align-items')) ? 'во всю ширину' : 'не растянуты'));
log('кнопка: margin-top ' + css('.service__button', 'margin-top'));
step(7);
log('кнопка: padding ' + pad('.service__button') + ' · фон ' + col('.service__button', 'background-color') + ' · скругление ' + css('.service__button', 'border-radius'));
log('текст кнопки: ' + col('.service__button', 'color') + ' · ' + css('.service__button', 'text-align') + ' · подчёркивание ' + css('.service__button', 'text-decoration'));
