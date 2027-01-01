// Классы в HTML и итоговые стили — по шагам ТЗ
const first = '.card:not(.card--hit) .card__price';
log('карточек .card: ' + count('.card'));
log('заголовков .card__title: ' + count('.card__title'));
log('цен .card__price: ' + count('.card__price'));
log('хит: ' + text('.card--hit .card__title'));
log('фон карточки: ' + css('.card', 'background-color'));
log('цвет текста карточки: ' + css('.card', 'color'));
log('заголовок карточки: ' + css('.card__title', 'font-size') + ' · ' + css('.card__title', 'color'));
log('цена: ' + css(first, 'font-weight') + ' · ' + css(first, 'color'));
log('фон хита: ' + css('.card--hit', 'background-color'));
log('название хита: ' + css('.card--hit .card__title', 'color'));
log('цена обычной карточки: ' + css(first, 'color'));
log('цвета цены по силе: ' + all(first, 'color').filter((c, i, a) => c !== a[i - 1]).join(' → '));
log('победил класс: ' + css(first, 'color'));
log('примечание: ' + css('#note', 'font-size') + ' · ' + css('#note', 'font-style'));
log('шрифт цен и примечания: ' + (css('.card__price', 'font-family') === css('#note', 'font-family') ? css('#note', 'font-family') : 'разный'));
