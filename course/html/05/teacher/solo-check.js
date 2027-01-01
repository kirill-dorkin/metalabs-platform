// Итоговые стили по шагам ТЗ
log('стили подключены: ' + attr('link[rel="stylesheet"]', 'href'));
log('шрифт: ' + css('body', 'font-family'));
log('фон: ' + css('body', 'background-color'));
log('h1: ' + css('h1', 'font-size') + ' · ' + css('h1', 'color') + ' · ' + css('h1', 'text-align'));
log('абзац: ' + css('p', 'font-size') + ' · ' + css('p', 'line-height'));
log('жанр: ' + css('span', 'color') + ' на ' + css('span', 'background-color') + ' · ' + css('span', 'font-size'));
