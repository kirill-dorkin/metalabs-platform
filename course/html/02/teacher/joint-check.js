// Что видно на вкладке, на странице и в F12 → Elements — по шагам ТЗ
step(1);
log('doctype: ' + (doc.doctype ? doc.doctype.name.toLowerCase() : '—'));
step(2);
log('язык страницы: ' + attr('html', 'lang'));
step(3);
log('кодировка: ' + attr('meta[charset]', 'charset').toUpperCase());
step(4);
log('вкладка: ' + text('head > title'));
step(5);
log('viewport: ' + attr('meta[name="viewport"]', 'content').replace(/\s*,\s*/g, ', ').replace(/=1$/, '=1.0'));
step(6);
log('заголовок: ' + text('body > h1'));
log('язык абзаца: ' + attr('body > p[title]', 'lang'));
log('подсказка у абзаца: ' + attr('body > p[title]', 'title'));
step(7);
const lines = tree('html'), from = lines.indexOf('· head') + 1, to = lines.indexOf('· body');
[...lines.slice(0, from), ...lines.slice(from, to).sort(), ...lines.slice(to)].forEach((line) => log(line)); // порядок внутри head не важен
