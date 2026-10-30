// Итоговые стили — по шагам ТЗ; место под текст = ширина − padding − рамка с двух сторон
const n = (v) => parseFloat(v) || 0;
const inner = (sel) => n(css(sel, 'width')) - n(css(sel, 'padding-left')) - n(css(sel, 'padding-right')) - n(css(sel, 'border-width')) * 2;
const card = '.card:not(.card--sale)';
log('box-sizing: ' + css(card, 'box-sizing'));
log('карточка: ' + css(card, 'width') + ' · padding ' + css(card, 'padding'));
log('снизу: ' + css(card, 'margin-bottom') + ' · по бокам: ' + css(card, 'margin-left'));
log('место под текст: ' + inner(card) + 'px');
log('заголовок: снизу ' + css('.card__title', 'margin-bottom'));
log('текст: снизу ' + css('.card__text', 'margin-bottom') + ' · ' + css('.card__text', 'line-height'));
log('кнопка: padding ' + css('.card__button', 'padding') + ' · рамка ' + css('.card__button', 'border'));
log('скидка: рамка ' + css('.card--sale', 'border-color') + ' · фон ' + css('.card--sale', 'background-color'));
log('ширина та же: ' + css('.card--sale', 'width'));
