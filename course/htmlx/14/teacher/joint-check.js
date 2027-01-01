// Якоря меню: у каждой ссылки решётка и раздел с таким id
step(1);
log('в шапке: ' + text('header h1'));
log('ссылок в меню: ' + count('nav a'));
log('меню: ' + $$('nav a').map((a) => a.getAttribute('href')).join(' '));
step(2);
log('разделы: ' + ['about', 'rooms'].map((id) => ($('main > section#' + id) ? id : '—')).join(' '));
log('домиков: ' + count('#rooms li'));
step(3);
log('отзывов: ' + count('#reviews article'));
log('гости: ' + $$('#reviews article h3').map((h) => h.textContent.trim()).join(', '));
step(4);
log('вопросов: ' + count('#faq dt') + ' · ответов: ' + count('#faq dd'));
step(5);
log('сбоку: ' + text('aside h2'));
step(6);
const missing = $$('nav a').filter((a) => !/^#./.test(a.getAttribute('href') || '') || !$(a.getAttribute('href'))).length;
log('ссылок без раздела: ' + missing);
whole('структура страницы', tree('body').filter((l) => !/(ul|li|a|p|h2|h3|article|dl|dt|dd)$/.test(l)).join(' '));
