// Шрифты в rem, карточка окна в процентах, правила до 700px: одна колонка, галерея, шапка, кнопка; три ширины
step(1);
log('логотип: ' + css('header h1', 'font-size') + ' · подводки: ' + css('#about > p', 'font-size'));
step(2);
log('карточка окна: ' + css('.modal-card', 'width') + ' · не шире: ' + css('.modal-card', 'max-width'));
step(3);
log('страница на 375: ' + css('body', 'grid-template-columns', 375) + ' · ' + css('body', 'grid-template-areas', 375) + ' · на 1280: ' + css('body', 'grid-template-columns', 1280));
step(4);
log('галерея на 375: ' + css('.gallery', 'grid-template-columns', 375) + ' · на 1280: ' + css('.gallery', 'grid-template-columns', 1280));
step(5);
log('шапка на 375: ' + css('header', 'position', 375) + ' · на 1280: ' + css('header', 'position', 1280));
step(6);
log('кнопка на 375: ' + css('.book', 'flex-basis', 375) + ' · на 768: ' + css('.book', 'flex-basis', 768) + ' · на 1280: ' + css('.book', 'flex-basis', 1280));
