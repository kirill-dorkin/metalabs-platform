// Итоговые стили и ширина коробки — по шагам ТЗ
const n = (v) => parseFloat(v) || 0;
const box = (sel) => css(sel, 'box-sizing') === 'border-box' ? n(css(sel, 'width')) : n(css(sel, 'width')) + n(css(sel, 'padding-left')) + n(css(sel, 'padding-right')) + n(css(sel, 'border-width')) * 2;
const border = (sel) => ['width', 'style', 'color'].map((x) => css(sel, 'border-' + x)).join(' '); // порядок и запись — любые
log('box-sizing у карточки: ' + css('.card', 'box-sizing'));
log('карточка: ' + css('.card', 'width') + ' · padding ' + css('.card', 'padding'));
log('рамка: ' + border('.card'));
log('итоговая ширина: ' + box('.card') + 'px');
log('картинка: ' + css('.card__image', 'width') + ' · ' + css('.card__image', 'border-radius'));
log('заголовок: сверху ' + css('.card__title', 'margin-top') + ' · снизу ' + css('.card__title', 'margin-bottom'));
log('кнопка: padding ' + css('.card__button', 'padding') + ' · ' + css('.card__button', 'background-color'));
log('отступ сверху: ' + css('.card', 'margin-top') + ' · по бокам: ' + css('.card', 'margin-left'));
