// MVP сайта: проверки по всем трём страницам
const pages = ['index.html', 'services.html', 'contacts.html'];
let menus = 0, skeleton = 0, oneH1 = 0, broken = 0;
for (const p of pages) {
  open(p);
  if (count('header nav a') === 3) menus++;
  if (['header', 'main', 'footer'].every((t) => $$(t).filter((el) => !(t === 'main' ? el.parentElement : el).closest('main')).length === 1)) skeleton++; // обёртка вокруг — не ошибка
  if (count('main h1') === 1 && count('h1') === 1) oneH1++;
  broken += $$('a[href], img[src]').filter((el) => { const x = el.getAttribute('href') || el.getAttribute('src'); return !/^(https?|tel|mailto):|^#/.test(x) && !exists(x); }).length;
}
step(1);
log('страниц с меню из 3 ссылок: ' + menus + ' из 3');
log('битых ссылок и картинок: ' + broken);
step(2);
log('страниц с header, main, footer: ' + skeleton + ' из 3');
log('страниц с одним h1: ' + oneH1 + ' из 3');
step(3);
open('index.html');
log('кнопка ведёт на: ' + String(attr('main .button', 'href')).replace('./', ''));
step(4);
open('services.html');
log('услуг: ' + count('.services .service'));
log('сетка: ' + [375, 768, 1200].map((w) => css('.services', 'grid-template-columns', w)).join(' · '));
step(5);
open('contacts.html');
const fields = $$('form input, form select, form textarea');
// лишнее поле (например, комментарий) не ошибка: считаем поля без подписи, а не ровно три
log('полей без подписи или без name: ' + fields.filter((f) => !f.id || !$('label[for="' + f.id + '"]') || !f.getAttribute('name')).length);
log('в форме два поля ввода и список: ' + (count('form input') >= 2 && count('form select') >= 1 ? 'да' : 'нет'));
log('обязательных полей не меньше двух: ' + (count('form [required]') >= 2 ? 'да' : 'нет'));
step(6);
open('index.html'); // класс button по ТЗ нужен на главной
log('кнопка при наведении: ' + hover('.button', 'background-color'));
