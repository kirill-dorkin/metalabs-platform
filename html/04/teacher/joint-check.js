// Главная, потом menu.html; битые ссылки и картинки — на обеих страницах
const broken = [];
const scan = () => $$('a[href], img[src]').forEach((el) => { const p = el.getAttribute('href') || el.getAttribute('src'); if (!/^(https?|tel|mailto):/.test(p) && !exists(p)) broken.push(p); });
log('в шапке: ' + text('header h1'));
log('ссылок в nav: ' + count('nav a'));
log('разделов в main: ' + count('main > section'));
log('картинка: ' + attr('main img', 'src') + ' · ' + (exists(attr('main img', 'src')) ? 'файл найден' : 'файла нет'));
log('подвал: ' + text('footer'));
const top = tree('body').filter((l) => !/(ul|li|a|p|h2|img)$/.test(l));
scan();
open('menu.html');
log('menu.html — заголовок раздела: ' + text('main h2'));
log('menu.html — пунктов меню: ' + count('main li'));
scan();
log('битых ссылок и картинок: ' + broken.length);
top.forEach((line) => log(line));
