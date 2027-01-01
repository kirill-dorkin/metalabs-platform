// Итоговые стили по шагам ТЗ. Шаг 7 в index.html, поэтому номера шагов названы явно
const n = (v) => parseFloat(v) || 0;
const card = '.dessert:not(.dessert--sale)';
const border = (sel, side = '') => ['width', 'style', 'color'].map((x) => css(sel, 'border-' + side + x)).join(' '); // порядок и запись любые
const top = (sel) => (css(sel, 'margin-top') === '—' ? 'как у браузера' : n(css(sel, 'margin-top'))); // не задан: браузер ставит свой
step(1);
log('box-sizing: ' + css(card, 'box-sizing'));
step(2);
log('карточка: ' + css(card, 'width') + ' · padding ' + css(card, 'padding'));
log('рамка сверху: ' + border(card, 'top-') + ' · скругление ' + css(card, 'border-radius') + ' · фон ' + css(card, 'background-color'));
log('снизу: ' + css(card, 'margin-bottom') + ' · по бокам: ' + css(card, 'margin-left') + ' и ' + css(card, 'margin-right'));
step(3);
log('название: сверху ' + top('.dessert__title') + ' · снизу ' + css('.dessert__title', 'margin-bottom'));
log('текст: сверху ' + top('.dessert__text') + ' · снизу ' + css('.dessert__text', 'margin-bottom') + ' · ' + css('.dessert__text', 'line-height'));
step(4);
log('кнопка: padding ' + css('.dessert__button', 'padding') + ' · рамка ' + border('.dessert__button'));
log('текст кнопки: ' + css('.dessert__button', 'color') + ' · скругление ' + css('.dessert__button', 'border-radius') + ' · подчёркивание ' + css('.dessert__button', 'text-decoration'));
step(5);
const same = (prop) => (css('.dessert--sale', prop) === css(card, prop) ? 'как у соседних' : css('.dessert--sale', prop)); // ошибка шага 2 не снимает шаг 5
log('скидка: рамка сверху ' + border('.dessert--sale', 'top-') + ' · фон ' + css('.dessert--sale', 'background-color'));
log('ширина: ' + same('width'));
step(6);
log('страница: не шире ' + css('.page', 'max-width') + ' · по бокам ' + css('.page', 'margin-left') + ' и ' + css('.page', 'margin-right'));
log('страница: padding ' + css('.page', 'padding') + ' · фон ' + css('.page', 'background-color'));
log('заголовок: ' + css('.page__title', 'text-align') + ' · сверху ' + top('.page__title') + ' · снизу ' + css('.page__title', 'margin-bottom'));
step(7);
const mine = $$('.page > .dessert')[3];
const full = (sel) => mine && mine.querySelectorAll(sel).length === 1 && mine.querySelector(sel).textContent.trim() !== '' ? 'есть' : 'нет';
log('карточек: ' + count('.page > .dessert') + ' · со скидкой: ' + count('.dessert--sale'));
log('в вашей карточке: название ' + full('h2.dessert__title') + ' · текст ' + full('p.dessert__text') + ' · кнопка ' + full('a.dessert__button'));
