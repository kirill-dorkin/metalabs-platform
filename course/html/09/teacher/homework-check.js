// Итоговые стили по шагам ТЗ: порядок строк и запись (сокращённо или нет) любые
const way = (sel) => css(sel, 'display') + (/^(—|row)$/.test(css(sel, 'flex-direction')) ? '' : ' ' + css(sel, 'flex-direction')); // столбик и обратный порядок видны в строке (02.01)
const pad = (sel) => ['top', 'right', 'bottom', 'left'].map((x) => css(sel, 'padding-' + x)).join(' ');
const row = (sel) => way(sel) + ' · gap ' + css(sel, 'gap');
step(1);
log('страница: margin ' + css('body', 'margin-top') + ' ' + css('body', 'margin-left') + ' · ' + css('body', 'font-family').replace(/["']/g, ''));
log('цвета: фон ' + css('body', 'background-color') + ' · текст ' + css('body', 'color'));
step(2);
log('шапка: ' + row('.header') + ' · align-items ' + css('.header', 'align-items'));
log('шапка: padding ' + pad('.header') + ' · фон ' + css('.header', 'background-color'));
step(3);
log('меню: ' + row('.nav'));
log('пункт меню: ' + css('.nav__link', 'color') + ' · подчёркивание ' + css('.nav__link', 'text-decoration'));
step(4);
const pushed = css('.header__phone', 'margin-left') === 'auto' || css('.nav', 'margin-right') === 'auto' || Number(css('.nav', 'flex-grow')) > 0; // телефон уехал вправо любым способом, меню осталось у логотипа
log('телефон: margin-left ' + (pushed ? 'auto' : css('.header__phone', 'margin-left')) + ' · меню ' + (css('.nav', 'margin-left') === 'auto' ? 'тоже уехало' : 'на месте'));
step(5);
// поровну можно по-разному: flex: 1, flex: 1 1 33%, width: 100% (сожмутся одинаково), calc(100% / 3), сетка в три колонки
const equal = () => {
  const way = css('.services', 'display'), basis = css('.service', 'flex-basis'), size = /^(—|auto|content)$/.test(basis) ? css('.service', 'width') : basis;
  if (/grid/.test(way)) return /^(repeat\(3, ?(1fr|minmax\(0, ?1fr\))\)|1fr 1fr 1fr)$/.test(css('.services', 'grid-template-columns'));
  if (!/flex/.test(way) || /^column/.test(css('.services', 'flex-direction')) || !/\d/.test(size)) return false;
  const grow = Number(css('.service', 'flex-grow')) > 0, px = /^[\d.]+px$/.test(size) ? parseFloat(size) : 0, exact = /100%.*-/.test(size);
  // не сжимаются или переносятся: вместе с промежутками должны поместиться сами
  if (css('.service', 'flex-shrink') === '0' || /^wrap/.test(css('.services', 'flex-wrap'))) return exact || (grow && (/^0%?$/.test(size) || (px > 0 && px <= 360)));
  return grow || exact || px >= 360 || (/%$/.test(size) && parseFloat(size) >= 33) || /\/ ?3\b/.test(size);
};
log('услуги: gap ' + css('.services', 'gap') + ' · padding ' + pad('.services'));
log('услуги в ряд и одной ширины: ' + (equal() ? 'да' : 'нет'));
log('услуга: padding ' + pad('.service') + ' · фон ' + css('.service', 'background-color') + ' · скругление ' + css('.service', 'border-radius'));
step(6);
log('карточка: ' + css('.service', 'display') + ' ' + css('.service', 'flex-direction') + ' · дети ' + (/^(—|stretch|normal)$/.test(css('.service', 'align-items')) ? 'во всю ширину' : 'не растянуты'));
log('кнопка: margin-top ' + css('.service__button', 'margin-top'));
step(7);
log('кнопка: padding ' + pad('.service__button') + ' · фон ' + css('.service__button', 'background-color') + ' · скругление ' + css('.service__button', 'border-radius'));
log('текст кнопки: ' + css('.service__button', 'color') + ' · ' + css('.service__button', 'text-align') + ' · подчёркивание ' + css('.service__button', 'text-decoration'));
