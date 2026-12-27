// Свойства flex и grid — по шагам ТЗ
log('шапка: ' + [css('.header', 'display'), css('.header', 'justify-content'), css('.header', 'align-items')].join(' · '));
log('услуги: ' + css('.services', 'display') + ' · ' + css('.services', 'grid-template-columns') + ' · gap ' + css('.services', 'gap'));
log('акция: ' + css('.service--promo', 'grid-column').replace(/^((1 ?\/ ?)?span 3|1 ?\/ ?4)$/, '1 / -1') + ' · ' + css('.service--promo', 'background-color'));
log('подвал: ' + css('.footer', 'display') + ' · gap ' + css('.footer', 'gap'));
log('подвал: ' + css('.footer', 'grid-template-columns'));
