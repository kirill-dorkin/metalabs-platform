// Переменные цветов, цвета из переменных, море темнее одной строкой, подводки знаком >, цена без !important
const has = (v) => v + (css(':root', v) !== '—' ? ' есть' : ' нет');
step(1);
log('переменные: ' + ['--sea', '--sky', '--sand'].map(has).join(' · '));
step(2);
log('колонка: ' + css('aside', 'background-color') + ' · страница: ' + css('body', 'background-color'));
step(3);
log('заголовки: ' + css('#about h2', 'color') + ' · вопросы: ' + css('dt', 'color'));
step(4);
log('цвет моря: ' + css(':root', '--sea'));
step(5);
log('подводка раздела: ' + css('#rooms > p', 'font-size') + ' · текст отзыва: ' + css('#reviews article p', 'font-size'));
step(6);
log('цена домика: ' + css('#rooms figure .price', 'color') + ' · цена юрты: ' + css('#rooms .closed .price', 'color'));
