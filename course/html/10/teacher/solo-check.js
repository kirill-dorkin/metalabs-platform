// Свойства grid — по шагам ТЗ
log('сетка: ' + css('.photos', 'display') + ' · ' + css('.photos', 'grid-template-columns') + ' · gap ' + css('.photos', 'gap'));
// span 2, 1 / 3 и 1 / span 2 — одни и те же две колонки (линии есть на слайде)
const wide = css('.photo--wide', 'grid-column'), [from, to] = wide.split('/').map(Number);
log('широкое, колонок: ' + ((/span (\d+)/.exec(wide) || [])[1] || to - from));
log('на всю ширину: ' + css('.photo--full', 'grid-column').replace(/^((1 ?\/ ?)?span 3|1 ?\/ ?4)$/, '1 / -1'));
