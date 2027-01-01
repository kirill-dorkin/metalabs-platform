// Что видно на вкладке, на странице и в F12 → Elements — по шагам ТЗ
step(1);
log('doctype: ' + (doc.doctype ? doc.doctype.name.toLowerCase() : '—'));
step(2);
log('язык страницы: ' + attr('html', 'lang'));
step(3);
log('кодировка: ' + attr('head > meta[charset]', 'charset').toUpperCase());
step(4);
log('вкладка: ' + text('head > title'));
step(5);
log('заголовок: ' + text('body > h1'));
log('абзацев: ' + count('body > p'));
step(6);
log('ширина как у экрана: ' + count('head > meta[name="viewport"]'));
whole('дерево страницы', tree('body').join(' ')); // что внутри head, проверили шаги выше; лишний meta не ошибка
