// Итоговые стили — по шагам ТЗ (шаг 7 — в index.html, проверка в конце файла ТЗ)
log('стили подключены: ' + attr('link[rel="stylesheet"]', 'href'));
log('h3: ' + css('h3', 'color'));
log('стилей в атрибуте style: ' + count('[style]'));
log('шрифт: ' + css('body', 'font-family'));
log('цвет текста: ' + css('body', 'color'));
log('фон: ' + css('body', 'background-color'));
log('h1: ' + css('h1', 'font-size') + ' · ' + css('h1', 'color') + ' · ' + css('h1', 'text-align'));
log('h2: ' + css('h2', 'font-size') + ' · ' + css('h2', 'color'));
log('пункт: ' + css('li', 'font-size') + ' · ' + css('li', 'line-height'));
log('важное: ' + css('strong', 'color'));
