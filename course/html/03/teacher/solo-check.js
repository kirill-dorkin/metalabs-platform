// Что видно на готовой странице — по шагам ТЗ
const outline = $$('h1, h2, h3, h4, h5, h6').map((h) => '· '.repeat(Number(h.tagName[1]) - 1) + h.tagName.toLowerCase() + ' ' + h.textContent.trim());
log('h1: ' + text('h1'));
log('картинка: ' + attr('img', 'src'));
log('alt: ' + attr('img', 'alt'));
log('курсивом: ' + text('em'));
log('пунктов в ul: ' + count('ul > li'));
log('в новой вкладке: ' + $$('a[target="_blank"][rel~="noopener"]').map((a) => a.textContent.trim()).join(' · '));
outline.forEach((line) => log(line));
