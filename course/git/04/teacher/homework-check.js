// Сайт команды: проверки по всем трём страницам. Договор (шаг 1), README и публикацию (шаг 6) смотрит преподаватель
const pages = ['index.html', 'services.html', 'contacts.html'];
const file = (href) => String(href || '').replace(/^\.\//, '');
// сколько карточек в ряду: repeat(2, 1fr) и 1fr 1fr это одно и то же; без display: grid колонок нет
const cols = (w) => {
  if (css('.services', 'display', w) !== 'grid') return 1;
  const v = css('.services', 'grid-template-columns', w), r = v.match(/^repeat\((\d+),/);
  return v === '—' ? 1 : r ? Number(r[1]) : v.replace(/\([^)]*\)/g, '').trim().split(/\s+/).length;
};
let menus = 0, skeleton = 0, oneH1 = 0, broken = 0;
for (const p of pages) {
  open(p);
  const links = $$('header nav a').map((a) => file(a.getAttribute('href')));
  if (pages.every((x) => links.includes(x))) menus++;
  if (['header', 'main', 'footer'].every((t) => $$(t).filter((el) => !(t === 'main' ? el.parentElement : el).closest('main')).length === 1)) skeleton++; // обёртка вокруг — не ошибка
  if (count('main h1') === 1 && count('h1') === 1) oneH1++;
  broken += $$('a[href], img[src]').filter((el) => { const x = el.getAttribute('href') || el.getAttribute('src'); return !/^(https?|tel|mailto):|^#/.test(x) && !exists(x); }).length;
}
step(1);
log('страниц с меню на все три страницы: ' + menus + ' из 3');
log('битых ссылок и картинок: ' + broken);
log('страниц с header, main, footer: ' + skeleton + ' из 3');
log('страниц с одним h1: ' + oneH1 + ' из 3');
step(2);
open('index.html');
log('заголовок главной: ' + text('main h1'));
log('кнопка ведёт на: ' + file(attr('main .button', 'href')));
step(3);
open('services.html');
log('услуг: ' + count('.services .service'));
log('карточек в ряду на 375, 599, 600, 999, 1000: ' + [375, 599, 600, 999, 1000].map(cols).join(' · '));
step(4);
open('contacts.html');
const fields = $$('form input, form select, form textarea');
const named = (f) => f.getAttribute('name') && (f.closest('label') || (f.id && $('label[for="' + f.id + '"]')));
// лишнее поле (например, комментарий) не ошибка: считаем поля без подписи, а не ровно три
log('полей без подписи или без name: ' + fields.filter((f) => !named(f)).length);
log('в форме два поля ввода и список: ' + (count('form input') >= 2 && count('form select') >= 1 ? 'да' : 'нет'));
log('обязательных полей не меньше двух: ' + (count('form input[required]') >= 2 ? 'да' : 'нет'));
log('для телефона открываются цифры: ' + (count('form input[type="tel"], form input[inputmode="tel"], form input[inputmode="numeric"]') ? 'да' : 'нет'));
step(5);
open('index.html'); // класс button по ТЗ нужен на главной
log('кнопка: ' + css('.button', 'background-color').toLowerCase());
log('текст кнопки белый: ' + (/^(#fff|#ffffff|white)$/i.test(css('.button', 'color')) ? 'да' : 'нет'));
log('кнопка при наведении: ' + hover('.button', 'background-color').toLowerCase());
log('цвет меняется плавно: ' + (['transition', 'transition-duration'].some((p) => !/^(—|none|0s)/.test(css('.button', p))) ? 'да' : 'нет'));
