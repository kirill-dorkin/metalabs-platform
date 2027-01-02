// Свойства flex и grid по шагам ТЗ. Колонки разворачиваем: repeat(3, 1fr) и 1fr 1fr 1fr это одно и то же
const way = (sel) => css(sel, 'display') + (/^(—|row)$/.test(css(sel, 'flex-direction')) ? '' : ' ' + css(sel, 'flex-direction')); // столбик и обратный порядок видны в строке (02.01)
const cols = (sel) => css(sel, 'grid-template-columns').replace(/repeat\((\d+), ([^()]+)\)/g, (m, n, x) => Array(Number(n)).fill(x).join(' '));
// сколько ячеек занимает элемент: span 2, 1 / 3, 1 / span 2, 2 / -1 (последняя линия трёх колонок четвёртая)
const cells = (sel, prop) => {
  const v = css(sel, prop).replace(/-1$/, prop === 'grid-column' ? '4' : '-1'), span = v.match(/span (\d+)/), lines = v.match(/^(\d+) ?\/ ?(\d+)$/);
  return span ? Number(span[1]) : lines ? lines[2] - lines[1] : 1;
};
step(1);
log('шапка: ' + [way('.header'), css('.header', 'justify-content'), css('.header', 'align-items')].join(' · '));
log('шапка: сверху и снизу ' + css('.header', 'padding-top') + ' и ' + css('.header', 'padding-bottom') + ' · по бокам ' + css('.header', 'padding-left') + ' и ' + css('.header', 'padding-right'));
step(2);
log('цены: ' + css('.prices', 'display') + ' · ' + cols('.prices') + ' · gap ' + css('.prices', 'gap'));
log('отступ .main: ' + css('.main', 'padding'));
step(3);
log('акция: ' + css('.price-card--promo', 'grid-column').replace(/^((1 ?\/ ?)?span 3|1 ?\/ ?(4|-1))$/, '1 / -1') + ' · фон ' + css('.price-card--promo', 'background-color'));
log('текст акции: ' + css('.price-card--promo', 'color') + ' · ' + css('.price-card--promo', 'font-size'));
step(4);
log('генеральная уборка: строк ' + cells('.price-card--tall', 'grid-row') + ' · колонок ' + cells('.price-card--tall', 'grid-column'));
log('после ремонта: строк ' + cells('.price-card--wide', 'grid-row') + ' · колонок ' + cells('.price-card--wide', 'grid-column'));
step(5);
log('подвал: ' + css('.footer', 'display') + ' · колонок ' + cols('.footer').split(' ').filter((x) => x !== '—').length + ' · gap ' + css('.footer', 'gap'));
log('подвал: padding ' + css('.footer', 'padding') + ' · фон ' + css('.footer', 'background-color') + ' · текст ' + css('.footer', 'color'));
step(6);
log('колонки подвала: ' + cols('.footer'));
step(7);
log('карточка: ' + css('.price-card:not(.price-card--promo)', 'display') + ' · ' + css('.price-card:not(.price-card--promo)', 'flex-direction'));
log('цена: margin-top ' + css('.price-card__sum', 'margin-top') + ' · ' + css('.price-card__sum', 'font-size') + ' · ' + css('.price-card__sum', 'font-weight').replace(/^700$/, 'bold'));
