// Ревью страницы контактов: ссылки, заголовки, семантика, форма, стили
open('contacts.html');
const broken = $$('a[href], img[src]').filter((el) => { const p = el.getAttribute('href') || el.getAttribute('src'); return !/^(https?|tel|mailto):/.test(p) && !exists(p); }).length;
const fields = $$('input, select, textarea');
const linked = fields.filter((f) => f.id && $('label[for="' + f.id + '"]')).length;
step(1);
log('битых ссылок и картинок: ' + broken);
log('alt карты: ' + attr('main img', 'alt'));
step(2);
$$('h1, h2, h3, h4, h5, h6').forEach((hd) => log('· '.repeat(Number(hd.tagName[1]) - 1) + hd.tagName.toLowerCase() + ' ' + hd.textContent.trim()));
step(3);
log('подвал: ' + ($('body > footer') ? 'footer' : '—'));
step(4);
log('полей с подписями: ' + linked + ' из ' + fields.length);
log('полей без name: ' + fields.filter((f) => !f.getAttribute('name')).length);
step(5);
log('стилей в атрибуте style: ' + count('[style]'));
log('подсказка: ' + css('.note', 'color'));
