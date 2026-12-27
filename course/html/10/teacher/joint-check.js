// Свойства grid и flex — по шагам ТЗ
const two = (v) => (/^((1|auto) ?\/ ?)?span 2$|^1 ?\/ ?3$/.test(v) ? 'span 2' : v); // 1 / 3 — те же две колонки
log('каркас: ' + css('.layout', 'display') + ' · ' + css('.layout', 'grid-template-columns') + ' · gap ' + css('.layout', 'gap'));
log('меню: ' + css('.menu', 'display') + ' · ' + css('.menu', 'flex-direction') + ' · gap ' + css('.menu', 'gap'));
log('услуги: ' + css('.services', 'display') + ' · ' + css('.services', 'grid-template-columns') + ' · gap ' + css('.services', 'gap'));
log('широкая карточка: ' + two(css('.service--wide', 'grid-column')));
log('галерея: ' + css('.gallery', 'grid-template-columns') + ' · gap ' + css('.gallery', 'gap'));
log('большое фото: ' + two(css('.gallery__item--big', 'grid-column')) + ' × ' + two(css('.gallery__item--big', 'grid-row')));
