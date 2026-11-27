// Шрифт, высота строки, полоса меню rgba, закрытая юрта
step(1);
const gf = $$('head link[rel="stylesheet"]').map((l) => l.getAttribute('href') || '').find((h) => /fonts\.googleapis\.com/.test(h)) || '';
log('шрифт подключён: ' + ((/family=([^:&]+)/.exec(gf) || [])[1] || 'нет'));
step(2);
const ff = css('body', 'font-family');
log('шрифт страницы: ' + (/nunito/.test(ff) ? 'Nunito' : ff) + ' · запасной: ' + (/(^|,)\s*sans-serif\s*$/.test(ff) ? 'sans-serif' : 'нет'));
step(3);
log('высота строки: ' + css('body', 'line-height'));
step(4);
log('полоса меню: ' + css('nav ul', 'background-color'));
step(5);
log('закрыта: ' + text('.closed figcaption') + ' · ' + css('.closed', 'opacity'));
step(6);
log('полупрозрачных блоков: ' + $$('body *').filter((e) => css(e, 'opacity') !== '—').length);
