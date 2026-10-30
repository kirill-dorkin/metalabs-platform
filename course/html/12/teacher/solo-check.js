// Стили на разной ширине экрана и при наведении — по шагам ТЗ
const shown = (sel, w) => css(sel, 'display', w) === 'none' ? 'скрыт' : 'виден';
log('телефон 375px: меню ' + css('.header__nav', 'display', 375) + ' · бургер ' + shown('.header__burger', 375));
log('экран 1024px: меню ' + css('.header__nav', 'display', 1024) + ' · бургер ' + css('.header__burger', 'display', 1024));
log('ссылка при наведении: ' + hover('.header__nav a', 'color'));
