// Свойства flex-контейнеров и элементов — по шагам ТЗ
log('шапка: ' + [css('.header', 'display'), css('.header', 'justify-content'), css('.header', 'align-items')].join(' · '));
log('меню: ' + css('.nav', 'display') + ' · gap ' + css('.nav', 'gap') + ' · маркеры ' + css('.nav', 'list-style-type'));
log('главный экран: ' + [css('.hero', 'flex-direction'), css('.hero', 'align-items'), 'gap ' + css('.hero', 'gap')].join(' · '));
log('карточки: ' + [css('.cards', 'display'), css('.cards', 'flex-wrap'), 'gap ' + css('.cards', 'gap')].join(' · '));
log('карточка: grow ' + css('.card', 'flex-grow') + ' · shrink ' + css('.card', 'flex-shrink') + ' · basis ' + css('.card', 'flex-basis'));
log('подвал: ' + [css('.footer', 'display'), css('.footer', 'justify-content'), 'gap ' + css('.footer', 'gap')].join(' · '));
