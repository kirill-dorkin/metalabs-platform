// Что видно на вкладке, на странице и в F12 → Elements — по шагам ТЗ
step(1);
log('doctype: ' + (doc.doctype ? doc.doctype.name.toLowerCase() : '—'));
log('язык страницы: ' + attr('html', 'lang'));
step(2);
log('кодировка: ' + attr('head > meta[charset]', 'charset').toUpperCase());
log('вкладка: ' + text('head > title'));
log('служебных meta: ' + count('head > meta'));
step(3);
log('заголовок: ' + text('body > h1'));
log('переносов строки: ' + count('br'));
step(4);
log('подсказка у цены: ' + attr('strong[title]', 'title'));
step(5);
log('курсивом: ' + text('em'));
log('абзацев: ' + count('body > p'));
step(6);
const lines = tree('html'), from = lines.indexOf('· head') + 1, to = lines.indexOf('· body');
[...lines.slice(0, from), ...lines.slice(from, to).sort(), ...lines.slice(to)].forEach((line) => log(line)); // порядок внутри head не важен
