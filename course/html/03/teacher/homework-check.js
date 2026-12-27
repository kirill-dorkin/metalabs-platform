// Что видно на готовой странице — по шагам ТЗ
const outline = $$('h1, h2, h3, h4, h5, h6').map((h) => '· '.repeat(Number(h.tagName[1]) - 1) + h.tagName.toLowerCase() + ' ' + h.textContent.trim());
log('h1: ' + text('h1'));
log('alt: ' + attr('img', 'alt'));
log('пунктов верхнего уровня: ' + $$('ul > li').filter((el) => !el.parentElement.closest('li')).length);
log('вложенных пунктов: ' + count('li > ul > li'));
log('шагов: ' + count('ol > li'));
log('жирным: ' + text('ol strong'));
log('h3: ' + text('h3'));
log('ссылок: ' + count('a[href]'));
log('письмо: ' + attr('a[href^="mailto:"]', 'href'));
log('в новой вкладке: ' + $$('a[target="_blank"][rel~="noopener"]').map((a) => a.textContent.trim()).join(' · '));
outline.forEach((line) => log(line));
