// Итоговые стили (как в F12 → Computed) — по шагам ТЗ
log('стили подключены: ' + attr('link[rel="stylesheet"]', 'href'));
log('шрифт страницы: ' + css('body', 'font-family'));
log('цвет текста: ' + css('body', 'color'));
log('фон: ' + css('body', 'background-color'));
log('h1: ' + css('h1', 'font-size') + ' · ' + css('h1', 'text-align'));
log('h2: ' + css('h2', 'font-size'));
log('абзац: ' + css('p', 'font-size') + ' · ' + css('p', 'line-height'));
log('цена: ' + css('span', 'font-weight') + ' · ' + css('span', 'color'));
log('подвал: ' + css('footer', 'font-size') + ' · ' + css('footer', 'text-align'));
log('цвет h1 по порядку: ' + all('h1', 'color').filter((c, i, a) => c !== a[i - 1]).join(' → '));
log('победил: ' + css('h1', 'color'));
