// Шапка на flex: в ряд, по краям, кнопка последней (order), меню у нижнего края (align-self), логотип без сжатия, перенос
step(1);
log('шапка: ' + css('header', 'display'));
step(2);
log('по краям: ' + css('header', 'justify-content') + ' · по высоте: ' + css('header', 'align-items'));
step(3);
log('кнопка: ' + (Number(css('.book', 'order')) > 0 ? 'последняя' : 'order ' + css('.book', 'order')));
step(4);
log('меню: ' + css('nav', 'align-self'));
step(5);
log('логотип: ' + css('.logo', 'flex-basis') + ' · сжатие: ' + css('.logo', 'flex-shrink'));
step(6);
log('перенос: ' + css('header', 'flex-wrap'));
