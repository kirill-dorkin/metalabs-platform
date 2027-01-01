// Главная, потом desserts.html; битые ссылки и картинки — на обеих страницах
const broken = [];
const scan = () => $$('a[href], img[src]').forEach((el) => { const p = el.getAttribute('href') || el.getAttribute('src'); if (!/^(https?|tel|mailto):/.test(p) && !exists(p)) broken.push(p); });
step(1);
log('в шапке: ' + text('header h1'));
log('ссылок в nav: ' + count('nav a'));
step(2);
log('разделов в main: ' + count('main > section'));
log('картинка: ' + attr('main img', 'src') + ' · ' + (exists(attr('main img', 'src')) ? 'файл найден' : 'файла нет'));
step(3);
log('подвал: ' + text('footer'));
const top = tree('body').filter((l) => /(^|· )(body|header|h1|nav|main|section|footer)$/.test(l)); // остальные теги внутри разделов — на выбор
scan();
step(4);
open('desserts.html');
log('desserts.html, заголовок раздела: ' + text('main > section h2'));
log('desserts.html, десертов в списке: ' + count('main > section li'));
scan();
step(5);
log('битых ссылок и картинок: ' + broken.length);
step(6);
whole('структура главной', top.join(' '));
