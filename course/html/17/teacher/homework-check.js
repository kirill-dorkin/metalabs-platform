// MVP сайта: проверки по всем трём страницам
const pages = ['index.html', 'services.html', 'contacts.html'];
let menus = 0, skeleton = 0, oneH1 = 0, broken = 0;
for (const p of pages) {
  open(p);
  if (count('header nav a') === 3) menus++;
  if (count('body > header') === 1 && count('body > main') === 1 && count('body > footer') === 1) skeleton++;
  if (count('main h1') === 1 && count('h1') === 1) oneH1++;
  broken += $$('a[href], img[src]').filter((el) => { const x = el.getAttribute('href') || el.getAttribute('src'); return !/^(https?|tel|mailto):|^#/.test(x) && !exists(x); }).length;
}
log('страниц с меню из 3 ссылок: ' + menus + ' из 3');
log('битых ссылок и картинок: ' + broken);
log('страниц с header, main, footer: ' + skeleton + ' из 3');
log('страниц с одним h1: ' + oneH1 + ' из 3');
open('index.html');
log('кнопка ведёт на: ' + attr('main .button', 'href'));
open('services.html');
log('услуг: ' + count('.services .service'));
log('сетка: ' + [375, 768, 1200].map((w) => css('.services', 'grid-template-columns', w)).join(' · '));
open('contacts.html');
const fields = $$('form input, form select, form textarea');
log('полей с подписями: ' + fields.filter((f) => f.id && $('label[for="' + f.id + '"]') && f.getAttribute('name')).length + ' из ' + fields.length);
log('обязательных: ' + count('form [required]'));
log('кнопка при наведении: ' + hover('.button', 'background-color'));
