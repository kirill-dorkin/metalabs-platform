// Язык, иконка вкладки, спецсимволы, ошибки валидатора, лишний отступ
step(1);
log('язык страницы: ' + attr('html', 'lang'));
step(2);
const icon = attr('link[rel="icon"]', 'href');
log('иконка вкладки: ' + icon + ' · файл ' + (exists(icon) ? 'есть' : 'не найден'));
step(3);
log('неразрывных пробелов в «Вопросах»: ' + (($('#faq') || { textContent: '' }).textContent.match(/\u00a0/g) || []).length);
step(4);
const ids = $$('[id]').map((e) => e.id);
log('картинок без alt: ' + $$('img').filter((i) => !i.hasAttribute('alt')).length + ' · одинаковых id: ' + (ids.length - new Set(ids).size) + ' · ссылок прямо в ul: ' + count('ul > a'));
log('раздел #reviews: ' + text('#reviews h2'));
step(5);
log('отступ сверху у «Вопросов»: ' + css('#faq', 'padding-top'));
