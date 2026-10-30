// Что видно на вкладке, на странице и в F12 → Elements — по шагам ТЗ
log('doctype: ' + (doc.doctype ? doc.doctype.name : '—'));
log('язык страницы: ' + attr('html', 'lang'));
log('кодировка: ' + attr('meta[charset]', 'charset'));
log('вкладка: ' + text('head > title'));
log('viewport: ' + attr('meta[name="viewport"]', 'content'));
log('заголовок: ' + text('body > h1'));
log('подсказка у цены: ' + attr('p strong', 'title'));
tree('html').forEach((line) => log(line));
