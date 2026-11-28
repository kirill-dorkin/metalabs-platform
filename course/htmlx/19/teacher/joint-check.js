// Сетка страницы по областям, удобства по центру ячеек и по ширине экрана, галерея с object-fit
step(1);
log('страница: ' + css('body', 'display') + ' · области: ' + css('body', 'grid-template-areas'));
step(2);
log('шапка: ' + css('header', 'grid-area') + ' · разделы: ' + css('main', 'grid-area') + ' · колонка: ' + css('aside', 'grid-area') + ' · подвал: ' + css('footer', 'grid-area'));
step(3);
log('удобства: ' + css('.perks', 'display') + ' · в ячейке: ' + css('.perks', 'place-items'));
step(4);
log('колонки удобств: ' + css('.perks', 'grid-template-columns'));
step(5);
log('галерея: ' + css('.gallery', 'display') + ' · колонки: ' + css('.gallery', 'grid-template-columns') + ' · фото: ' + count('.gallery img'));
step(6);
log('фото: ' + css('.gallery img', 'object-fit'));
