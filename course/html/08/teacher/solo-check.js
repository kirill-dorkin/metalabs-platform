// display и коробки — по шагам ТЗ
log('тег: ' + css('.tags__item', 'display') + ' · padding ' + css('.tags__item', 'padding'));
log('маркеры: ' + css('.tags', 'list-style-type'));
log('черновик: ' + css('.post__draft', 'display'));
log('ответ: ' + css('.post__answer', 'visibility') + ' · место ' + (css('.post__answer', 'display') === 'none' ? 'нет' : 'есть'));
log('кнопки: ' + css('.post__button', 'display') + ' · ' + css('.post__button', 'width') + ' · ' + css('.post__button', 'text-align') + ' · сверху ' + css('.post__button', 'margin-top'));
