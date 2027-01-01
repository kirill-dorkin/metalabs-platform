// Что видно на вкладке, на странице и в F12 → Elements, по шагам ТЗ
step(1);
log('doctype: ' + (doc.doctype ? doc.doctype.name.toLowerCase() : 'нет'));
log('язык страницы: ' + attr('html', 'lang'));
step(2);
log('кодировка: ' + attr('head > meta[charset]', 'charset').toUpperCase());
log('ширина как у экрана: ' + count('head > meta[name="viewport"][content*="width=device-width"]'));
step(3);
log('вкладка: ' + text('head > title'));
step(4);
log('заголовок: ' + text('body > h1'));
log('переносов в адресе: ' + count('body > p > br'));
step(5);
log('важное под линией: ' + text('hr + p > strong'));
log('подсказка у телефона: ' + attr('hr + p > strong', 'title'));
const lines = tree('html'), from = lines.indexOf('· head') + 1, to = lines.indexOf('· body');
[...lines.slice(0, from), ...lines.slice(from, to).sort(), ...lines.slice(to)].forEach((line) => log(line)); // порядок внутри head не важен
