// Классы в HTML и итоговые стили — по шагам ТЗ
const role = '.member:not(.member--lead) .member__role';
log('участников: ' + count('.team .member'));
log('старший: ' + text('.member--lead .member__name'));
log('фон карточки: ' + css('.member:not(.member--lead)', 'background-color'));
log('имя: ' + css('.member:not(.member--lead) .member__name', 'font-size') + ' · ' + css('.member:not(.member--lead) .member__name', 'color'));
log('должность: ' + css(role, 'font-style'));
log('фон старшего: ' + css('.member--lead', 'background-color'));
log('имя старшего: ' + css('.member--lead .member__name', 'color'));
log('шрифт заголовков: ' + (css('.team__title', 'font-family') === css('.member__name', 'font-family') ? css('.team__title', 'font-family') : 'разный'));
log('итог: ' + css(role, 'color') + (all(role, 'color').includes('#c8364a') ? '' : ' · правило .team p удалено'));
