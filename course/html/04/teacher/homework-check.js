// Главная, потом pages/contacts.html; пути проверяются от той страницы, где стоит ссылка
const broken = [];
const scan = () => $$('a[href], img[src]').forEach((el) => { const p = el.getAttribute('href') || el.getAttribute('src'); if (!/^(https?|tel|mailto):/.test(p) && !exists(p)) broken.push(p); });
const found = (p) => p + ' · ' + (exists(p) ? 'файл найден' : 'файла нет');
log('ссылок в nav: ' + count('nav a'));
log('картинка: ' + found(attr('main img', 'src')));
log('навыков: ' + count('main li'));
log('подвал: ' + text('footer'));
const top = tree('body').filter((l) => !/(ul|li|a|p|h2|img)$/.test(l));
scan();
open('pages/contacts.html');
log('contacts — «Обо мне»: ' + found($$('nav a').find((a) => a.textContent.trim() === 'Обо мне').getAttribute('href')));
log('contacts — картинка: ' + found(attr('main img', 'src')));
log('contacts — почта: ' + attr('a[href^="mailto:"]', 'href'));
scan();
log('битых ссылок и картинок: ' + broken.length);
top.forEach((line) => log(line));
