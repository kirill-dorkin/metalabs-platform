// Итоговые стили по шагам ТЗ. Засчитываем любую запись, которая даёт тот же вид: flex-flow, flex, margin: auto, width: 100%
const way = (sel) => css(sel, 'display') + (/^(—|row)$/.test(css(sel, 'flex-direction')) ? '' : ' ' + css(sel, 'flex-direction')); // столбик и обратный порядок видны в строке (02.01)
const white = (v) => (/^(#fff|#ffffff|white|rgb\(255, 255, 255\))$/i.test(v) ? '#ffffff' : v);
const bold = (sel) => (/^(bold|700)$/.test(css(sel, 'font-weight')) ? 'жирный' : 'обычный');
const px = (v) => v.replace(/^0px$/, '0');
const pads = (sel) => ['top', 'right', 'bottom', 'left'].map((x) => px(css(sel, 'padding-' + x))).join(' ');
const middle = (sel) => (css(sel, 'align-items') === 'center' ? 'посередине' : css(sel, 'align-items'));
// порядок в шапке: сначала номера order, при равных как в HTML
const line = (w) => $$('header > *').map((el, i) => [el.matches('.logo') ? 'логотип' : el.matches('.sign') ? 'кнопка' : 'меню', Number(css(el, 'order', w)) || 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map((x) => x[0]).join(', ');
const full = (w) => css('nav', 'flex-basis', w) === '100%' || (/^(auto|—)$/.test(css('nav', 'flex-basis', w)) && css('nav', 'width', w) === '100%');
step(1);
log('шапка: ' + css('header', 'display') + ' · направление: ' + (/^column/.test(css('header', 'flex-direction')) ? 'столбик' : 'ряд'));
step(2);
log('кнопка: фон ' + white(css('.sign', 'background-color')) + ' · текст ' + css('.sign', 'color') + ' · ' + bold('.sign') + ' · линия ' + css('.sign', 'text-decoration-line') + ' · внутри ' + pads('.sign') + ' · углы ' + css('.sign', 'border-radius'));
log('под курсором: фон ' + hover('.sign', 'background-color') + ' · текст ' + white(hover('.sign', 'color')) + ' · плавно: ' + (/(^|\D)(0?\.3s|300ms)/.test(css('.sign', 'transition') + ' ' + css('.sign', 'transition-duration')) ? '0.3s' : 'нет'));
step(3);
log('по краям: ' + css('header', 'justify-content') + ' · по высоте: ' + middle('header') + ' · между: ' + css('header', 'column-gap') + ' · высота от ' + css('header', 'min-height'));
log('порядок на компьютере: ' + line(1200));
step(4);
log('меню: ' + (/^(flex-)?end$/.test(css('nav', 'align-self')) || css('nav', 'margin-top') === 'auto' ? 'у нижнего края' : 'не у нижнего края') + ' · логотип и кнопка: ' + (css('.logo', 'align-self') === '—' && css('.sign', 'align-self') === '—' ? 'как все' : 'по-своему'));
step(5);
for (const w of [375, 700]) log('логотип на ' + w + 'px: сжатие ' + css('.logo', 'flex-shrink', w) + ' · ширина ' + (css('.logo', 'flex-basis', w) === '260px' ? '260px' : 'по тексту'));
step(6);
for (const w of [375, 699]) log(w + 'px: перенос ' + css('header', 'flex-wrap', w) + ' · порядок: ' + line(w) + ' · меню во всю ширину: ' + (full(w) ? 'да' : 'нет'));
log('700px: перенос ' + (css('header', 'flex-wrap', 700) === 'wrap' ? 'wrap' : 'нет') + ' · порядок: ' + line(700) + ' · меню во всю ширину: ' + (full(700) ? 'да' : 'нет'));
step(7);
const right = (/flex$/.test(css('article', 'display')) && /^column/.test(css('article', 'flex-direction')) && (/^(flex-)?end$/.test(css('.price', 'align-self')) || css('.price', 'margin-left') === 'auto')) || (css('.price', 'width') === 'fit-content' && css('.price', 'margin-left') === 'auto');
const first = $$('article > *').filter((el) => !el.matches('.price')).every((el) => (Number(css(el, 'order')) || 0) > (Number(css('.price', 'order')) || 0));
log('ценник: фон ' + css('.price', 'background-color') + ' · внутри ' + pads('.price') + ' · углы ' + css('.price', 'border-radius') + ' · справа и не шире текста: ' + (right ? 'да' : 'нет') + ' · над названием: ' + (first ? 'да' : 'нет'));
step(8);
log('колонка: ' + way('aside') + ' · ' + css('aside', 'justify-content') + ' · ' + middle('aside') + ' · между ' + css('aside', 'column-gap') + ' · перенос: ' + css('aside', 'flex-wrap'));
log('время: ' + css('aside p', 'font-size') + ' · ' + bold('aside p'));
