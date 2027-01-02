const way = (sel) => css(sel, 'display') + (/^(—|row)$/.test(css(sel, 'flex-direction')) ? '' : ' ' + css(sel, 'flex-direction')); // столбик и обратный порядок видны в строке (02.01)
step(1);
log('шапка: ' + way('header') + ' · ' + css('header', 'justify-content') + ' · ' + css('header', 'align-items'));
step(2);
log('кнопка: ' + (Number(css('.call', 'order')) > 0 ? 'последняя' : 'order ' + css('.call', 'order')));
step(3);
log('логотип: ' + css('.logo', 'flex-basis') + ' · сжатие: ' + css('.logo', 'flex-shrink'));
step(4);
log('меню: ' + css('nav', 'align-self') + ' · кнопка: ' + css('.call', 'align-self'));
