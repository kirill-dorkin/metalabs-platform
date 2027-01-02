// Свойства flex — по шагам ТЗ
const way = (sel) => css(sel, 'display') + (/^(—|row)$/.test(css(sel, 'flex-direction')) ? '' : ' ' + css(sel, 'flex-direction')); // столбик и обратный порядок видны в строке (02.01)
log('профиль: ' + [way('.profile'), css('.profile', 'align-items'), 'gap ' + css('.profile', 'gap')].join(' · '));
log('аватар: ' + css('.profile__avatar', 'width') + ' × ' + css('.profile__avatar', 'height') + ' · ' + css('.profile__avatar', 'justify-content') + ' · ' + css('.profile__avatar', 'align-items'));
log('кнопки: ' + way('.actions') + ' · gap ' + css('.actions', 'gap'));
log('кнопка: grow ' + css('.actions__button', 'flex-grow') + ' · текст ' + css('.actions__button', 'text-align'));
