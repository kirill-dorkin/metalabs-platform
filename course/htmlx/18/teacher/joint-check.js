// Шапка на flex: в ряд, по краям, кнопка последней (order), меню у нижнего края (align-self), логотип без сжатия, на телефоне меню своей строкой
const way = (sel) => css(sel, 'display') + (/^(—|row)$/.test(css(sel, 'flex-direction')) ? '' : ' ' + css(sel, 'flex-direction')); // столбик и обратный порядок видны в строке (02.01)
step(1);
log('шапка: ' + way('header'));
step(2);
log('по краям: ' + css('header', 'justify-content') + ' · по высоте: ' + css('header', 'align-items'));
step(3);
log('кнопка: ' + (Number(css('.book', 'order')) > 0 ? 'последняя' : 'order ' + css('.book', 'order')));
step(4);
log('меню: ' + css('nav', 'align-self'));
step(5);
log('логотип: ' + css('.logo', 'flex-basis') + ' · сжатие: ' + css('.logo', 'flex-shrink'));
step(6);
// порядок: сначала номера order, при равных как в HTML
const line = (w) => $$('header > *').map((el, i) => [el.matches('.logo') ? 'логотип' : el.matches('.book') ? 'кнопка' : 'меню', Number(css(el, 'order', w)) || 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]).join(', ');
const full = (w) => css('nav', 'flex-basis', w) === '100%' || (/^(auto|—)$/.test(css('nav', 'flex-basis', w)) && css('nav', 'width', w) === '100%');
for (const w of [400, 599, 600]) log(w + 'px: перенос ' + (css('header', 'flex-wrap', w) === 'wrap' ? 'wrap' : 'нет') + ' · порядок: ' + line(w) + ' · меню во всю ширину: ' + (full(w) ? 'да' : 'нет') + ' · логотип: ' + css('.logo', 'flex-basis', w));
