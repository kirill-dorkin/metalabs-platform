// Итоговые стили — по шагам ТЗ
log('box-sizing: ' + css('.notice', 'box-sizing'));
log('объявление: padding ' + css('.notice', 'padding') + ' · снизу ' + css('.notice', 'margin-bottom'));
log('полоска слева: ' + ['width', 'style', 'color'].map((x) => css('.notice', 'border-left-' + x)).join(' '));
log('заголовок: снизу ' + css('.notice__title', 'margin-bottom') + ' · сверху ' + css('.notice__title', 'margin-top'));
log('текст: margin ' + css('.notice__text', 'margin'));
log('предупреждение: ' + css('.notice--warning', 'background-color') + ' · полоска ' + css('.notice--warning', 'border-left-color'));
