// display и коробки — по шагам ТЗ
const shown = $$('.nav__link').filter((el) => css(el, 'display') !== 'none').length;
log('логотип: ' + css('.header__logo', 'display') + ' · ' + css('.header__logo', 'font-size'));
log('пункт: ' + css('.nav__link', 'display') + ' · padding ' + css('.nav__link', 'padding'));
log('видно пунктов: ' + shown + ' из ' + count('.nav__link'));
log('бейдж: ' + css('.badge', 'display') + ' · ' + css('.badge', 'font-size'));
log('размер: ' + css('.sizes__item', 'display') + ' · ' + css('.sizes__item', 'width') + ' × ' + css('.sizes__item', 'height'));
log('кнопка: ' + css('.button', 'display') + ' · ' + css('.button', 'width'));
log('подвал: ' + css('.footer', 'display'));
