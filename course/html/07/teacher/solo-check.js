// Итоговые стили по шагам ТЗ
log('box-sizing: ' + css('.notice', 'box-sizing'));
log('объявление: padding ' + css('.notice', 'padding') + ' · скругление ' + css('.notice', 'border-radius'));
log('ширина: не больше ' + css('.notice', 'max-width') + ' · по бокам ' + css('.notice', 'margin-left') + ' ' + css('.notice', 'margin-right') + ' · снизу ' + css('.notice', 'margin-bottom'));
log('полоска слева: ' + ['width', 'style', 'color'].map((x) => css('.notice', 'border-left-' + x)).join(' '));
log('заголовок: снизу ' + css('.notice__title', 'margin-bottom') + ' · сверху ' + css('.notice__title', 'margin-top'));
log('текст: margin ' + css('.notice__text', 'margin'));
log('предупреждение: ' + css('.notice--warning', 'background-color') + ' · полоска ' + css('.notice--warning', 'border-left-color'));
