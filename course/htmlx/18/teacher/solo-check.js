step(1);
log('шапка: ' + css('header', 'display') + ' · ' + css('header', 'justify-content') + ' · ' + css('header', 'align-items'));
step(2);
log('кнопка: ' + (Number(css('.call', 'order')) > 0 ? 'последняя' : 'order ' + css('.call', 'order')));
step(3);
log('логотип: ' + css('.logo', 'flex-basis') + ' · сжатие: ' + css('.logo', 'flex-shrink'));
step(4);
log('меню: ' + css('nav', 'align-self') + ' · кнопка: ' + css('.call', 'align-self'));
