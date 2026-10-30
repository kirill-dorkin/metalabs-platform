// Что видно на вкладке, на странице и в F12 → Elements — по шагам ТЗ
log('doctype: ' + (doc.doctype ? doc.doctype.name : '—'));
log('язык страницы: ' + attr('html', 'lang'));
log('кодировка: ' + attr('head > meta[charset]', 'charset'));
log('вкладка: ' + text('head > title'));
log('служебных meta: ' + count('head > meta'));
log('заголовок: ' + text('body > h1'));
log('переносов строки: ' + count('br'));
log('подсказка у цены: ' + attr('strong[title]', 'title'));
log('курсивом: ' + text('em'));
log('абзацев: ' + count('body > p'));
tree('html').forEach((line) => log(line));
