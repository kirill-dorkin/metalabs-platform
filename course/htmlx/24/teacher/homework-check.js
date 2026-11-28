// Язык, иконка, спецсимволы, ошибки валидатора, лишний отступ
step(1);
log('язык страницы: ' + attr('html', 'lang'));
step(2);
const icon = attr('link[rel="icon"]', 'href');
log('иконка вкладки: ' + icon + ' · файл ' + (exists(icon) ? 'есть' : 'не найден'));
step(3);
const faq = $$('dd').map((d) => d.textContent).join(' ');
log('неразрывных пробелов в ответах: ' + (faq.match(/ /g) || []).length);
step(4);
const ids = $$('[id]').map((e) => e.id);
log('одинаковых id: ' + (ids.length - new Set(ids).size) + ' · подписей без своего поля: ' + $$('label[for]').filter((l) => !$('#' + l.getAttribute('for'))).length);
log('раздел #faq: ' + text('#faq h2'));
step(5);
log('отступ над «Вопросами»: ' + css('#faq h2', 'margin-top'));
