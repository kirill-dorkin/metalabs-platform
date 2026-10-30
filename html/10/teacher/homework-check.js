// Свойства flex и grid — по шагам ТЗ (колонки подвала: все объявления по порядку)
const cols = all('.footer', 'grid-template-columns');
log('шапка: ' + [css('.header', 'display'), css('.header', 'justify-content'), css('.header', 'align-items')].join(' · '));
log('услуги: ' + css('.services', 'display') + ' · ' + css('.services', 'grid-template-columns') + ' · gap ' + css('.services', 'gap'));
log('акция: ' + css('.service--promo', 'grid-column') + ' · ' + css('.service--promo', 'background-color'));
log('подвал: ' + css('.footer', 'display') + ' · ' + cols[0] + ' · gap ' + css('.footer', 'gap'));
log('подвал: ' + css('.footer', 'grid-template-columns'));
