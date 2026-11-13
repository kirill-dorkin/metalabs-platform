// Что видно в F12 → Elements после замены div на семантические теги
step(1);
log('шапка: ' + text('header h1'));
step(2);
log('ссылок в nav: ' + count('header nav a'));
step(3);
log('разделов в main: ' + count('main > section'));
step(4);
log('картинка: ' + attr('img', 'src') + ' · ' + (exists(attr('img', 'src')) ? 'файл найден' : 'файла нет'));
step(5);
log('подвал: ' + text('footer'));
log('div на странице: ' + count('div'));
