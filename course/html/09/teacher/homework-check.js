// Свойства flex — по шагам ТЗ
log('шапка: ' + [css('.header', 'display'), css('.header', 'align-items'), 'gap ' + css('.header', 'gap')].join(' · '));
log('меню: ' + css('.nav', 'display') + ' · gap ' + css('.nav', 'gap'));
log('телефон: margin-left ' + css('.header__phone', 'margin-left'));
log('услуги: ' + css('.services', 'display') + ' · gap ' + css('.services', 'gap'));
log('услуга: grow ' + css('.service', 'flex-grow') + ' · basis ' + css('.service', 'flex-basis'));
log('услуга: ' + css('.service', 'flex-direction'));
log('кнопка: margin-top ' + css('.service__button', 'margin-top'));
