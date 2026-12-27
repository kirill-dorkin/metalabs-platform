// Главная, потом pages/contacts.html; пути проверяются от той страницы, где стоит ссылка
const broken = [];
const scan = () => $$('a[href], img[src]').forEach((el) => { const p = el.getAttribute('href') || el.getAttribute('src'); if (!/^(https?|tel|mailto):/.test(p) && !exists(p)) broken.push(p); });
const found = (p) => p + ' · ' + (exists(p) ? 'файл найден' : 'файла нет');
step(1);
log('ссылок в nav: ' + count('nav a'));
step(2);
log('картинка: ' + found(attr('main img', 'src')));
log('навыков: ' + count('main li'));
step(3);
log('подвал: ' + text('footer'));
const top = tree('body').filter((l) => /(^|· )(body|header|h1|nav|main|section|footer)$/.test(l)); // остальные теги внутри разделов — на выбор
scan();
step(4);
open('pages/contacts.html');
log('contacts — «Обо мне»: ' + found($$('nav a').find((a) => a.textContent.trim() === 'Обо мне').getAttribute('href')));
log('contacts — картинка: ' + found(attr('main img', 'src')));
log('contacts — почта: ' + attr('a[href^="mailto:"]', 'href'));
scan();
step(5);
log('битых ссылок и картинок: ' + broken.length);
step(6);
top.forEach((line) => log(line));
