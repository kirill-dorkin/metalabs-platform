// Свойства grid — по шагам ТЗ
log('сетка: ' + css('.photos', 'display') + ' · ' + css('.photos', 'grid-template-columns') + ' · gap ' + css('.photos', 'gap'));
// span 2, 1 / 3 и 1 / span 2: одни и те же две колонки или строки (линии есть на слайде)
const cells = (v) => { const [from, to] = v.split('/').map(Number); return (/span (\d+)/.exec(v) || [])[1] || to - from || '—'; };
log('широкое, колонок: ' + cells(css('.photo--wide', 'grid-column')));
log('высокое, строк: ' + cells(css('.photo--tall', 'grid-row')));
log('на всю ширину: ' + css('.photo--full', 'grid-column').replace(/^((1 ?\/ ?)?span 3|1 ?\/ ?4)$/, '1 / -1'));
// у столбика посередине по ширине ставит align-items
log('текст кнопки: ' + css('.photo--full', 'display') + ' · ' + css('.photo--full', css('.photo--full', 'flex-direction') === 'column' ? 'align-items' : 'justify-content'));
