// display и коробки — по шагам ТЗ (в строку встают inline и inline-block)
const shown = $$('.card').filter((el) => css(el, 'display') !== 'none').length;
log('пункт меню: ' + css('.menu__link', 'display') + ' · padding ' + css('.menu__link', 'padding'));
log('фильтр: ' + css('.filters__item', 'display') + ' · ' + (/^inline/.test(css('.filters__item', 'display')) ? 'в строку' : 'столбиком'));
log('маркеры списка: ' + css('.filters', 'list-style-type'));
log('бейдж: ' + css('.badge', 'display') + ' · ' + css('.badge', 'font-size'));
log('картинка: ' + css('.card__image', 'display') + ' · ' + css('.card__image', 'width'));
log('видно карточек: ' + shown + ' из ' + count('.card'));
log('промо: ' + css('.promo', 'display'));
