step(1);
log('страница: ' + css('body', 'display') + ' · области: ' + css('body', 'grid-template-areas'));
step(2);
log('шапка: ' + css('header', 'grid-area') + ' · разделы: ' + css('main', 'grid-area') + ' · колонка: ' + css('aside', 'grid-area'));
step(3);
log('карточки: ' + css('.cards', 'display') + ' · колонки: ' + css('.cards', 'grid-template-columns'));
step(4);
log('галерея: ' + css('.gallery', 'grid-template-columns') + ' · фото: ' + css('.gallery img', 'object-fit'));
