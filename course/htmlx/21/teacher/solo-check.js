step(1);
log('логотип: ' + css('header h1', 'font-size') + ' · подводки: ' + css('#about > p', 'font-size'));
step(2);
log('карточка окна: ' + css('.modal-card', 'width') + ' · не шире: ' + css('.modal-card', 'max-width'));
step(3);
log('страница на 375: ' + css('body', 'grid-template-columns', 375) + ' · ' + css('body', 'grid-template-areas', 375) + ' · на 1280: ' + css('body', 'grid-template-columns', 1280));
log('полоса «Набор открыт» на 375: отступ слева ' + css('aside', 'margin-left', 375).replace(/^0$/, '0px') + ', углы ' + css('aside', 'border-radius', 375).replace(/^0$/, '0px') + ' · перенос в шапке: ' + css('header', 'flex-wrap', 375));
step(4);
log('галерея на 375: ' + css('.gallery', 'grid-template-columns', 375) + ' · на 768: ' + css('.gallery', 'grid-template-columns', 768));
