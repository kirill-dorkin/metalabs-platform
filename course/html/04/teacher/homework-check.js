// Главная, потом pages/contacts.html; пути проверяются от той страницы, где стоит ссылка
// файл на месте, и это нужный файл; как записан путь (./img/…, ../pages/…), не важно
const leads = (p, file) => (exists(p) && p.split('/').pop() === file ? file + ' · файл найден' : p + ' · не тот путь');
const menu = (name) => $$('header nav a').find((a) => a.textContent.trim() === name)?.getAttribute('href') ?? 'ссылки нет';
step(1);
log('имя в шапке: ' + text('header h1'));
log('ссылок в меню: ' + count('header nav a'));
log('«Обо мне»: ' + leads(menu('Обо мне'), 'index.html'));
log('«Контакты»: ' + leads(menu('Контакты'), 'contacts.html'));
step(2);
log('фото: ' + leads(attr('main img', 'src'), 'photo.svg'));
step(3);
log('разделы: ' + $$('main section h2').map((el) => el.textContent.trim()).join(' · '));
log('навыки: ' + $$('main section ul li').map((el) => el.textContent.trim()).join(' · '));
step(4);
log('подвал: ' + text('footer p'));
log('части страницы: ' + $$('body > header, body > main, body > footer').map((el) => el.tagName.toLowerCase()).join(' · '));
open('pages/contacts.html');
step(5);
log('контакты, «Обо мне»: ' + leads(menu('Обо мне'), 'index.html'));
log('контакты, «Контакты»: ' + leads(menu('Контакты'), 'contacts.html'));
step(6);
log('контакты, заголовок: ' + text('main h2'));
log('контакты, фото: ' + leads(attr('main img', 'src'), 'photo.svg') + ' · ' + attr('main img', 'width') + ' · ' + attr('main img', 'alt'));
log('контакты, почта: ' + attr('main p a', 'href'));
