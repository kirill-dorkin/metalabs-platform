step(1);
log('размеры: ' + $$('#cameras img').map((i) => (i.getAttribute('width') || '?') + '×' + (i.getAttribute('height') || '?')).join(', '));
step(2);
log('с подписью: ' + count('#cameras figure > figcaption') + ' · ' + $$('#cameras figcaption').map((f) => f.textContent.trim()).join(' / '));
step(3);
const bg = css('header', 'background-image'), file = (/url\(["']?([^"')]+)/.exec(bg) || [])[1];
log('фон: ' + (file || '—') + ' · ' + css('header', 'background-size') + ' · файл ' + (exists(file) ? 'есть' : 'не найден'));
step(4);
log('отзывы: ' + css('.reviews', 'overflow') + ' · отзывов: ' + count('.reviews p'));
