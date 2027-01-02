// Свойства flex-контейнеров и элементов — по шагам ТЗ
const way = (sel) => css(sel, 'display') + (/^(—|row)$/.test(css(sel, 'flex-direction')) ? '' : ' ' + css(sel, 'flex-direction')); // столбик и обратный порядок видны в строке (02.01)
log('шапка: ' + [way('.header'), css('.header', 'justify-content'), css('.header', 'align-items')].join(' · '));
log('меню: ' + way('.nav') + ' · gap ' + css('.nav', 'gap') + ' · маркеры ' + css('.nav', 'list-style-type'));
log('главный экран: ' + [css('.hero', 'flex-direction'), css('.hero', 'align-items'), 'gap ' + css('.hero', 'gap')].join(' · '));
log('карточки: ' + [way('.cards'), css('.cards', 'flex-wrap'), 'gap ' + css('.cards', 'gap')].join(' · '));
log('карточка: grow ' + css('.card', 'flex-grow') + ' · shrink ' + css('.card', 'flex-shrink') + ' · basis ' + css('.card', 'flex-basis'));
log('подвал: ' + [way('.footer'), css('.footer', 'justify-content'), 'gap ' + css('.footer', 'gap')].join(' · '));
