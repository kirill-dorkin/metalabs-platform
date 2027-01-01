// Стили на разной ширине экрана и при наведении — по шагам ТЗ
const shown = (sel, w) => css(sel, 'display', w) === 'none' ? 'скрыт' : 'виден';
log('телефон 375px: меню ' + css('.header__nav', 'display', 375) + ' · бургер ' + shown('.header__burger', 375));
log('экран 1024px: меню ' + css('.header__nav', 'display', 1024) + ' · бургер ' + css('.header__burger', 'display', 1024));
// transition только внутри :hover сюда не попадает: обратно цвет вернётся рывком. Запись «0.2s» без свойства значит «все свойства»
const smooth = css('.header__nav a', 'transition').split(',').some((x) => /(^| )(color|all)( |$)|^[\d.]+m?s$/.test(x.trim()) && /[1-9]\d*m?s/.test(x));
log('ссылка при наведении: ' + hover('.header__nav a', 'color') + ' · ' + (smooth ? 'плавно' : 'рывком'));
