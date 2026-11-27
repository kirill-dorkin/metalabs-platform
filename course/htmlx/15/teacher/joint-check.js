// Картинки: размеры, подписи, углы, фон шапки, прокрутка прогноза
step(1);
log('озеро: ' + attr('#about img', 'src') + ' · ' + attr('#about img', 'width') + '×' + attr('#about img', 'height'));
step(2);
log('домиков с подписью: ' + count('#rooms figure > figcaption') + ' · списков: ' + count('#rooms ul'));
log('подписи: ' + $$('#rooms figcaption').map((f) => f.textContent.trim()).join(' / '));
step(3);
log('углы карточек: ' + css('figure', 'overflow'));
step(4);
const bg = css('header', 'background-image'), file = (/url\(["']?([^"')]+)/.exec(bg) || [])[1];
log('фон: ' + (file || '—') + ' · ' + css('header', 'background-size') + ' · файл ' + (exists(file) ? 'есть' : 'не найден'));
step(5);
log('прогноз: ' + css('aside ul', 'overflow') + ' · дней: ' + count('aside li'));
step(6);
const bad = $$('img').filter((i) => !i.getAttribute('alt') || !/^\d+$/.test(i.getAttribute('width') || '') || !/^\d+$/.test(i.getAttribute('height') || '')).length;
const lost = $$('img').filter((i) => !exists(i.getAttribute('src'))).length;
log('картинок: ' + count('img') + ' · без alt или размеров: ' + bad + ' · файл не найден: ' + lost);
