// Что видно в F12 → Elements после замены div на семантические теги
log('шапка: ' + text('header h1'));
log('ссылок в nav: ' + count('header nav a'));
log('разделов в main: ' + count('main > section'));
log('картинка: ' + attr('img', 'src') + ' · ' + (exists(attr('img', 'src')) ? 'файл найден' : 'файла нет'));
log('подвал: ' + text('footer'));
log('div на странице: ' + count('div'));
