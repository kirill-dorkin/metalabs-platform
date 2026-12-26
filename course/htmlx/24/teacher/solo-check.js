// Язык, иконка, цены без разрыва, ошибки валидатора
step(1);
log('язык страницы: ' + attr('html', 'lang'));
step(2);
const icon = attr('link[rel="icon"]', 'href');
log('иконка вкладки: ' + icon + ' · файл ' + (exists(icon) ? 'есть' : 'не найден'));
step(3);
log('неразрывных пробелов в ценах: ' + (($('#prices') || { textContent: '' }).textContent.match(/\u00a0/g) || []).length);
step(4);
const ids = $$('[id]').map((e) => e.id);
log('одинаковых id: ' + (ids.length - new Set(ids).size) + ' · картинок без alt: ' + $$('img').filter((i) => !i.hasAttribute('alt')).length);
log('раздел #teacher: ' + text('#teacher h2'));
